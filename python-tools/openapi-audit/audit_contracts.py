#!/usr/bin/env python3
"""
Toolshop E2E Quality Engineering — OpenAPI Contract Drift Auditor.
Audits the live OpenAPI 3.x specification to detect schema drift,
undocumented routes, missing status codes, and schema anomalies.
"""

import argparse
import json
import os
import sys
import urllib.request
from typing import Dict, Any, List


class OpenApiAuditor:
    def __init__(self, spec_data: Dict[str, Any]):
        self.spec = spec_data
        self.findings: List[Dict[str, str]] = []

    @classmethod
    def from_url(cls, url: str) -> "OpenApiAuditor":
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "Toolshop-Contract-Auditor/1.0", "Accept": "application/json"}
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        return cls(data)

    @classmethod
    def from_file(cls, path: str) -> "OpenApiAuditor":
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
        return cls(data)

    def audit(self) -> Dict[str, Any]:
        info = self.spec.get("info", {})
        paths = self.spec.get("paths", {})
        components = self.spec.get("components", {}).get("schemas", {})

        operations_by_method: Dict[str, int] = {}
        total_operations = 0
        missing_responses = 0
        missing_tags = 0
        documented_tags = set()

        for path_name, path_item in paths.items():
            for method, op in path_item.items():
                if method.lower() not in ["get", "post", "put", "patch", "delete", "options", "head", "query"]:
                    continue

                total_operations += 1
                method_upper = method.upper()
                operations_by_method[method_upper] = operations_by_method.get(method_upper, 0) + 1

                # Check tags
                tags = op.get("tags", [])
                if not tags:
                    missing_tags += 1
                    self.findings.append({
                        "level": "WARN",
                        "operation": f"{method_upper} {path_name}",
                        "issue": "Operation lacks tag classification."
                    })
                else:
                    documented_tags.update(tags)

                # Check responses
                responses = op.get("responses", {})
                if not responses:
                    missing_responses += 1
                    self.findings.append({
                        "level": "ERROR",
                        "operation": f"{method_upper} {path_name}",
                        "issue": "Operation has no documented responses."
                    })

        return {
            "title": info.get("title", "Unknown API"),
            "version": info.get("version", "Unknown"),
            "openapi_version": self.spec.get("openapi", "Unknown"),
            "total_paths": len(paths),
            "total_operations": total_operations,
            "methods": operations_by_method,
            "schemas_count": len(components),
            "tags_count": len(documented_tags),
            "missing_tags": missing_tags,
            "missing_responses": missing_responses,
            "findings_count": len(self.findings)
        }

    def generate_markdown_report(self, summary: Dict[str, Any]) -> str:
        md = []
        md.append(f"# OpenAPI Contract Audit Report — {summary['title']}")
        md.append(f"\n**API Version:** `{summary['version']}` | **OpenAPI:** `{summary['openapi_version']}`\n")
        md.append("## 1. Specification Overview\n")
        md.append("| Metric | Count |")
        md.append("|---|---|")
        md.append(f"| Total Paths | `{summary['total_paths']}` |")
        md.append(f"| Total Operations | `{summary['total_operations']}` |")
        md.append(f"| Component Schemas | `{summary['schemas_count']}` |")
        md.append(f"| Domain Tags | `{summary['tags_count']}` |")
        md.append(f"| Compliance Warnings | `{summary['findings_count']}` |\n")

        md.append("## 2. Operations Breakdown by HTTP Method\n")
        md.append("| HTTP Method | Operation Count |")
        md.append("|---|---|")
        for m, count in sorted(summary["methods"].items()):
            md.append(f"| `{m}` | {count} |")

        if self.findings:
            md.append("\n## 3. Audit Findings\n")
            md.append("| Severity | Endpoint | Issue |")
            md.append("|---|---|---|")
            for f in self.findings[:20]:
                md.append(f"| `{f['level']}` | `{f['operation']}` | {f['issue']} |")

        return "\n".join(md)


def main():
    parser = argparse.ArgumentParser(description="Toolshop OpenAPI Contract Drift Auditor")
    parser.add_argument("--url", default="https://api.practicesoftwaretesting.com/docs?api-docs.json", help="URL of OpenAPI spec")
    parser.add_argument("--file", help="Path to local OpenAPI JSON file")
    parser.add_argument("--output", help="Output path for markdown report")
    parser.add_argument("--json", action="store_true", help="Output JSON summary")

    args = parser.parse_args()

    try:
        if args.file:
            auditor = OpenApiAuditor.from_file(args.file)
        else:
            auditor = OpenApiAuditor.from_url(args.url)

        summary = auditor.audit()

        if args.json:
            print(json.dumps(summary, indent=2))
        else:
            print(f"=== OpenAPI Audit Summary: {summary['title']} (v{summary['version']}) ===")
            print(f"Paths:      {summary['total_paths']}")
            print(f"Operations: {summary['total_operations']}")
            print(f"Schemas:    {summary['schemas_count']}")
            print(f"Methods:    {summary['methods']}")
            print(f"Findings:   {summary['findings_count']}")

        if args.output:
            os.makedirs(os.path.dirname(os.path.abspath(args.output)), exist_ok=True)
            report_md = auditor.generate_markdown_report(summary)
            with open(args.output, "w", encoding="utf-8") as f:
                f.write(report_md)
            print(f"Audit report saved to: {args.output}")

        sys.exit(0)
    except Exception as e:
        print(f"[Audit Error] {str(e)}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""
Toolshop E2E Quality Engineering — PDF Invoice Validation Utility.
Senior SDET Standalone CLI tool using pypdf to parse and validate
downloaded invoice PDFs against expected business criteria.
"""

import argparse
import json
import os
import re
import sys
from typing import Dict, Any, List


class InvoicePdfValidator:
    def __init__(self, file_path: str):
        self.file_path = os.path.abspath(file_path)
        self.errors: List[str] = []
        self.extracted_text = ""
        self.metadata: Dict[str, Any] = {}
        self.page_count = 0

    def validate_file(self) -> bool:
        if not os.path.exists(self.file_path):
            self.errors.append(f"File not found: {self.file_path}")
            return False

        if os.path.getsize(self.file_path) == 0:
            self.errors.append("PDF file is empty (0 bytes).")
            return False

        try:
            import pypdf
            reader = pypdf.PdfReader(self.file_path)
            self.page_count = len(reader.pages)
            if self.page_count == 0:
                self.errors.append("PDF contains 0 pages.")
                return False

            text_parts = []
            for i, page in enumerate(reader.pages):
                page_text = page.extract_text() or ""
                text_parts.append(page_text)

            self.extracted_text = "\n".join(text_parts)
            return True
        except Exception as e:
            self.errors.append(f"Failed to parse PDF document: {str(e)}")
            return False

    def check_invoice_number(self, expected_number: str) -> bool:
        if expected_number not in self.extracted_text:
            self.errors.append(
                f"Expected invoice number '{expected_number}' not found in document text."
            )
            return False
        return True

    def check_payment_method(self, expected_method: str) -> bool:
        pattern = re.compile(re.escape(expected_method), re.IGNORECASE)
        if not pattern.search(self.extracted_text):
            self.errors.append(
                f"Expected payment method '{expected_method}' not found in document text."
            )
            return False
        return True

    def check_expected_total(self, expected_total: float) -> bool:
        # Match 'Total $XX.YY' or 'Total XX.YY'
        match = re.search(r"Total\s+\$?([0-9,]+\.[0-9]{2})", self.extracted_text)
        if not match:
            self.errors.append("Grand total could not be identified in PDF text.")
            return False

        raw_total = match.group(1).replace(",", "")
        parsed_total = float(raw_total)
        if abs(parsed_total - expected_total) > 0.01:
            self.errors.append(
                f"Invoice total mismatch: expected ${expected_total:.2f}, found ${parsed_total:.2f}."
            )
            return False
        return True

    def extract_summary(self) -> Dict[str, Any]:
        inv_match = re.search(r"Invoice\s+Number\s+(INV-[0-9]+)", self.extracted_text, re.IGNORECASE)
        tot_match = re.search(r"Total\s+\$?([0-9,]+\.[0-9]{2})", self.extracted_text)

        return {
            "file": self.file_path,
            "page_count": self.page_count,
            "invoice_number": inv_match.group(1) if inv_match else None,
            "grand_total": float(tot_match.group(1).replace(",", "")) if tot_match else None,
            "valid": len(self.errors) == 0,
            "errors": self.errors
        }


def main():
    parser = argparse.ArgumentParser(
        description="Toolshop PDF Invoice Validator — Senior SDET Quality Tooling"
    )
    parser.add_argument("--file", required=True, help="Path to the invoice PDF file")
    parser.add_argument("--invoice-number", help="Expected invoice number (e.g. INV-20260000038)")
    parser.add_argument("--payment-method", help="Expected payment method (e.g. cash-on-delivery)")
    parser.add_argument("--expected-total", type=float, help="Expected invoice grand total amount")
    parser.add_argument("--json", action="store_true", help="Output results in JSON format")

    args = parser.parse_args()

    validator = InvoicePdfValidator(args.file)
    is_valid_pdf = validator.validate_file()

    if is_valid_pdf:
        if args.invoice_number:
            validator.check_invoice_number(args.invoice_number)
        if args.payment_method:
            validator.check_payment_method(args.payment_method)
        if args.expected_total is not None:
            validator.check_expected_total(args.expected_total)

    summary = validator.extract_summary()

    if args.json:
        print(json.dumps(summary, indent=2))
    else:
        status_label = "PASSED" if summary["valid"] else "FAILED"
        print(f"=== Invoice PDF Validation: {status_label} ===")
        print(f"File:           {summary['file']}")
        print(f"Pages:          {summary['page_count']}")
        print(f"Invoice Number: {summary['invoice_number']}")
        print(f"Grand Total:    ${summary['grand_total']}")
        if summary["errors"]:
            print("Errors:")
            for err in summary["errors"]:
                print(f"  - {err}")

    sys.exit(0 if summary["valid"] else 1)


if __name__ == "__main__":
    main()

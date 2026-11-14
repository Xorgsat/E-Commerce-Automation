import * as dotenv from 'dotenv';
import * as path from 'path';
import { z } from 'zod';

// Load environment variables from .env file if available
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const EnvironmentSchema = z.enum(['production', 'with-bugs', 'local']);
export type EnvironmentName = z.infer<typeof EnvironmentSchema>;

export interface EnvironmentPreset {
  name: EnvironmentName;
  baseUrl: string;
  apiBaseUrl: string;
  description: string;
}

export const ENV_PRESETS: Record<EnvironmentName, EnvironmentPreset> = {
  production: {
    name: 'production',
    baseUrl: 'https://practicesoftwaretesting.com',
    apiBaseUrl: 'https://api.practicesoftwaretesting.com',
    description: 'Sprint 5 live production reference environment'
  },
  'with-bugs': {
    name: 'with-bugs',
    baseUrl: 'https://with-bugs.practicesoftwaretesting.com',
    apiBaseUrl: 'https://api-with-bugs.practicesoftwaretesting.com',
    description: 'Sprint 5 buggy demonstration environment for defect detection'
  },
  local: {
    name: 'local',
    baseUrl: 'http://localhost:4200',
    apiBaseUrl: 'http://localhost:8091',
    description: 'Local development environment running via Docker Compose'
  }
};

const ConfigSchema = z.object({
  appEnv: EnvironmentSchema.default('production'),
  baseUrl: z.string().url(),
  apiBaseUrl: z.string().url(),
  testUserEmail: z.string().email(),
  testUserPassword: z.string().min(6),
  adminUserEmail: z.string().email(),
  adminUserPassword: z.string().min(6),
  headless: z.boolean().default(true),
  workers: z.number().int().positive().default(2),
  defaultTimeout: z.number().int().positive().default(30000),
  expectTimeout: z.number().int().positive().default(7000),
  logLevel: z.enum(['debug', 'info', 'warn', 'error']).default('info')
});

export type AppConfig = z.infer<typeof ConfigSchema>;

/**
 * Resolves and validates the application configuration.
 * Fails fast with actionable error messaging if configuration is invalid.
 */
function resolveConfig(): AppConfig {
  const rawEnv = (process.env['APP_ENV'] || 'production').toLowerCase();
  const parsedEnvResult = EnvironmentSchema.safeParse(rawEnv);
  
  if (!parsedEnvResult.success) {
    throw new Error(
      `[Configuration Error] Invalid APP_ENV: "${process.env['APP_ENV']}". ` +
      `Supported values are: ${Object.keys(ENV_PRESETS).join(', ')}`
    );
  }

  const preset = ENV_PRESETS[parsedEnvResult.data];

  const rawConfig = {
    appEnv: parsedEnvResult.data,
    baseUrl: process.env['BASE_URL'] || preset.baseUrl,
    apiBaseUrl: process.env['API_BASE_URL'] || preset.apiBaseUrl,
    testUserEmail: process.env['TEST_USER_EMAIL'] || 'customer@practicesoftwaretesting.com',
    testUserPassword: process.env['TEST_USER_PASSWORD'] || 'welcome01',
    adminUserEmail: process.env['ADMIN_USER_EMAIL'] || 'admin@practicesoftwaretesting.com',
    adminUserPassword: process.env['ADMIN_USER_PASSWORD'] || 'welcome01',
    headless: process.env['HEADLESS'] !== 'false',
    workers: process.env['CI']
      ? Number(process.env['CI_WORKERS'] || 2)
      : Number(process.env['LOCAL_WORKERS'] || 2),
    defaultTimeout: Number(process.env['DEFAULT_TIMEOUT'] || 30000),
    expectTimeout: Number(process.env['EXPECT_TIMEOUT'] || 7000),
    logLevel: process.env['LOG_LEVEL'] || 'info'
  };

  const validationResult = ConfigSchema.safeParse(rawConfig);

  if (!validationResult.success) {
    const errorDetails = validationResult.error.issues
      .map(issue => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`[Configuration Error] Environment variables failed validation:\n${errorDetails}`);
  }

  return Object.freeze(validationResult.data);
}

export const config = resolveConfig();

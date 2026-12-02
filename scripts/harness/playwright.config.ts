import { defineConfig } from '@playwright/test';
import { readFileSync } from 'node:fs';
const config = JSON.parse(readFileSync(process.env.PAYNSHIP_HARNESS_CONFIG!, 'utf8'));
export default defineConfig({
  testDir: '../../tests/harness', testMatch: '**/*.spec.ts', fullyParallel: false, workers: 1, retries: 0, forbidOnly: true,
  timeout: 90000, expect: { timeout: 20000 },
  outputDir: `${process.env.HARNESS_OUTPUT}/traces`,
  reporter: [['list'], ['html', { outputFolder: `${process.env.HARNESS_OUTPUT}/html`, open: 'never' }], ['json', { outputFile: `${process.env.HARNESS_OUTPUT}/results.json` }]],
  use: { baseURL: config.gateway, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
});

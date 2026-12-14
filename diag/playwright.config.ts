import { devices, PlaywrightTestConfig } from '@playwright/test';
const config: PlaywrightTestConfig = {
  testDir: '.',
  reporter: [['list']],
  use: { ...devices['Desktop Chrome'], actionTimeout: 30 * 1000 },
};
export default config;

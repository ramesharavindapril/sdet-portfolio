import {defineConfig, devices} from "@playwright/test";

const liveUrl = process.env.PORTFOLIO_TEST_URL;

export default defineConfig({
  testDir: "./tests",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: liveUrl || "http://127.0.0.1:8765/",
    reducedMotion: "reduce",
    trace: "retain-on-failure"
  },
  webServer: liveUrl ? undefined : {
    command: "python3 scripts/preview.py 8765",
    url: "http://127.0.0.1:8765",
    reuseExistingServer: !process.env.CI
  }
});

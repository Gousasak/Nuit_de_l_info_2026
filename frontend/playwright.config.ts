import { defineConfig } from '@playwright/test'

const api = 'http://127.0.0.1:18080'
const site = 'http://127.0.0.1:15173'

export default defineConfig({
  testDir: './e2e',
  timeout: 120_000,
  use: { baseURL: site, browserName: 'chromium', reducedMotion: 'reduce' },
  webServer: [
    {
      command: './mvnw --batch-mode --no-transfer-progress spring-boot:run -Dspring-boot.run.profiles=local',
      cwd: '../backend/demo',
      url: `${api}/api/v1/epochs`,
      env: { SERVER_PORT: '18080' },
      timeout: 120_000,
    },
    {
      command: 'npm run preview -- --host 127.0.0.1 --port 15173 --strictPort',
      url: site,
      env: { MUSEE_API_URL: api },
    },
  ],
})

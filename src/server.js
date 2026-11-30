import express from 'express';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadEnv } from './env.js';

loadEnv();

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'voltgrid-clickup-orchestrator',
      customer: 'VoltGrid Energy',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      integrations: {
        clickupConfigured: Boolean(
          process.env.CLICKUP_API_TOKEN && process.env.CLICKUP_LIST_ID
        ),
        geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
        githubConfigured: Boolean(
          process.env.GITHUB_TOKEN && process.env.GITHUB_REPO
        ),
        webhookSecretConfigured: Boolean(process.env.CLICKUP_WEBHOOK_SECRET),
      },
    });
  });

  return app;
}

const isMainModule =
  process.argv[1] &&
  fs.realpathSync(process.argv[1]) ===
    fs.realpathSync(fileURLToPath(import.meta.url));

if (isMainModule) {
  const port = Number(process.env.PORT) || 3000;
  const app = createApp();
  app.listen(port, () => {
    console.log(
      `[voltgrid-orchestrator] Listening on http://localhost:${port} (GET /health)`
    );
  });
}

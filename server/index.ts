import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchAirQualityForCity } from './airQualityService';
import { generateAirActionPlan, generateFollowUpChat } from './genaiEngine';
import type { AirQualitySnapshot, AssistantPlanResponse, ChatMessage, HouseholdProfile } from '../src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasEnvGeminiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash',
    });
  });

  app.get('/api/air-quality', async (req, res) => {
    const city = String(req.query.city || 'New Delhi');
    try {
      const snapshot = await fetchAirQualityForCity(city);
      res.json(snapshot);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load air quality' });
    }
  });

  app.post('/api/plan', async (req, res) => {
    try {
      const { profile, userApiKey } = req.body as {
        profile: HouseholdProfile;
        userApiKey?: string;
      };
      if (!profile || !profile.city) {
        res.status(400).json({ error: 'Household profile with city is required.' });
        return;
      }

      const air = await fetchAirQualityForCity(profile.city);
      const plan = await generateAirActionPlan(profile, air, userApiKey);
      res.json({ air, plan });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to generate action plan' });
    }
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const { profile, air, plan, history, question, userApiKey } = req.body as {
        profile: HouseholdProfile;
        air: AirQualitySnapshot;
        plan: AssistantPlanResponse;
        history: ChatMessage[];
        question: string;
        userApiKey?: string;
      };

      if (!question?.trim() || !profile || !air || !plan) {
        res.status(400).json({ error: 'Question, profile, air snapshot, and plan are required.' });
        return;
      }

      const result = await generateFollowUpChat({
        profile,
        air,
        plan,
        history: history || [],
        question: question.trim(),
        userApiKey,
      });

      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to answer follow-up question' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production' || process.argv.includes('--prod');
  if (isProd) {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, () => {
    console.log(`VayuMitra AI running at http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

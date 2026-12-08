import 'dotenv/config';
import fs from 'fs';
import http from 'http';
import express, { NextFunction, Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load public Firebase projectId for stateless JWT verification (no IAM required)
const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8')) as {
  projectId?: string;
};

const firebaseProjectId = firebaseConfig.projectId || '';
if (!firebaseProjectId || firebaseProjectId === 'remixed-project-id') {
  throw new Error('Firebase projectId is not configured in firebase-applet-config.json.');
}

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseProjectId });
const adminAuth = getAuth(adminApp);

const CAMPUS_CONTEXT = `
You are Unisphere AI, the campus workspace assistant for Unisphere universities (Bengal College of Engineering and Technology - BCET, and NIT Durgapur).
Help students and faculty navigate courses, timetables, study resources, previous-year question papers, campus clubs, and opportunities.
Rules:
- Keep answers concise, accurate, and student-friendly with clean plain formatting.
- Remind users that official schedules, resources, and club updates live in their isolated university Unisphere workspace tabs.
- Never fabricate personal contact details, private student records, or unauthorized institutional announcements.
`;

// ---- Bounded In-Memory Rate Limiter (Prevents Memory Exhaustion) ----
interface RateBucket {
  count: number;
  resetAt: number;
}
const MAX_RATE_BUCKETS = 5000;
const rateBuckets = new Map<string, RateBucket>();

function pruneExpiredBuckets(now: number) {
  for (const [key, bucket] of rateBuckets) {
    if (bucket.resetAt <= now) {
      rateBuckets.delete(key);
    }
  }
}

function createRateLimiter(windowMs: number, maxRequests: number, keyPrefix: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    if (rateBuckets.size >= MAX_RATE_BUCKETS) {
      pruneExpiredBuckets(now);
      if (rateBuckets.size >= MAX_RATE_BUCKETS) {
        const oldestKey = rateBuckets.keys().next().value;
        if (oldestKey) rateBuckets.delete(oldestKey);
      }
    }

    const identity =
      typeof res.locals.uid === 'string' && res.locals.uid.length > 0
        ? `uid:${res.locals.uid}`
        : `ip:${req.ip || req.socket.remoteAddress || 'unknown'}`;
    const key = `${keyPrefix}:${identity}`;
    const existing = rateBuckets.get(key);

    if (!existing || existing.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (existing.count >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
      return;
    }

    existing.count += 1;
    next();
  };
}

// ---- Firebase ID Token Verification Middleware ----
async function requireVerifiedFirebaseUser(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sign in required to use Unisphere AI.' });
    return;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 8192) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    if (!decoded.email_verified) {
      res.status(403).json({ error: 'A verified campus email account is required.' });
      return;
    }
    res.locals.uid = decoded.uid;
    next();
  } catch {
    res.status(401).json({ error: 'Your session expired. Please sign in again.' });
  }
}

async function createServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const PORT = 3000;

  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Handle malformed JSON payloads safely without leaking stack traces
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    next(err);
  });

  // Baseline security headers (avoid X-Frame-Options because preview runs in an iframe)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()');
    next();
  });

  const aiRateLimiter = createRateLimiter(60 * 1000, 20, 'ai');

  // ---- Authenticated Unisphere AI Chat Endpoint ----
  app.post('/api/ai/chat', requireVerifiedFirebaseUser, aiRateLimiter, async (req, res) => {
    const body = req.body as { messages?: unknown };
    if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
      res.status(400).json({ error: 'A non-empty messages array is required.' });
      return;
    }

    if (body.messages.length > 30) {
      res.status(400).json({ error: 'Conversation history is too long. Please start a new chat.' });
      return;
    }

    const sanitizedMessages: Array<{ role: 'user' | 'assistant'; text: string }> = [];
    for (const item of body.messages) {
      if (
        typeof item !== 'object' ||
        item === null ||
        !('role' in item) ||
        !('text' in item)
      ) {
        res.status(400).json({ error: 'Invalid message format.' });
        return;
      }
      const role = (item as { role: unknown }).role;
      const text = (item as { text: unknown }).text;
      if ((role !== 'user' && role !== 'assistant') || typeof text !== 'string') {
        res.status(400).json({ error: 'Invalid message role or text.' });
        return;
      }
      const trimmed = text.trim();
      if (trimmed.length === 0 || trimmed.length > 4000) {
        res.status(400).json({ error: 'Each message must be between 1 and 4000 characters.' });
        return;
      }
      sanitizedMessages.push({ role, text: trimmed });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const conversationText = sanitizedMessages
        .map((m) => `${m.role === 'user' ? 'Student' : 'Unisphere AI'}: ${m.text}`)
        .join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: conversationText,
        config: {
          systemInstruction: CAMPUS_CONTEXT,
        },
      });

      const reply = response.text;
      if (!reply) {
        res.status(502).json({ error: 'Received an empty response from the AI service.' });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const rawMessage = err instanceof Error ? err.message : 'Unknown Gemini API error';
      console.error('[api/ai/chat] upstream error:', rawMessage);

      if (rawMessage.includes('403') || rawMessage.includes('PERMISSION_DENIED')) {
        res.status(403).json({
          error: 'AI service access was denied. Please check your Gemini API key permissions.',
        });
        return;
      }
      if (rawMessage.includes('429') || rawMessage.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'AI request quota reached. Please wait a moment and try again.',
        });
        return;
      }
      res.status(502).json({
        error: 'Unable to generate a response right now. Please try again shortly.',
      });
    }
  });

  // ---- Frontend Serving ----
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const appUrl = process.env.APP_URL || '';
    const disableHmr =
      process.env.DISABLE_HMR === 'true' ||
      Boolean(process.env.K_SERVICE) ||
      (appUrl.length > 0 && !appUrl.includes('localhost'));
    const vite = await createViteServer({
      plugins: [
        {
          name: 'unisphere-hmr-server',
          config() {
            return {
              server: {
                hmr: disableHmr ? false : { server: httpServer },
                ws: { server: httpServer },
              },
            };
          },
        },
      ],
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : { server: httpServer },
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Unisphere server running on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

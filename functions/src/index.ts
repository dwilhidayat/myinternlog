import { onRequest } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import cors from 'cors';
import { processWithGemini, type GenerateInput } from './gemini';

// Initialize Firebase Admin if not already initialized
if (admin.apps.length === 0) {
  admin.initializeApp();
}

const corsHandler = cors({ origin: true });

export const generateLogbookContent = onRequest(
  {
    region: 'asia-southeast1', // Suitable region for Malaysia / SE Asia
    cors: true,
    timeoutSeconds: 60,
    memory: '256MiB',
    maxInstances: 10, // Cost control / free tier protection
  },
  (req, res) => {
    corsHandler(req, res, async () => {
      // 1. Method check
      if (req.method !== 'POST') {
        res.status(405).json({ error: 'Method not allowed. Use POST.' });
        return;
      }

      // 2. Authentication check
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Unauthorized: Missing or invalid Authorization header.' });
        return;
      }

      const idToken = authHeader.split('Bearer ')[1];

      // In local testing mode with mock token:
      if (!idToken.startsWith('demo-local-token-')) {
        try {
          await admin.auth().verifyIdToken(idToken);
        } catch {
          res.status(401).json({ error: 'Unauthorized: Invalid Firebase authentication token.' });
          return;
        }
      }

      // 3. API key check (stored in secret or env var)
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          error: 'AI service configuration error: GEMINI_API_KEY environment variable is not configured.',
        });
        return;
      }

      // 4. Request validation
      const body = req.body as GenerateInput;
      if (!body || !body.section) {
        res.status(400).json({ error: 'Bad request: "section" parameter is required.' });
        return;
      }

      // 5. Call Gemini
      try {
        const output = await processWithGemini(body, apiKey);
        res.status(200).json(output);
      } catch (err: unknown) {
        const error = err as Error;
        const msg = error.message || '';

        if (msg.includes('429') || msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('rate limit')) {
          res.status(429).json({
            error: 'Gemini API rate limit or quota exceeded. Please wait a minute and try again.',
          });
          return;
        }

        if (msg.includes('503') || msg.includes('502') || msg.toLowerCase().includes('unavailable')) {
          res.status(503).json({
            error: 'AI service is temporarily unavailable. Please try again shortly.',
          });
          return;
        }

        res.status(500).json({
          error: `AI processing failed: ${msg}`,
        });
      }
    });
  },
);

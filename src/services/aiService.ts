/**
 * AI Content Generation Service
 *
 * Calls the Gemini API through a secure server-side function.
 * The API key is NEVER exposed in frontend code.
 *
 * For production / Firebase: routes to Cloud Function via /api/generateLogbookContent
 * or custom VITE_AI_FUNCTION_URL.
 */

import type { SectionKey } from '../types';

export function getAiEndpointUrl(): string {
  return (
    import.meta.env.VITE_AI_FUNCTION_URL ||
    '/api/generateLogbookContent'
  );
}

export interface GenerateRequest {
  section: SectionKey | 'all';
  rawActivities: string;
  rawIssues: string;
  rawSolutions: string;
  rawKnowledge: string;
  rawOutcomes: string;
  rawReflection: string;
  title: string;
  date: string;
  organisation: string;
  department: string;
}

export interface GenerateResponse {
  genActivities?: string;
  genIssues?: string;
  genSolutions?: string;
  genKnowledge?: string;
  genOutcomes?: string;
  genReflection?: string;
  error?: string;
}

/**
 * Generate content for one or all sections via the backend AI function.
 * Throws an error if the request fails or the AI is unavailable.
 */
export async function generateContent(
  req: GenerateRequest,
  idToken: string,
): Promise<GenerateResponse> {
  const url = getAiEndpointUrl();

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${idToken}`,
      },
      body: JSON.stringify(req),
    });
  } catch (err: unknown) {
    throw new Error(
      `Network error connecting to AI service: ${(err as Error).message || 'Connection failed'}. You can still edit and save your entry manually.`,
    );
  }

  if (!response.ok) {
    let message = `AI service returned status ${response.status}.`;
    try {
      const body = await response.json();
      if (body.error) message = body.error;
    } catch {
      /* ignore parse error */
    }
    if (response.status === 429 || message.toLowerCase().includes('quota')) {
      throw new Error('AI quota limit reached. Please wait a moment and try again.');
    }
    if (response.status === 503 || response.status === 502) {
      throw new Error('AI service is temporarily unavailable. Please try again shortly.');
    }
    throw new Error(message);
  }

  const data: GenerateResponse = await response.json();
  return data;
}

/**
 * Check whether the AI service endpoint is available.
 */
export function isAiConfigured(): boolean {
  // Always true because /api/generateLogbookContent or VITE_AI_FUNCTION_URL is always set
  return Boolean(getAiEndpointUrl());
}

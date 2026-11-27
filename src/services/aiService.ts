/**
 * AI Content Generation Service
 *
 * Supports two secure & zero-cost operating modes:
 * 1. Backend Serverless Function (/api/generateLogbookContent or VITE_AI_FUNCTION_URL)
 * 2. Direct Gemini API (if user provides their free Gemini API Key in Settings or VITE_GEMINI_API_KEY)
 *
 * This guarantees you NEVER need to upgrade to a paid Blaze plan or provide a credit card!
 */

import type { SectionKey } from '../types';

export function getAiEndpointUrl(): string {
  return (
    import.meta.env.VITE_AI_FUNCTION_URL ||
    '/api/generateLogbookContent'
  );
}

export function getStoredGeminiApiKey(customKey?: string): string {
  return (
    customKey ||
    import.meta.env.VITE_GEMINI_API_KEY ||
    localStorage.getItem('myinternlog_gemini_api_key') ||
    ''
  );
}

export function setStoredGeminiApiKey(key: string): void {
  if (key) {
    localStorage.setItem('myinternlog_gemini_api_key', key.trim());
  } else {
    localStorage.removeItem('myinternlog_gemini_api_key');
  }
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
  elaborationLength?: 'detailed' | 'concise';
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

const SYSTEM_INSTRUCTION = `You are a senior professional university internship logbook writing assistant for university students.
Your task is to convert short, raw student notes or bullet points into formal, in-depth, academically rigorous, and grammatically complete English paragraphs and sentences suitable for a university internship daily logbook report.

MANDATORY RULES:
1. WRITING STYLE & SENTENCE LENGTH:
   - GENERATE SUBSTANTIAL, THOROUGH, AND ELABORATED DESCRIPTIONS: Academic supervisors and university assessors evaluate internship logbooks on technical depth, thoroughness, and professional clarity. Do NOT write brief, terse, or truncated one-sentence summaries.
   - EXPAND EACH POINT COMPREHENSIVELY: Transform every raw point or bullet into a multi-sentence, well-developed narrative (typically 2 to 4 substantial, informative sentences per point, or 50 to 100+ words per active section).
   - STRUCTURE EACH EXPLANATION WITH FULL CONTEXT:
     a) Technical Action: What exact duty, configuration, implementation, testing, investigation, or maintenance task was undertaken.
     b) Methodology & Tooling: The specific workflow, frameworks, environments, protocols, software, or commands utilized (e.g., React, Playwright, Git, Docker, PostgreSQL, Figma, Postman, Linux CLI).
     c) Objective & Operational Impact: Why the task was required, what problem it solved, and the resulting contribution to the system, workflow, or department.
   - PROFESSIONAL ACADEMIC VOICE: Use professional first-person active voice where appropriate ("I implemented...", "I systematically analyzed...", "I investigated...", "I collaborated on...").
   - NATURAL & VARIED SYNTAX: Use compound-complex sentences with transitional connectives ("In order to ensure...", "Consequently, I validated...", "Following the implementation, I confirmed...").
   - PRESERVE EXACT TERMS: Preserve all technical names, technologies, file names, framework names, and acronyms accurately.
   - NO AI CLICHÉS OR REPETITIVE FILLER: Avoid hollow corporate buzzwords ("delved into", "seamlessly orchestrating", "testament to"). Focus on genuine, specific technical depth based directly on the student's inputs.

2. SECTION-SPECIFIC ELABORATION GUIDANCE:
   - Activities Performed (genActivities): Provide an in-depth operational narrative of the tasks executed throughout the work day, detailing technical stages, tools utilized, and specific duties handled.
   - Issues Encountered (genIssues): Fully describe the technical or operational bottleneck, error symptoms, edge cases, or configuration obstacles faced, explaining why it hindered progress.
   - Solutions Taken (genSolutions): Thoroughly outline the diagnostic procedures, corrective steps, architectural adjustments, and validation tests applied to overcome the issue.
   - Knowledge / Skills Gained (genKnowledge): Articulate the core theoretical knowledge and practical technical competencies acquired, explaining how this enriches the student's engineering and professional capabilities.
   - Outcomes / Achievements (genOutcomes): Detail concrete, tangible deliverables, verification results, efficiency gains, or project milestones achieved during the period.
   - Reflection / Next Steps (genReflection): Provide a mature, forward-looking evaluation of performance, lessons learned, and clear preparation steps for the upcoming shift or project sprint.

3. ACCURACY & ANTI-HALLUCINATION (CRITICAL):
   - Elaborate deeply on the technical and procedural context of what the student wrote, but NEVER invent completely unrelated activities, unmentioned company departments, fake meetings, or unverified people.
   - NEVER invent problems or bugs not reported by the student.
   - NEVER claim an issue was resolved unless the student explicitly stated it was resolved.
   - If an input section is blank, "(none)", or empty, YOU MUST LEAVE THAT SECTION COMPLETELY BLANK (empty string ""). Do NOT invent placeholder content to fill empty sections.
   - Do NOT duplicate the same point across different sections.

4. OUTPUT FORMAT:
   - Always respond in valid JSON format only, matching the requested section keys.`;

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 15000,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

export async function testGeminiApiKey(apiKey: string): Promise<{
  valid: boolean;
  message: string;
  models?: string[];
}> {
  const clean = apiKey.trim();
  if (!clean) {
    return { valid: false, message: 'API key is empty.' };
  }
  try {
    const res = await fetchWithTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models`,
      { headers: { 'x-goog-api-key': clean } },
      10000,
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const msg = err?.error?.message || `HTTP ${res.status}`;
      return { valid: false, message: msg };
    }
    const data = await res.json();
    const list: Array<{ name: string; supportedGenerationMethods?: string[] }> =
      data.models || [];
    const contentModels = list
      .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
      .map((m) => m.name.replace(/^models\//, ''));
    return {
      valid: true,
      message: `Key valid! (${contentModels.length} models: ${contentModels.slice(0, 3).join(', ')})`,
      models: contentModels,
    };
  } catch (err: unknown) {
    const msg = (err as Error).message || '';
    if (msg.includes('abort') || msg.includes('timeout') || msg.toLowerCase().includes('aborted')) {
      return { valid: false, message: 'Connection timed out — check your internet and try again.' };
    }
    return { valid: false, message: msg || 'Connection error' };
  }
}

async function callDirectGemini(
  req: GenerateRequest,
  apiKey: string,
): Promise<GenerateResponse> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('Gemini API key is missing. Please enter your key in Settings.');
  }

  const prompt = `Context:
- Organisation: ${req.organisation || 'Internship Host Company'}
- Department: ${req.department || 'Internship Department'}
- Activity Title: ${req.title || 'Daily Internship Activity'}
- Date: ${req.date || 'Today'}

Raw Notes provided by student:
- Activities Performed: ${req.rawActivities || '(none)'}
- Issues / Challenges Encountered: ${req.rawIssues || '(none)'}
- Solutions / Actions Taken: ${req.rawSolutions || '(none)'}
- Knowledge / Skills Gained: ${req.rawKnowledge || '(none)'}
- Outcomes / Achievements: ${req.rawOutcomes || '(none)'}
- Reflection / Next Steps: ${req.rawReflection || '(none)'}

Target Section requested: "${req.section}"

Task:
Generate comprehensive, in-depth, and well-elaborated professional academic sentences for the requested section(s).
${
  req.elaborationLength === 'concise'
    ? 'Provide concise 1-2 sentence summaries.'
    : 'Provide substantial, multi-sentence explanations (typically 2 to 4 detailed sentences per point, or 50 to 100+ words per section) detailing technical duties, methodologies/tools utilized, and operational value or outcomes achieved.'
}
If a section input is "(none)" or empty, output an empty string "" for that section.
Return a JSON object with keys:
{
  "genActivities": "...",
  "genIssues": "...",
  "genSolutions": "...",
  "genKnowledge": "...",
  "genOutcomes": "...",
  "genReflection": "..."
}`;

  // Both AQ. (Auth Key) and AIzaSy... (API key) formats are supported.
  // AQ. keys are sent via x-goog-api-key header; candidate list prioritises currently active Gemini models.
  const candidates: Array<[string, string]> = [
    ['v1beta', 'gemini-3.5-flash'],
    ['v1beta', 'gemini-3.5-flash-lite'],
    ['v1beta', 'gemini-3.6-flash'],
    ['v1beta', 'gemini-3.1-flash-lite'],
    ['v1beta', 'gemini-3.8-flash'],
    ['v1beta', 'gemini-flash-latest'],
    ['v1beta', 'gemini-flash-lite-latest'],
    ['v1beta', 'gemini-pro-latest'],
    ['v1beta', 'gemini-2.0-flash'],
    ['v1beta', 'gemini-1.5-flash'],
  ];

  let all404 = true;   // track if EVERY attempt returned 404
  let lastMsg = '';

  for (const [apiVersion, model] of candidates) {
    try {
      // Use x-goog-api-key header (works for both AIzaSy... and AQ. format keys)
      // No timeout — let Gemini take as long as it needs
      const url = `https://generativelanguage.googleapis.com/${apiVersion}/models/${model}:generateContent`;

      const res = await fetch(
        url,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': cleanKey,
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.2,
            },
          }),
        },
      );

      if (res.ok) {
        all404 = false;
        const data = await res.json();
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
        const cleanJson = rawText
          .replace(/```(?:json)?\s*([\s\S]*?)\s*```/i, '$1')
          .trim();
        const parsed = JSON.parse(cleanJson);

        if (req.section !== 'all') {
          const key = `gen${req.section}` as keyof GenerateResponse;
          return { [key]: parsed[key] || '' };
        }
        return {
          genActivities: parsed.genActivities || '',
          genIssues:     parsed.genIssues     || '',
          genSolutions:  parsed.genSolutions  || '',
          genKnowledge:  parsed.genKnowledge  || '',
          genOutcomes:   parsed.genOutcomes   || '',
          genReflection: parsed.genReflection || '',
        };
      }

      // Handle non-OK responses
      const errJson = await res.json().catch(() => ({}));
      const statusMsg = (errJson?.error?.message as string) || `HTTP ${res.status}`;
      lastMsg = statusMsg;

      if (res.status === 429 || statusMsg.toLowerCase().includes('quota')) {
        throw new Error('AI quota limit reached. Please wait a moment and try again.');
      }
      if (res.status === 403 || statusMsg.includes('API_KEY_SERVICE_BLOCKED')) {
        throw new Error(
          'Your API key is blocked for Gemini. This usually means you entered your Firebase key by mistake. ' +
          'Please go to Settings → Gemini API Key and enter your FREE key from aistudio.google.com instead.',
        );
      }
      if (
        statusMsg.toLowerCase().includes('api key not valid') ||
        statusMsg.toLowerCase().includes('invalid api key') ||
        statusMsg.toLowerCase().includes('api_key_invalid') ||
        (res.status === 400 && statusMsg.toLowerCase().includes('api key'))
      ) {
        throw new Error(
          'Invalid Gemini API key. Google rejected this key. Please go to Settings → Gemini API Key and paste your FREE key from aistudio.google.com/app/apikey.',
        );
      }
      if (res.status === 404) {
        // model not available — try next candidate
        continue;
      }

      // Any other non-404 means the API accepted the key (good) but something else went wrong
      all404 = false;
      continue;

    } catch (err: unknown) {
      const msg = (err as Error)?.message || '';
      if (
        msg.includes('quota') ||
        msg.includes('blocked') ||
        msg.includes('Invalid Gemini API key')
      ) {
        throw err; // propagate immediately, no point retrying
      }
      lastMsg = msg;
      // network / abort errors: try next candidate
    }
  }

  // All candidates tried
  if (all404) {
    throw new Error(
      'Your Gemini API key cannot access any Gemini model. ' +
      'This usually means you entered the wrong key (e.g. your Firebase key). ' +
      'Please go to Settings and enter your FREE Gemini key from aistudio.google.com — ' +
      'click "Create API Key", copy your key, and paste it there.',
    );
  }

  throw new Error(
    lastMsg.includes('aborted') || lastMsg.includes('timed out')
      ? 'Connection timed out. Please check your internet connection and try again.'
      : `Gemini error: ${lastMsg || 'Could not generate content. Please check your key in Settings.'}`,
  );
}

/**
 * Generate content for one or all sections.
 */
export async function generateContent(
  req: GenerateRequest,
  idToken: string,
  userApiKey?: string,
): Promise<GenerateResponse> {
  const directApiKey = getStoredGeminiApiKey(userApiKey);
  const backendUrl = getAiEndpointUrl();

  // 1. Direct client-side Gemini generation (Fast & Zero cost)
  if (directApiKey && !import.meta.env.VITE_AI_FUNCTION_URL) {
    try {
      return await callDirectGemini(req, directApiKey);
    } catch (err: unknown) {
      const msg = (err as Error).message || '';
      if (msg.includes('quota')) {
        throw new Error('AI quota limit reached. Please wait a moment and try again.');
      }
      throw new Error(msg.startsWith('Gemini') || msg.startsWith('Invalid') ? msg : `Gemini AI error: ${msg}`);
    }
  }

  // 2. Route through backend function endpoint or fallback
  let response: Response;
  try {
    response = await fetch(backendUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${idToken}`,
      },
      body: JSON.stringify(req),
    });
  } catch (err: unknown) {
    if (directApiKey) {
      return await callDirectGemini(req, directApiKey);
    }
    throw new Error(
      `Network error connecting to AI service: ${(err as Error).message || 'Connection failed'}. You can still edit and save your entry manually.`,
    );
  }

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error(
        'Gemini API key is not connected yet. Please go to Settings and enter your free Gemini API key to enable AI writing generation.',
      );
    }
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
 * Check whether AI generation is available.
 */
export function isAiConfigured(userApiKey?: string): boolean {
  return Boolean(
    getStoredGeminiApiKey(userApiKey) ||
    import.meta.env.VITE_AI_FUNCTION_URL
  );
}

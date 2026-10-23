/**
 * AI Content Generation Service
 *
 * Supports two secure & zero-cost operating modes:
 * 1. Backend Serverless Function (/api/generateLogbookContent or VITE_AI_FUNCTION_URL)
 * 2. Direct Gemini API (if user provides their free Gemini API Key in Settings or VITE_GEMINI_API_KEY)
 *
 * This guarantees you NEVER need to upgrade to a paid Blaze plan or provide a credit card!
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import type { SectionKey } from '../types';

export function getAiEndpointUrl(): string {
  return (
    import.meta.env.VITE_AI_FUNCTION_URL ||
    '/api/generateLogbookContent'
  );
}

export function getStoredGeminiApiKey(): string {
  return (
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

const SYSTEM_INSTRUCTION = `You are a professional university internship logbook writing assistant for university students.
Your task is to convert short, raw student notes or bullet points into formal, concise, grammatically correct English sentences suitable for a university internship daily logbook report.

MANDATORY RULES:
1. WRITING STYLE:
   - Use professional, clear, complete sentences in natural English.
   - Use first-person active voice where appropriate ("I configured...", "I investigated...").
   - Keep paragraphs or bullet points concise and compact for formal university documentation.
   - Maintain simple and accurate vocabulary without flowery or pompous language.
   - Preserve all software names, technical terms, tools, framework names, and acronyms exactly as provided (e.g. Playwright, Git, React, Docker).
   - Expand rough points into coherent sentences without altering the original meaning.

2. ACCURACY & ANTI-HALLUCINATION (CRITICAL):
   - NEVER invent activities, tasks, or actions the student did not perform.
   - NEVER invent meetings, discussions, or people the student did not mention.
   - NEVER invent problems or bugs not reported by the student.
   - NEVER claim an issue was resolved unless the student explicitly stated it was resolved (if they only checked, investigated, or reported it, state only that).
   - NEVER claim mastery of a tool if the student only explored or tested it.
   - NEVER invent achievements, metrics, or results not confirmed in the input.
   - If an input section is blank or empty, YOU MUST LEAVE THAT SECTION COMPLETELY BLANK (empty string ""). Do NOT invent placeholder content to fill empty sections.
   - Do NOT duplicate the same point across different sections.

3. OUTPUT FORMAT:
   - Always respond in valid JSON format only, matching the requested section keys.`;

async function callDirectGemini(
  req: GenerateRequest,
  apiKey: string,
): Promise<GenerateResponse> {
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: 'gemini-1.5-flash',
    systemInstruction: SYSTEM_INSTRUCTION,
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.2,
    },
  });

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
Generate polished, professional sentences for the requested section(s).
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

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  const parsed = JSON.parse(text);

  if (req.section !== 'all') {
    const key = `gen${req.section}` as keyof GenerateResponse;
    return { [key]: parsed[key] || '' };
  }

  return {
    genActivities: parsed.genActivities || '',
    genIssues: parsed.genIssues || '',
    genSolutions: parsed.genSolutions || '',
    genKnowledge: parsed.genKnowledge || '',
    genOutcomes: parsed.genOutcomes || '',
    genReflection: parsed.genReflection || '',
  };
}

/**
 * Generate content for one or all sections.
 */
export async function generateContent(
  req: GenerateRequest,
  idToken: string,
): Promise<GenerateResponse> {
  const directApiKey = getStoredGeminiApiKey();
  const backendUrl = getAiEndpointUrl();

  // If user entered direct Gemini API key in Settings and no custom backend URL is specified, use direct mode
  if (directApiKey && !import.meta.env.VITE_AI_FUNCTION_URL) {
    try {
      return await callDirectGemini(req, directApiKey);
    } catch (err: unknown) {
      const msg = (err as Error).message || '';
      if (msg.includes('429') || msg.toLowerCase().includes('quota')) {
        throw new Error('AI quota limit reached. Please wait a moment and try again.');
      }
      throw new Error(`Gemini AI error: ${msg}`);
    }
  }

  // Otherwise, route through the backend function endpoint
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
    // If backend network fails and direct key is available, fallback to direct Gemini
    if (directApiKey) {
      return await callDirectGemini(req, directApiKey);
    }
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
 * Check whether AI generation is available.
 */
export function isAiConfigured(): boolean {
  return Boolean(getAiEndpointUrl() || getStoredGeminiApiKey());
}

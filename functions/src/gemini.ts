import { GoogleGenerativeAI } from '@google/generative-ai';

export interface GenerateInput {
  section: string; // 'all' | 'Activities' | 'Issues' | 'Solutions' | 'Knowledge' | 'Outcomes' | 'Reflection'
  rawActivities?: string;
  rawIssues?: string;
  rawSolutions?: string;
  rawKnowledge?: string;
  rawOutcomes?: string;
  rawReflection?: string;
  title?: string;
  date?: string;
  organisation?: string;
  department?: string;
}

export interface GenerateOutput {
  genActivities?: string;
  genIssues?: string;
  genSolutions?: string;
  genKnowledge?: string;
  genOutcomes?: string;
  genReflection?: string;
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
   - Always respond in valid JSON format only, matching the requested section keys.
   - Do not wrap the JSON in markdown code blocks if possible, or return parseable JSON.`;

export async function processWithGemini(
  input: GenerateInput,
  apiKey: string,
): Promise<GenerateOutput> {
  const genAI = new GoogleGenerativeAI(apiKey);
  // Using gemini-2.5-flash or gemini-1.5-flash which is standard and fast
  const model = genAI.getGenerativeModel({
    model: 'gemini-1.5-flash',
    systemInstruction: SYSTEM_INSTRUCTION,
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.2, // Low temperature for factual fidelity
    },
  });

  const prompt = `Context:
- Organisation: ${input.organisation || 'Internship Host Company'}
- Department: ${input.department || 'Internship Department'}
- Activity Title: ${input.title || 'Daily Internship Activity'}
- Date: ${input.date || 'Today'}

Raw Notes provided by student:
- Activities Performed: ${input.rawActivities || '(none)'}
- Issues / Challenges Encountered: ${input.rawIssues || '(none)'}
- Solutions / Actions Taken: ${input.rawSolutions || '(none)'}
- Knowledge / Skills Gained: ${input.rawKnowledge || '(none)'}
- Outcomes / Achievements: ${input.rawOutcomes || '(none)'}
- Reflection / Next Steps: ${input.rawReflection || '(none)'}

Target Section requested: "${input.section}"

Task:
Generate polished, professional sentences for the requested section(s).
If a section input is "(none)" or empty, output an empty string "" for that section.
Return a JSON object with keys corresponding to the generated sections:
{
  "genActivities": "...",
  "genIssues": "...",
  "genSolutions": "...",
  "genKnowledge": "...",
  "genOutcomes": "...",
  "genReflection": "..."
}`;

  const result = await model.generateContent(prompt);
  const responseText = result.response.text();

  try {
    const parsed = JSON.parse(responseText);
    // If only one section was requested, ensure other sections are empty
    if (input.section !== 'all') {
      const key = `gen${input.section}` as keyof GenerateOutput;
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
  } catch {
    throw new Error('Failed to parse AI output into valid JSON.');
  }
}

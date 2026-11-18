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
  elaborationLength?: 'detailed' | 'concise';
}

export interface GenerateOutput {
  genActivities?: string;
  genIssues?: string;
  genSolutions?: string;
  genKnowledge?: string;
  genOutcomes?: string;
  genReflection?: string;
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
   - Always respond in valid JSON format only, matching the requested section keys.
   - Do not wrap the JSON in markdown code blocks if possible, or return parseable JSON.`;

export async function processWithGemini(
  input: GenerateInput,
  apiKey: string,
): Promise<GenerateOutput> {
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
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
Generate comprehensive, in-depth, and well-elaborated professional academic sentences for the requested section(s).
${
  input.elaborationLength === 'concise'
    ? 'Provide concise 1-2 sentence summaries.'
    : 'Provide substantial, multi-sentence explanations (typically 2 to 4 detailed sentences per point, or 50 to 100+ words per section) detailing technical duties, methodologies/tools utilized, and operational value or outcomes achieved.'
}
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

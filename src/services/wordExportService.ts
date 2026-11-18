/**
 * Word Document Export Service
 *
 * Generates valid, editable .docx files using the `docx` npm library.
 * Targets exactly one A4 portrait page per daily entry.
 * Uses Arial font, 10-10.5pt body text, compact spacing.
 *
 * NO Python, no PDF renaming — this is a genuine Microsoft Word document.
 */

import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
  convertInchesToTwip,
  convertMillimetersToTwip,
  ImageRun,
  BorderStyle,
  PageOrientation,
  Footer,
  PageNumber,
} from 'docx';
import type { LogbookEntry, UserSettings } from '../types';
import { formatDate, getInternshipWeek, downloadBlob, convertWebpToJpeg } from '../utils/helpers';
import { SECTIONS } from '../types';

// ─── Page measurements (A4 portrait, twips) ─────────────────────────────────
// 1 inch = 1440 twips; 1 mm = 56.7 twips
// A4 is 210mm x 297mm (8.27in x 11.69in) -> 11906 x 16838 twips
const A4_WIDTH_TWIPS  = convertMillimetersToTwip(210);
const A4_HEIGHT_TWIPS = convertMillimetersToTwip(297);

// Sensible margins: 0.7 inches (1008 twips) allows clean 1-page fit
const MARGIN_TWIPS    = convertInchesToTwip(0.7);
const PRINTABLE_HEIGHT_TWIPS = A4_HEIGHT_TWIPS - MARGIN_TWIPS * 2; // ~14822 twips

// ─── Font configuration ─────────────────────────────────────────────────────
const FONT = 'Arial';

export interface LayoutConfig {
  bodySize: number;       // half-points (21 = 10.5pt, 20 = 10pt, 19 = 9.5pt)
  smallSize: number;      // metadata size (18 = 9pt)
  headingSize: number;    // heading size (22 = 11pt)
  paragraphSpacing: { before: number; after: number };
  headingSpacing: { before: number; after: number };
  compactMode: boolean;
}

// ─── Helper: Estimate vertical space used by content ────────────────────────

export interface PageFitAnalysis {
  fitsOnOnePage: boolean;
  totalEstimatedTwips: number;
  availableTwips: number;
  estimatedPages: number;
  warning?: string;
  recommendation?: string;
  compactNeeded: boolean;
}

export function analyzeOnePageFit(
  entry: LogbookEntry,
  settings: UserSettings,
): PageFitAnalysis {
  // Title block:
  // Title text: ~450 twips
  // Metadata lines (date, week, category, org, dept, uni, supervisor): ~240 twips each
  let metadataCount = 4; // date, org, dept, uni
  if (getInternshipWeek(entry.date, settings.internshipStart) !== null) metadataCount++;
  if (entry.category?.trim()) metadataCount++;
  if (settings.supervisorName?.trim()) metadataCount++;

  let height = 500 + metadataCount * 240 + 150; // title + meta + separator

  // Populated sections
  let totalChars = 0;
  let populatedCount = 0;

  for (const sec of SECTIONS) {
    const text = entry[sec.genField as keyof LogbookEntry] as string;
    if (!text?.trim()) continue;
    populatedCount++;
    totalChars += text.length;

    // Heading height + spacing: ~320 twips
    height += 320;

    // Body lines: average ~80 characters per line in Arial 10.5pt at 7.0in printable width
    const lines = text.split('\n').filter((l) => l.trim());
    for (const line of lines) {
      const lineCount = Math.max(1, Math.ceil(line.length / 80));
      height += lineCount * 240 + 40; // line height + paragraph spacing
    }
    height += 80; // section gap
  }

  // Selected images
  const exportImages = entry.images.filter((img) => img.includeInExport);
  for (let i = 0; i < exportImages.length; i++) {
    // Each exported image allocated ~2200 twips (approx 1.5 inches)
    height += 2300;
  }

  const available = PRINTABLE_HEIGHT_TWIPS;
  const estimatedPages = Math.round((height / available) * 100) / 100;
  const compactNeeded = height > available * 0.88;
  const fitsOnOnePage = height <= available * 1.05; // 5% tolerance with dynamic adjustment

  let warning: string | undefined;
  let recommendation: string | undefined;

  if (estimatedPages > 1.25) {
    warning = `Content is estimated to exceed 1 page (${Math.round(estimatedPages * 100)}% of page).`;
    if (exportImages.length > 0) {
      recommendation = 'Consider unchecking some images from export or shortening section text to guarantee 1 page.';
    } else {
      recommendation = 'Consider shortening text or using more concise bullet points so it fits on exactly one page.';
    }
  } else if (estimatedPages > 1.0) {
    warning = `Content is near the one-page boundary (${Math.round(estimatedPages * 100)}% of page).`;
    recommendation = 'Automatic compact formatting will be applied to keep it on one page.';
  }

  return {
    fitsOnOnePage,
    totalEstimatedTwips: height,
    availableTwips: available,
    estimatedPages,
    warning,
    recommendation,
    compactNeeded,
  };
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeHeading(text: string, config: LayoutConfig): Paragraph {
  return new Paragraph({
    children: [
      new TextRun({
        text,
        font: FONT,
        size: config.headingSize,
        bold: true,
        color: '1e3a5f',
      }),
    ],
    spacing: config.headingSpacing,
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 4, color: 'bee3f8', space: 1 },
    },
  });
}

function makeBody(text: string, config: LayoutConfig): Paragraph[] {
  if (!text.trim()) return [];
  return text
    .trim()
    .split('\n')
    .filter((line) => line.trim())
    .map(
      (line) =>
        new Paragraph({
          children: [
            new TextRun({
              text: line.startsWith('- ') || line.startsWith('• ')
                ? line.replace(/^[-•]\s*/, '\u2022 ')
                : line,
              font: FONT,
              size: config.bodySize,
              color: '102a43',
            }),
          ],
          spacing: config.paragraphSpacing,
        }),
    );
}

function makeLabel(label: string, value: string, config: LayoutConfig): Paragraph {
  return new Paragraph({
    children: [
      new TextRun({ text: `${label}: `, font: FONT, size: config.smallSize, bold: true, color: '334e68' }),
      new TextRun({ text: value, font: FONT, size: config.smallSize, color: '102a43' }),
    ],
    spacing: { before: 0, after: config.compactMode ? 10 : 18 },
  });
}

// ─── Fetch image as Uint8Array ───────────────────────────────────────────────

async function fetchImageData(url: string): Promise<Uint8Array | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

// ─── Main export function ───────────────────────────────────────────────────

// ─── Entry Paragraph Builder ───────────────────────────────────────────────

export async function buildEntryParagraphs(
  entry: LogbookEntry,
  settings: UserSettings,
  includePhotos = true,
): Promise<{ children: Paragraph[]; fit: PageFitAnalysis }> {
  const week = getInternshipWeek(entry.date, settings.internshipStart);
  const dateLabel = formatDate(entry.date);
  const fit = analyzeOnePageFit(entry, settings);
  const isCompact = fit.compactNeeded;
  const config: LayoutConfig = {
    bodySize: isCompact ? 20 : 21,
    smallSize: 18,
    headingSize: isCompact ? 21 : 22,
    paragraphSpacing: isCompact
      ? { before: 10, after: 15 }
      : { before: 15, after: 25 },
    headingSpacing: isCompact
      ? { before: 80, after: 25 }
      : { before: 110, after: 35 },
    compactMode: isCompact,
  };

  const children: Paragraph[] = [];

  // Entry Title
  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: entry.title || '(Untitled Daily Entry)',
          font: FONT,
          size: isCompact ? 24 : 26,
          bold: true,
          color: '102a43',
        }),
      ],
      spacing: { before: 0, after: isCompact ? 30 : 50 },
    }),
  );

  // Metadata block
  children.push(makeLabel('Date', dateLabel, config));
  if (week !== null) children.push(makeLabel('Internship Week', `Week ${week}`, config));
  if (entry.category?.trim()) children.push(makeLabel('Category', entry.category.trim(), config));
  children.push(makeLabel('Organisation', settings.organisation, config));
  children.push(makeLabel('Department', settings.department, config));
  children.push(makeLabel('University', settings.university, config));
  if (settings.supervisorName?.trim()) {
    children.push(makeLabel('Supervisor', settings.supervisorName.trim(), config));
  }

  // Small spacer
  children.push(new Paragraph({ children: [], spacing: { before: 0, after: isCompact ? 30 : 50 } }));

  // Populated Sections ONLY
  for (const sec of SECTIONS) {
    const text = entry[sec.genField as keyof LogbookEntry] as string;
    if (!text?.trim()) continue;
    children.push(makeHeading(sec.label, config));
    children.push(...makeBody(text, config));
  }

  // Selected Images
  if (includePhotos) {
    const exportImages = entry.images.filter((img) => img.includeInExport);
    if (exportImages.length > 0) {
      children.push(makeHeading('Activity Photos & Screenshots', config));
      for (const img of exportImages) {
        let data = await fetchImageData(img.storageUrl);
        if (!data) continue;
        const isWebp = img.fileName.toLowerCase().endsWith('.webp');
        const isPng = img.fileName.toLowerCase().endsWith('.png');
        let imageType: 'png' | 'jpg' = isPng ? 'png' : 'jpg';
        if (isWebp) {
          data = await convertWebpToJpeg(data);
          imageType = 'jpg';
        }
        const imgWidthPx = isCompact ? 220 : 260;
        const imgHeightPx = Math.round(imgWidthPx * 0.6);
        try {
          children.push(
            new Paragraph({
              children: [
                new ImageRun({
                  data,
                  transformation: {
                    width: imgWidthPx,
                    height: imgHeightPx,
                  },
                  type: imageType,
                }),
              ],
              spacing: { before: 20, after: 20 },
              alignment: AlignmentType.LEFT,
            }),
          );
        } catch {
          // Skip unrenderable image
        }
      }
    }
  }

  return { children, fit };
}

// ─── Cover Page Section Builder ─────────────────────────────────────────────

export function buildCoverPageSection(
  settings: UserSettings,
  options: {
    scopeTitle: string;
    totalEntries: number;
    studentName?: string;
    dateRangeText?: string;
  },
) {
  const children: Paragraph[] = [
    // Top spacer
    new Paragraph({ children: [], spacing: { before: 1800, after: 0 } }),

    // University Name
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: (settings.university || 'UNIVERSITI UTARA MALAYSIA').toUpperCase(),
          font: FONT,
          size: 26,
          bold: true,
          color: '1e3a8a',
        }),
      ],
      spacing: { before: 0, after: 180 },
    }),

    // Document Title
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: 'INDUSTRIAL TRAINING LOGBOOK DOSSIER',
          font: FONT,
          size: 34,
          bold: true,
          color: '0f172a',
        }),
      ],
      spacing: { before: 100, after: 120 },
    }),

    // Scope Subtitle
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: options.scopeTitle,
          font: FONT,
          size: 22,
          color: '475569',
        }),
      ],
      spacing: { before: 0, after: 600 },
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 8, color: 'cbd5e1', space: 15 },
      },
    }),

    // Spacer before metadata box
    new Paragraph({ children: [], spacing: { before: 600, after: 0 } }),

    // Metadata items
    new Paragraph({
      children: [
        new TextRun({ text: 'STUDENT TRAINEE: ', font: FONT, size: 20, bold: true, color: '334155' }),
        new TextRun({ text: options.studentName || 'Student Trainee', font: FONT, size: 20, color: '0f172a' }),
      ],
      spacing: { before: 0, after: 100 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: 'HOST ORGANISATION: ', font: FONT, size: 20, bold: true, color: '334155' }),
        new TextRun({ text: settings.organisation || 'Industrial Placement', font: FONT, size: 20, color: '0f172a' }),
      ],
      spacing: { before: 0, after: 100 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: 'DEPARTMENT / UNIT: ', font: FONT, size: 20, bold: true, color: '334155' }),
        new TextRun({ text: settings.department || 'Training Unit', font: FONT, size: 20, color: '0f172a' }),
      ],
      spacing: { before: 0, after: 100 },
    }),
    ...(settings.supervisorName?.trim()
      ? [
          new Paragraph({
            children: [
              new TextRun({ text: 'INDUSTRY SUPERVISOR: ', font: FONT, size: 20, bold: true, color: '334155' }),
              new TextRun({
                text: `${settings.supervisorName.trim()}${settings.supervisorTitle ? ` (${settings.supervisorTitle.trim()})` : ''}`,
                font: FONT,
                size: 20,
                color: '0f172a',
              }),
            ],
            spacing: { before: 0, after: 100 },
          }),
        ]
      : []),
    new Paragraph({
      children: [
        new TextRun({ text: 'TOTAL LOG ENTRIES: ', font: FONT, size: 20, bold: true, color: '334155' }),
        new TextRun({ text: `${options.totalEntries} daily entries recorded`, font: FONT, size: 20, color: '0f172a', bold: true }),
      ],
      spacing: { before: 0, after: 100 },
    }),
    ...(options.dateRangeText
      ? [
          new Paragraph({
            children: [
              new TextRun({ text: 'RECORDS COVERED: ', font: FONT, size: 20, bold: true, color: '334155' }),
              new TextRun({ text: options.dateRangeText, font: FONT, size: 20, color: '0f172a' }),
            ],
            spacing: { before: 0, after: 100 },
          }),
        ]
      : []),

    // Statement of Authenticity
    new Paragraph({ children: [], spacing: { before: 1800, after: 0 } }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: 'Official industrial training daily documentation submitted for university academic evaluation.',
          font: FONT,
          size: 18,
          italics: true,
          color: '64748b',
        }),
      ],
      spacing: { before: 0, after: 40 },
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: `Compiled via MyInternLog on ${new Date().toLocaleDateString('en-MY', { day: 'numeric', month: 'long', year: 'numeric' })}`,
          font: FONT,
          size: 16,
          color: '94a3b8',
        }),
      ],
      spacing: { before: 0, after: 0 },
    }),
  ];

  return {
    properties: {
      page: {
        size: {
          width: A4_WIDTH_TWIPS,
          height: A4_HEIGHT_TWIPS,
          orientation: PageOrientation.PORTRAIT,
        },
        margin: {
          top: MARGIN_TWIPS,
          bottom: MARGIN_TWIPS,
          left: MARGIN_TWIPS,
          right: MARGIN_TWIPS,
        },
      },
    },
    children,
  };
}

// ─── Main Single Export Function ────────────────────────────────────────────

export interface ExportResult {
  success: boolean;
  warning?: string;
  filename: string;
  estimatedPages: number;
}

export async function exportToWord(
  entry: LogbookEntry,
  settings: UserSettings,
): Promise<ExportResult> {
  const dateLabel = formatDate(entry.date);
  const { children, fit } = await buildEntryParagraphs(entry, settings, true);

  // Assemble Word Document
  const doc = new Document({
    creator: 'MyInternLog',
    title: entry.title || `Internship Logbook - ${entry.date}`,
    description: `Daily Internship Logbook Entry for ${dateLabel}`,
    sections: [
      {
        properties: {
          page: {
            size: {
              width: A4_WIDTH_TWIPS,
              height: A4_HEIGHT_TWIPS,
              orientation: PageOrientation.PORTRAIT,
            },
            margin: {
              top: MARGIN_TWIPS,
              bottom: MARGIN_TWIPS,
              left: MARGIN_TWIPS,
              right: MARGIN_TWIPS,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const safeTitle = entry.title
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 35);
  const filename = `Internship_Logbook_${entry.date}${safeTitle ? '_' + safeTitle : ''}.docx`;

  downloadBlob(blob, filename);

  return {
    success: true,
    warning: fit.warning,
    filename,
    estimatedPages: fit.estimatedPages,
  };
}

// ─── Multi-Entry Batch Compilation Service ──────────────────────────────────

export interface CompileOptions {
  scope: 'all' | 'month' | 'week' | 'range';
  targetMonth?: string;     // 'YYYY-MM'
  targetWeek?: number;      // e.g. 1, 2
  dateFrom?: string;        // 'YYYY-MM-DD'
  dateTo?: string;          // 'YYYY-MM-DD'
  statusFilter?: 'completed_only' | 'all';
  includeCoverPage?: boolean;
  includePhotos?: boolean;
  sortOrder?: 'asc' | 'desc';
  studentName?: string;
}

export interface CompileResult {
  success: boolean;
  filename: string;
  totalEntries: number;
  totalEstimatedPages: number;
  warning?: string;
}

export async function compileEntriesToWord(
  allEntries: LogbookEntry[],
  settings: UserSettings,
  options: CompileOptions,
): Promise<CompileResult> {
  // 1. Filter entries according to scope and status
  const filtered = allEntries.filter((entry) => {
    // Status filter
    if (options.statusFilter === 'completed_only' && entry.status !== 'completed') {
      return false;
    }

    // Scope filter
    if (options.scope === 'month' && options.targetMonth) {
      if (!entry.date.startsWith(options.targetMonth)) return false;
    } else if (options.scope === 'week' && options.targetWeek !== undefined) {
      const week = getInternshipWeek(entry.date, settings.internshipStart);
      if (week !== options.targetWeek) return false;
    } else if (options.scope === 'range') {
      if (options.dateFrom && entry.date < options.dateFrom) return false;
      if (options.dateTo && entry.date > options.dateTo) return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    throw new Error('No logbook entries match your selected compilation criteria.');
  }

  // 2. Sort order (default asc: oldest to newest for chronological dossier)
  const isAsc = options.sortOrder !== 'desc';
  filtered.sort((a, b) => (isAsc ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)));

  // 3. Build scope title and filename
  let scopeTitle = 'Comprehensive Internship Logbook (All Records)';
  let filenameSuffix = 'All_Entries';
  let dateRangeText = '';

  if (options.scope === 'month' && options.targetMonth) {
    const [y, m] = options.targetMonth.split('-');
    const monthName = new Date(+y, +m - 1).toLocaleDateString('en-MY', { month: 'long', year: 'numeric' });
    scopeTitle = `Monthly Logbook Submission: ${monthName}`;
    filenameSuffix = `Month_${options.targetMonth}`;
    dateRangeText = `${monthName} (Calendar Month)`;
  } else if (options.scope === 'week' && options.targetWeek !== undefined) {
    scopeTitle = `Weekly Logbook Submission: Week ${options.targetWeek}`;
    filenameSuffix = `Week_${options.targetWeek}`;
    dateRangeText = `Internship Week ${options.targetWeek}`;
  } else if (options.scope === 'range' && (options.dateFrom || options.dateTo)) {
    scopeTitle = `Custom Period Dossier: ${options.dateFrom || 'Start'} to ${options.dateTo || 'Present'}`;
    filenameSuffix = `Range_${options.dateFrom || 'start'}_to_${options.dateTo || 'end'}`;
    dateRangeText = `${formatDate(options.dateFrom || '')} to ${formatDate(options.dateTo || '')}`;
  } else {
    if (filtered.length > 0) {
      const firstDate = filtered[0].date;
      const lastDate = filtered[filtered.length - 1].date;
      dateRangeText = `${formatDate(firstDate)} to ${formatDate(lastDate)}`;
    }
  }

  // 4. Construct sections
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sections: any[] = [];

  // Optional Cover Page Section
  if (options.includeCoverPage !== false) {
    const coverSection = buildCoverPageSection(settings, {
      scopeTitle,
      totalEntries: filtered.length,
      studentName: options.studentName,
      dateRangeText,
    });
    sections.push(coverSection);
  }

  // Each entry as its OWN section (1 page per entry)
  let totalEstimatedPages = options.includeCoverPage !== false ? 1 : 0;
  let hasWarnings = false;

  for (const entry of filtered) {
    const { children, fit } = await buildEntryParagraphs(entry, settings, options.includePhotos !== false);
    totalEstimatedPages += Math.ceil(fit.estimatedPages);
    if (!fit.fitsOnOnePage) hasWarnings = true;

    sections.push({
      properties: {
        page: {
          size: {
            width: A4_WIDTH_TWIPS,
            height: A4_HEIGHT_TWIPS,
            orientation: PageOrientation.PORTRAIT,
          },
          margin: {
            top: MARGIN_TWIPS,
            bottom: MARGIN_TWIPS,
            left: MARGIN_TWIPS,
            right: MARGIN_TWIPS,
          },
        },
      },
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [
                new TextRun({
                  text: `${settings.organisation} · `,
                  font: FONT,
                  size: 16,
                  color: '64748b',
                }),
                new TextRun({
                  text: 'Page ',
                  font: FONT,
                  size: 16,
                  color: '64748b',
                }),
                new TextRun({
                  children: [PageNumber.CURRENT],
                  font: FONT,
                  size: 16,
                  color: '0f172a',
                  bold: true,
                }),
                new TextRun({
                  text: ' of ',
                  font: FONT,
                  size: 16,
                  color: '64748b',
                }),
                new TextRun({
                  children: [PageNumber.TOTAL_PAGES],
                  font: FONT,
                  size: 16,
                  color: '0f172a',
                  bold: true,
                }),
              ],
            }),
          ],
        }),
      },
      children,
    });
  }

  // 5. Assemble and download
  const doc = new Document({
    creator: 'MyInternLog',
    title: scopeTitle,
    description: `Compiled Industrial Training Logbook (${filtered.length} entries)`,
    sections,
  });

  const blob = await Packer.toBlob(doc);
  const filename = `Internship_Dossier_${filenameSuffix}.docx`;

  downloadBlob(blob, filename);

  return {
    success: true,
    filename,
    totalEntries: filtered.length,
    totalEstimatedPages,
    warning: hasWarnings ? 'Some entries contained extensive text and may span across more than 1 page.' : undefined,
  };
}

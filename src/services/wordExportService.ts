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
  const week = getInternshipWeek(entry.date, settings.internshipStart);
  const dateLabel = formatDate(entry.date);

  // 1. Analyze fit
  const fit = analyzeOnePageFit(entry, settings);

  // 2. Select layout config based on fit
  const isCompact = fit.compactNeeded;
  const config: LayoutConfig = {
    bodySize: isCompact ? 20 : 21,         // 10pt if compact, 10.5pt if standard
    smallSize: 18,                         // 9pt
    headingSize: isCompact ? 21 : 22,      // 10.5pt / 11pt
    paragraphSpacing: isCompact
      ? { before: 10, after: 15 }
      : { before: 15, after: 25 },
    headingSpacing: isCompact
      ? { before: 80, after: 25 }
      : { before: 110, after: 35 },
    compactMode: isCompact,
  };

  // 3. Build document children
  const children: Paragraph[] = [];

  // Title
  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: entry.title || '(Untitled Daily Entry)',
          font: FONT,
          size: isCompact ? 24 : 26, // 12pt / 13pt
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

  // Small spacer after metadata
  children.push(new Paragraph({ children: [], spacing: { before: 0, after: isCompact ? 30 : 50 } }));

  // Populated Sections ONLY (Empty sections MUST NOT appear)
  for (const sec of SECTIONS) {
    const text = entry[sec.genField as keyof LogbookEntry] as string;
    if (!text?.trim()) continue;
    children.push(makeHeading(sec.label, config));
    children.push(...makeBody(text, config));
  }

  // Selected Images
  const exportImages = entry.images.filter((img) => img.includeInExport);

  if (exportImages.length > 0) {
    children.push(makeHeading('Activity Photos & Screenshots', config));

    for (const img of exportImages) {
      let data = await fetchImageData(img.storageUrl);
      if (!data) continue;

      const isWebp = img.fileName.toLowerCase().endsWith('.webp');
      const isPng = img.fileName.toLowerCase().endsWith('.png');

      let imageType: 'png' | 'jpg' = isPng ? 'png' : 'jpg';

      // Convert webp to jpeg if needed
      if (isWebp) {
        data = await convertWebpToJpeg(data);
        imageType = 'jpg';
      }

      // Responsive sizing within printable width
      // Max image height ~140px, width up to 300px to maintain 1 page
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
        // Skip corrupted or unrenderable image
      }
    }
  }

  // 4. Assemble Word Document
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

  // 5. Generate and trigger download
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

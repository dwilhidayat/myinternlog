/**
 * PDF Document Export Service
 *
 * Generates crisp, vector-text .pdf files using `jspdf` whose layout,
 * typography, colors, margins, cover page, and footers mirror
 * `wordExportService.ts` 1-to-1 (A4 portrait, 0.7in margins, 1 page per entry).
 */

import { jsPDF } from 'jspdf';
import type { LogbookEntry, UserSettings } from '../types';
import { SECTIONS } from '../types';
import { formatDate, getInternshipWeek, downloadBlob, convertWebpToJpeg } from '../utils/helpers';
import {
  analyzeOnePageFit,
  type CompileOptions,
  type CompileResult,
  type ExportResult,
} from './wordExportService';

// A4 portrait dimensions in mm, matching wordExportService.ts (210x297mm, 0.7in margin)
const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const MARGIN_MM = 17.78; // 0.7 inches
const CONTENT_WIDTH_MM = A4_WIDTH_MM - MARGIN_MM * 2; // 174.44mm
const FOOTER_RESERVED_MM = 8;
const FONT = 'helvetica'; // Metric equivalent of Arial in standard PDF

type RGB = [number, number, number];

// Exact color palette mirrored from wordExportService.ts
const COLORS: Record<string, RGB> = {
  ink: [16, 42, 67],           // #102a43
  label: [51, 78, 104],        // #334e68
  heading: [30, 58, 95],       // #1e3a5f
  headingRule: [190, 227, 248],// #bee3f8
  coverUni: [30, 58, 138],     // #1e3a8a
  coverTitle: [15, 23, 42],    // #0f172a
  coverSub: [71, 85, 105],     // #475569
  coverRule: [203, 213, 225],  // #cbd5e1
  coverMeta: [51, 65, 85],     // #334155
  footerMuted: [100, 116, 139],// #64748b
  footerLight: [148, 163, 184],// #94a3b8
};

/**
 * Normalize characters that jsPDF's built-in WinAnsi Helvetica cannot encode
 * cleanly, while preserving standard bullets, dashes, and punctuation.
 */
function sanitizePdfText(text: string): string {
  return text
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2018|\u2019/g, "'")
    .replace(/\u201C|\u201D/g, '"')
    .replace(/\u2013|\u2014/g, '-')
    .replace(/\u2026/g, '...');
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

async function fetchImageAsDataUrl(
  url: string,
  fileName: string,
): Promise<{ dataUrl: string; format: 'PNG' | 'JPEG' } | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    let bytes: Uint8Array = new Uint8Array(buf);
    const lower = fileName.toLowerCase();
    const isWebp = lower.endsWith('.webp');
    const isPng = lower.endsWith('.png');

    if (isWebp) {
      bytes = await convertWebpToJpeg(bytes);
    }

    const format: 'PNG' | 'JPEG' = isPng && !isWebp ? 'PNG' : 'JPEG';
    const mime = format === 'PNG' ? 'image/png' : 'image/jpeg';
    return {
      dataUrl: `data:${mime};base64,${uint8ToBase64(bytes)}`,
      format,
    };
  } catch {
    return null;
  }
}

interface PdfLayoutConfig {
  titlePt: number;
  bodyPt: number;
  smallPt: number;
  headingPt: number;
  lineHeightMm: number;
  metaLineHeightMm: number;
  paraGapMm: number;
  headingBeforeMm: number;
  headingAfterMm: number;
  imgWidthMm: number;
  imgHeightMm: number;
  compactMode: boolean;
}

function getLayoutConfig(isCompact: boolean): PdfLayoutConfig {
  // Mirrors wordExportService.ts exact half-point sizes (26->13pt, 24->12pt, 21->10.5pt, 20->10pt, 18->9pt)
  return {
    titlePt: isCompact ? 12 : 13,
    bodyPt: isCompact ? 10 : 10.5,
    smallPt: 9,
    headingPt: isCompact ? 10.5 : 11,
    lineHeightMm: isCompact ? 4.35 : 4.7,
    metaLineHeightMm: isCompact ? 4.1 : 4.5,
    paraGapMm: isCompact ? 1.1 : 1.7,
    headingBeforeMm: isCompact ? 3.5 : 4.6,
    headingAfterMm: isCompact ? 1.8 : 2.3,
    // 260x156px @ 96dpi -> 68.8x41.3mm; 220x132px -> 58.2x34.9mm
    imgWidthMm: isCompact ? 58.2 : 68.8,
    imgHeightMm: isCompact ? 34.9 : 41.3,
    compactMode: isCompact,
  };
}

function renderCoverPage(
  doc: jsPDF,
  settings: UserSettings,
  options: {
    scopeTitle: string;
    totalEntries: number;
    studentName?: string;
    dateRangeText?: string;
  },
): void {
  const centerX = A4_WIDTH_MM / 2;
  let y = MARGIN_MM + 34;

  // University Name (UPPERCASE, 13pt bold, #1e3a8a)
  doc.setFont(FONT, 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...COLORS.coverUni);
  const uniLines = doc.splitTextToSize(
    sanitizePdfText((settings.university || 'UNIVERSITI UTARA MALAYSIA').toUpperCase()),
    CONTENT_WIDTH_MM,
  );
  doc.text(uniLines, centerX, y, { align: 'center' });
  y += uniLines.length * 6 + 6;

  // Document Title (17pt bold, #0f172a)
  doc.setFont(FONT, 'bold');
  doc.setFontSize(17);
  doc.setTextColor(...COLORS.coverTitle);
  const titleLines = doc.splitTextToSize('INDUSTRIAL TRAINING LOGBOOK DOSSIER', CONTENT_WIDTH_MM);
  doc.text(titleLines, centerX, y, { align: 'center' });
  y += titleLines.length * 7.5 + 4;

  // Scope Subtitle (11pt normal, #475569) + bottom divider (#cbd5e1)
  doc.setFont(FONT, 'normal');
  doc.setFontSize(11);
  doc.setTextColor(...COLORS.coverSub);
  const subLines = doc.splitTextToSize(sanitizePdfText(options.scopeTitle), CONTENT_WIDTH_MM);
  doc.text(subLines, centerX, y, { align: 'center' });
  y += subLines.length * 5.2 + 5;

  doc.setDrawColor(...COLORS.coverRule);
  doc.setLineWidth(0.5);
  doc.line(MARGIN_MM, y, A4_WIDTH_MM - MARGIN_MM, y);

  // Spacer before metadata block
  y += 22;

  const metaRows: Array<{ label: string; value: string; boldValue?: boolean }> = [
    { label: 'STUDENT TRAINEE: ', value: options.studentName || 'Student Trainee' },
    { label: 'HOST ORGANISATION: ', value: settings.organisation || 'Industrial Placement' },
    { label: 'DEPARTMENT / UNIT: ', value: settings.department || 'Training Unit' },
  ];

  if (settings.supervisorName?.trim()) {
    const sup = `${settings.supervisorName.trim()}${
      settings.supervisorTitle ? ` (${settings.supervisorTitle.trim()})` : ''
    }`;
    metaRows.push({ label: 'INDUSTRY SUPERVISOR: ', value: sup });
  }

  metaRows.push({
    label: 'TOTAL LOG ENTRIES: ',
    value: `${options.totalEntries} daily entries recorded`,
    boldValue: true,
  });

  if (options.dateRangeText) {
    metaRows.push({ label: 'RECORDS COVERED: ', value: options.dateRangeText });
  }

  doc.setFontSize(10);
  for (const row of metaRows) {
    doc.setFont(FONT, 'bold');
    doc.setTextColor(...COLORS.coverMeta);
    const labelText = sanitizePdfText(row.label);
    const labelWidth = doc.getTextWidth(labelText);
    doc.text(labelText, MARGIN_MM, y);

    doc.setFont(FONT, row.boldValue ? 'bold' : 'normal');
    doc.setTextColor(...COLORS.coverTitle);
    const valLines = doc.splitTextToSize(
      sanitizePdfText(row.value),
      Math.max(40, CONTENT_WIDTH_MM - labelWidth),
    );
    doc.text(valLines, MARGIN_MM + labelWidth, y);
    y += Math.max(1, valLines.length) * 5.4 + 3.2;
  }

  // Statement of Authenticity anchored near bottom
  const bottomY = Math.max(y + 30, A4_HEIGHT_MM - MARGIN_MM - 20);
  doc.setFont(FONT, 'italic');
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.footerMuted);
  doc.text(
    'Official industrial training daily documentation submitted for university academic evaluation.',
    centerX,
    bottomY,
    { align: 'center', maxWidth: CONTENT_WIDTH_MM },
  );

  doc.setFont(FONT, 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...COLORS.footerLight);
  const compiledDate = new Date().toLocaleDateString('en-MY', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  doc.text(`Compiled via MyInternLog on ${compiledDate}`, centerX, bottomY + 5.5, {
    align: 'center',
  });
}

async function renderEntryOnPdf(
  doc: jsPDF,
  entry: LogbookEntry,
  settings: UserSettings,
  includePhotos: boolean,
  hasFooter: boolean,
): Promise<{ fit: ReturnType<typeof analyzeOnePageFit> }> {
  const week = getInternshipWeek(entry.date, settings.internshipStart);
  const dateLabel = formatDate(entry.date);
  const fit = analyzeOnePageFit(entry, settings);
  const cfg = getLayoutConfig(fit.compactNeeded);
  const maxY = A4_HEIGHT_MM - MARGIN_MM - (hasFooter ? FOOTER_RESERVED_MM : 0);

  let y = MARGIN_MM + 4;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > maxY) {
      doc.addPage();
      y = MARGIN_MM + 4;
    }
  };

  // Entry Title
  doc.setFont(FONT, 'bold');
  doc.setFontSize(cfg.titlePt);
  doc.setTextColor(...COLORS.ink);
  const titleLines = doc.splitTextToSize(
    sanitizePdfText(entry.title || '(Untitled Daily Entry)'),
    CONTENT_WIDTH_MM,
  );
  doc.text(titleLines, MARGIN_MM, y);
  y += titleLines.length * (cfg.compactMode ? 5.2 : 5.8) + (cfg.compactMode ? 1.5 : 2.5);

  // Metadata Block (identical order & labels to wordExportService.ts)
  const metaItems: Array<[string, string]> = [['Date', dateLabel]];
  if (week !== null) metaItems.push(['Internship Week', `Week ${week}`]);
  if (entry.category?.trim()) metaItems.push(['Category', entry.category.trim()]);
  metaItems.push(['Organisation', settings.organisation]);
  metaItems.push(['Department', settings.department]);
  metaItems.push(['University', settings.university]);
  if (settings.supervisorName?.trim()) {
    metaItems.push(['Supervisor', settings.supervisorName.trim()]);
  }

  doc.setFontSize(cfg.smallPt);
  for (const [label, value] of metaItems) {
    ensureSpace(cfg.metaLineHeightMm);
    const prefix = sanitizePdfText(`${label}: `);
    doc.setFont(FONT, 'bold');
    doc.setTextColor(...COLORS.label);
    const labelW = doc.getTextWidth(prefix);
    doc.text(prefix, MARGIN_MM, y);

    doc.setFont(FONT, 'normal');
    doc.setTextColor(...COLORS.ink);
    const valLines = doc.splitTextToSize(
      sanitizePdfText(value || ''),
      Math.max(40, CONTENT_WIDTH_MM - labelW),
    );
    doc.text(valLines, MARGIN_MM + labelW, y);
    y += Math.max(1, valLines.length) * cfg.metaLineHeightMm;
  }

  y += cfg.compactMode ? 1.8 : 2.8;

  // Helper to render section heading + bottom rule (#bee3f8)
  const renderSectionHeading = (label: string) => {
    ensureSpace(cfg.headingBeforeMm + 8);
    y += cfg.headingBeforeMm;
    doc.setFont(FONT, 'bold');
    doc.setFontSize(cfg.headingPt);
    doc.setTextColor(...COLORS.heading);
    doc.text(sanitizePdfText(label), MARGIN_MM, y);
    y += 1.4;
    doc.setDrawColor(...COLORS.headingRule);
    doc.setLineWidth(0.35);
    doc.line(MARGIN_MM, y, A4_WIDTH_MM - MARGIN_MM, y);
    y += cfg.headingAfterMm + 2.4;
  };

  // Populated Sections ONLY (matches wordExportService.ts)
  for (const sec of SECTIONS) {
    const raw = entry[sec.genField as keyof LogbookEntry] as string;
    if (!raw?.trim()) continue;

    renderSectionHeading(sec.label);

    doc.setFont(FONT, 'normal');
    doc.setFontSize(cfg.bodyPt);
    doc.setTextColor(...COLORS.ink);

    const paragraphs = raw
      .trim()
      .split('\n')
      .filter((line) => line.trim());

    for (const para of paragraphs) {
      const normalized =
        para.startsWith('- ') || para.startsWith('• ')
          ? para.replace(/^[-•]\s*/, '\u2022 ')
          : para;
      const wrapped = doc.splitTextToSize(sanitizePdfText(normalized), CONTENT_WIDTH_MM);

      for (const line of wrapped) {
        ensureSpace(cfg.lineHeightMm);
        doc.text(line, MARGIN_MM, y);
        y += cfg.lineHeightMm;
      }
      y += cfg.paraGapMm;
    }
  }

  // Selected Images
  if (includePhotos) {
    const exportImages = entry.images.filter((img) => img.includeInExport);
    if (exportImages.length > 0) {
      const fetched: Array<{ dataUrl: string; format: 'PNG' | 'JPEG' }> = [];
      for (const img of exportImages) {
        const res = await fetchImageAsDataUrl(img.storageUrl, img.fileName);
        if (res) fetched.push(res);
      }

      if (fetched.length > 0) {
        renderSectionHeading('Activity Photos & Screenshots');
        for (const item of fetched) {
          ensureSpace(cfg.imgHeightMm + 3);
          try {
            doc.addImage(item.dataUrl, item.format, MARGIN_MM, y, cfg.imgWidthMm, cfg.imgHeightMm);
            y += cfg.imgHeightMm + 3;
          } catch {
            // Skip unrenderable image
          }
        }
      }
    }
  }

  return { fit };
}

function renderCompiledFooters(
  doc: jsPDF,
  settings: UserSettings,
  skipFirstPage: boolean,
): void {
  const totalPages = doc.getNumberOfPages();
  const startPage = skipFirstPage ? 2 : 1;
  const footerY = A4_HEIGHT_MM - 10;

  for (let page = startPage; page <= totalPages; page++) {
    doc.setPage(page);
    doc.setFontSize(8);

    // Draw right-aligned segments matching Word: `${org} · Page X of Y`
    const partOrg = sanitizePdfText(`${settings.organisation || 'MyInternLog'} · Page `);
    const partCur = String(page);
    const partOf = ' of ';
    const partTot = String(totalPages);

    doc.setFont(FONT, 'bold');
    const wTot = doc.getTextWidth(partTot);
    const wCur = doc.getTextWidth(partCur);

    doc.setFont(FONT, 'normal');
    const wOf = doc.getTextWidth(partOf);
    const wOrg = doc.getTextWidth(partOrg);

    let x = A4_WIDTH_MM - MARGIN_MM - (wOrg + wCur + wOf + wTot);

    doc.setFont(FONT, 'normal');
    doc.setTextColor(...COLORS.footerMuted);
    doc.text(partOrg, x, footerY);
    x += wOrg;

    doc.setFont(FONT, 'bold');
    doc.setTextColor(...COLORS.coverTitle);
    doc.text(partCur, x, footerY);
    x += wCur;

    doc.setFont(FONT, 'normal');
    doc.setTextColor(...COLORS.footerMuted);
    doc.text(partOf, x, footerY);
    x += wOf;

    doc.setFont(FONT, 'bold');
    doc.setTextColor(...COLORS.coverTitle);
    doc.text(partTot, x, footerY);
  }
}

// ─── Public Single-Entry PDF Export ──────────────────────────────────────────

export async function exportToPdf(
  entry: LogbookEntry,
  settings: UserSettings,
): Promise<ExportResult> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  doc.setProperties({
    title: entry.title || `Internship Logbook - ${entry.date}`,
    subject: `Daily Internship Logbook Entry for ${formatDate(entry.date)}`,
    creator: 'MyInternLog',
  });

  const { fit } = await renderEntryOnPdf(doc, entry, settings, true, false);

  const safeTitle = entry.title
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 35);
  const filename = `Internship_Logbook_${entry.date}${safeTitle ? '_' + safeTitle : ''}.pdf`;

  const blob = doc.output('blob');
  downloadBlob(blob, filename);

  return {
    success: true,
    warning: fit.warning,
    filename,
    estimatedPages: fit.estimatedPages,
  };
}

// ─── Public Multi-Entry Compiled PDF Dossier Export ──────────────────────────

export async function compileEntriesToPdf(
  allEntries: LogbookEntry[],
  settings: UserSettings,
  options: CompileOptions,
): Promise<CompileResult> {
  // 1. Filter identically to compileEntriesToWord
  const filtered = allEntries.filter((entry) => {
    if (options.statusFilter === 'completed_only' && entry.status !== 'completed') {
      return false;
    }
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

  // 2. Sort identically to compileEntriesToWord
  const isAsc = options.sortOrder !== 'desc';
  filtered.sort((a, b) => (isAsc ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)));

  // 3. Scope title, date range, and filename suffix (identical to Word)
  let scopeTitle = 'Comprehensive Internship Logbook (All Records)';
  let filenameSuffix = 'All_Entries';
  let dateRangeText = '';

  if (options.scope === 'month' && options.targetMonth) {
    const [y, m] = options.targetMonth.split('-');
    const monthName = new Date(+y, +m - 1).toLocaleDateString('en-MY', {
      month: 'long',
      year: 'numeric',
    });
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
  } else if (filtered.length > 0) {
    const firstDate = filtered[0].date;
    const lastDate = filtered[filtered.length - 1].date;
    dateRangeText = `${formatDate(firstDate)} to ${formatDate(lastDate)}`;
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  doc.setProperties({
    title: scopeTitle,
    subject: `Compiled Industrial Training Logbook (${filtered.length} entries)`,
    creator: 'MyInternLog',
  });

  const includeCover = options.includeCoverPage !== false;
  let hasStartedPage = false;

  if (includeCover) {
    renderCoverPage(doc, settings, {
      scopeTitle,
      totalEntries: filtered.length,
      studentName: options.studentName,
      dateRangeText,
    });
    hasStartedPage = true;
  }

  let hasWarnings = false;
  for (const entry of filtered) {
    if (hasStartedPage) {
      doc.addPage();
    }
    hasStartedPage = true;
    const { fit } = await renderEntryOnPdf(
      doc,
      entry,
      settings,
      options.includePhotos !== false,
      true,
    );
    if (!fit.fitsOnOnePage) hasWarnings = true;
  }

  renderCompiledFooters(doc, settings, includeCover);

  const filename = `Internship_Dossier_${filenameSuffix}.pdf`;
  const blob = doc.output('blob');
  downloadBlob(blob, filename);

  return {
    success: true,
    filename,
    totalEntries: filtered.length,
    totalEstimatedPages: doc.getNumberOfPages(),
    warning: hasWarnings
      ? 'Some entries contained extensive text and may span across more than 1 page.'
      : undefined,
  };
}

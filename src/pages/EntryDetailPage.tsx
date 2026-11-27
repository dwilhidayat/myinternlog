import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  Edit,
  Trash2,
  Download,
  FileDown,
  Copy,
  Check,
  RefreshCw,
  AlertTriangle,
  Printer,
  ImageIcon,
  ArrowLeft,
  Calendar,
  Building2,
  GraduationCap,
  User,
  X,
} from 'lucide-react';
import { useLogbook } from '../contexts/LogbookContext';
import { useAuth } from '../contexts/AuthContext';
import {
  Button,
  Card,
  Badge,
  Spinner,
  Skeleton,
  PageWrapper,
  AlertBox,
  ConfirmDialog,
} from '../components/ui';
import { generateContent } from '../services/aiService';
import { exportToWord, analyzeOnePageFit } from '../services/wordExportService';
import { exportToPdf } from '../services/pdfExportService';
import type { LogbookEntry, SectionKey } from '../types';
import { SECTIONS } from '../types';
import { formatDate, getInternshipWeek, copyToClipboard } from '../utils/helpers';

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleClick = async () => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } else {
      toast.error('Could not copy.');
    }
  };
  return (
    <button
      onClick={handleClick}
      className="text-xs px-2.5 py-1 rounded-md bg-[#f3f0e9] hover:bg-[#e7e2d8] text-stone-700 flex items-center gap-1 font-medium transition-colors cursor-pointer"
      title="Copy section"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
      <span>{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

export function EntryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { getEntry, editEntry, removeEntry, settings } = useLogbook();
  const { getIdToken } = useAuth();
  const navigate = useNavigate();

  const [entry, setEntry] = useState<LogbookEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [exportingWord, setExportingWord] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [regenerating, setRegenerating] = useState<Set<string>>(new Set());
  const [exportWarning, setExportWarning] = useState('');
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const e = await getEntry(id);
      setEntry(e);
      setLoading(false);
    })();
  }, [id, getEntry]);

  if (loading) {
    return (
      <PageWrapper maxWidth="5xl">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <Skeleton className="h-8 w-36 rounded-lg" />
            <Skeleton className="h-8 w-52 rounded-lg" />
          </div>
          <Card className="p-8 space-y-4">
            <Skeleton className="h-4 w-32 rounded-md" />
            <Skeleton className="h-9 w-2/3 rounded-lg" />
            <Skeleton className="h-4 w-1/2 rounded-md" />
            <div className="pt-4 space-y-3">
              <Skeleton className="h-4 w-40 rounded-md" />
              <Skeleton className="h-24 w-full rounded-lg" />
            </div>
          </Card>
        </div>
      </PageWrapper>
    );
  }

  if (!entry) {
    return (
      <PageWrapper maxWidth="5xl" title="Entry Not Found">
        <p className="text-stone-500">This entry could not be found. It may have been deleted.</p>
        <Button className="mt-4" onClick={() => navigate('/')}>Back to Overview</Button>
      </PageWrapper>
    );
  }

  const week = getInternshipWeek(entry.date, settings.internshipStart);
  const fitAnalysis = analyzeOnePageFit(entry, settings);
  const occupancyPct = Math.round(fitAnalysis.estimatedPages * 100);

  const allText = SECTIONS
    .filter((s) => entry[s.genField as keyof LogbookEntry])
    .map((s) => `${s.label}:\n${entry[s.genField as keyof LogbookEntry]}`)
    .join('\n\n');

  const handleCopyAll = async () => {
    const ok = await copyToClipboard(allText);
    if (ok) toast.success('All content copied to clipboard.');
    else toast.error('Could not copy.');
  };

  const handleExportWord = async () => {
    setExportingWord(true);
    setExportWarning('');
    try {
      const result = await exportToWord(entry, settings);
      if (result.warning) {
        setExportWarning(result.warning);
        toast(result.warning, { icon: '⚠️', duration: 6000 });
      }
      toast.success(`Downloaded Word: ${result.filename}`);
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Word export failed.');
    } finally {
      setExportingWord(false);
    }
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    setExportWarning('');
    try {
      const result = await exportToPdf(entry, settings);
      if (result.warning) {
        setExportWarning(result.warning);
        toast(result.warning, { icon: '⚠️', duration: 6000 });
      }
      toast.success(`Downloaded PDF: ${result.filename}`);
    } catch (err: unknown) {
      toast.error((err as Error).message || 'PDF export failed.');
    } finally {
      setExportingPdf(false);
    }
  };

  const handlePrintPDF = () => {
    window.print();
  };

  const handleDelete = async () => {
    try {
      await removeEntry(entry.id);
      toast.success('Entry deleted.');
      navigate('/logbook');
    } catch {
      toast.error('Delete failed.');
    }
  };

  const handleRegenerate = async (section: SectionKey) => {
    setRegenerating((prev) => new Set(prev).add(section));
    try {
      const token = await getIdToken();
      const result = await generateContent(
        {
          section,
          rawActivities: entry.rawActivities,
          rawIssues: entry.rawIssues,
          rawSolutions: entry.rawSolutions,
          rawKnowledge: entry.rawKnowledge,
          rawOutcomes: entry.rawOutcomes,
          rawReflection: entry.rawReflection,
          title: entry.title,
          date: entry.date,
          organisation: settings.organisation,
          department: settings.department,
        },
        token,
        settings.geminiApiKey,
      );
      const genKey = `gen${section}` as keyof LogbookEntry;
      const newVal = (result as Record<string, string>)[`gen${section}`] ?? '';
      const updated = { ...entry, [genKey]: newVal };
      setEntry(updated);
      await editEntry(entry.id, { [genKey]: newVal });
      toast.success(`${section} section regenerated.`);
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Regeneration failed.');
    } finally {
      setRegenerating((prev) => {
        const n = new Set(prev);
        n.delete(section);
        return n;
      });
    }
  };

  return (
    <PageWrapper maxWidth="5xl">
      {/* Top Action Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 no-print">
        <Button
          variant="ghost"
          size="sm"
          icon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => navigate('/logbook')}
          className="self-start"
        >
          Back to Archive
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={entry.status === 'completed' ? 'completed' : 'draft'}>
            {entry.status === 'completed' ? 'Completed' : 'Draft'}
          </Badge>
          {week !== null && <Badge variant="blue">Week {week}</Badge>}

          <div className="h-4 w-px bg-[#dfd9cc] mx-0.5 hidden sm:block" />

          <Button
            variant="outline"
            size="sm"
            icon={<Edit className="h-3.5 w-3.5" />}
            onClick={() => navigate(`/entries/${entry.id}/edit`)}
          >
            Edit
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={<Copy className="h-3.5 w-3.5" />}
            onClick={handleCopyAll}
            disabled={!allText}
            title="Copy all generated text"
          >
            Copy
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={<Download className="h-3.5 w-3.5 text-[#1e3a5f]" />}
            onClick={handleExportWord}
            loading={exportingWord}
          >
            Word (.docx)
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<FileDown className="h-3.5 w-3.5" />}
            onClick={handleExportPdf}
            loading={exportingPdf}
            title="Download PDF with exact Word layout"
          >
            PDF (.pdf)
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={<Printer className="h-3.5 w-3.5" />}
            onClick={handlePrintPDF}
            title="Print page"
          >
            Print
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={<Trash2 className="h-3.5 w-3.5 text-rose-600" />}
            onClick={() => setDeleteOpen(true)}
            className="text-rose-700 hover:bg-rose-50"
          >
            Delete
          </Button>
        </div>
      </div>

      {/* Export Warning Notice */}
      {exportWarning && (
        <div className="mb-4 no-print">
          <AlertBox type="warning">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0 text-amber-700" />
              <div>
                <p className="font-bold">Page Overflow Notice</p>
                <p className="mt-0.5 text-xs text-amber-900">{exportWarning}</p>
              </div>
            </div>
          </AlertBox>
        </div>
      )}

      {/* Unified Academic Logbook Dossier Sheet */}
      <article className="dossier-paper rounded-2xl border-t-[3px] border-t-[#1e3a5f] p-6 sm:p-10 space-y-7">
        {/* Document Masthead */}
        <div className="pb-6 border-b border-[#ece8df]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 mb-2.5">
            <span className="font-mono font-semibold text-[#1e3a5f] flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              {formatDate(entry.date)}
            </span>
            {entry.category && (
              <span className="text-stone-700 bg-[#f3f0e9] border border-[#e5e0d5] px-2.5 py-0.5 rounded-md text-[11px] font-semibold">
                {entry.category}
              </span>
            )}
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#102a43] leading-snug">
            {entry.title || '(Untitled Entry)'}
          </h1>

          {/* Structured Metadata Grid (mirrors Word & PDF header) */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2.5 pt-4 mt-4 border-t border-[#f2efe8] text-xs">
            <div className="flex items-start gap-2">
              <Building2 className="h-3.5 w-3.5 text-stone-400 mt-0.5 shrink-0" />
              <div>
                <dt className="text-[10px] font-mono uppercase tracking-wider text-stone-400">Organisation</dt>
                <dd className="font-medium text-stone-800">
                  {settings.organisation || 'Organisation'}
                  {settings.department ? ` · ${settings.department}` : ''}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <GraduationCap className="h-3.5 w-3.5 text-stone-400 mt-0.5 shrink-0" />
              <div>
                <dt className="text-[10px] font-mono uppercase tracking-wider text-stone-400">University</dt>
                <dd className="font-medium text-stone-800">
                  {settings.university || 'Universiti Utara Malaysia (UUM)'}
                </dd>
              </div>
            </div>

            {settings.supervisorName?.trim() && (
              <div className="flex items-start gap-2">
                <User className="h-3.5 w-3.5 text-stone-400 mt-0.5 shrink-0" />
                <div>
                  <dt className="text-[10px] font-mono uppercase tracking-wider text-stone-400">Supervisor</dt>
                  <dd className="font-medium text-stone-800">{settings.supervisorName.trim()}</dd>
                </div>
              </div>
            )}
          </dl>

          {/* Slim A4 Page Occupancy Bar (Hidden on Print) */}
          <div className="mt-5 pt-3.5 border-t border-[#f2efe8] no-print">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
              <span className="text-stone-600 font-medium">
                A4 Word & PDF Fit: <strong className="font-mono text-[#152232]">~{occupancyPct}%</strong> of 1 page
              </span>
              {fitAnalysis.fitsOnOnePage ? (
                <span className="text-emerald-800 font-semibold text-[11px]">
                  ✓ Fits cleanly on 1 A4 page
                </span>
              ) : (
                <span className="text-amber-800 font-semibold text-[11px] flex items-center gap-1">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                  Near or above 1 page — {fitAnalysis.recommendation}
                </span>
              )}
            </div>
            <div className="h-1.5 w-full bg-[#efece5] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  fitAnalysis.fitsOnOnePage ? 'bg-emerald-600' : 'bg-amber-500'
                }`}
                style={{ width: `${Math.min(100, occupancyPct)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Formal Sections (mirrors Word & PDF typography & blue-slate underline rule) */}
        <div className="space-y-6">
          {SECTIONS.map((sec) => {
            const text = entry[sec.genField as keyof LogbookEntry] as string;
            if (!text?.trim()) return null;
            return (
              <section key={sec.key} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#bee3f8]">
                  <h3 className="text-xs font-bold text-[#1e3a5f] uppercase tracking-wider font-mono">
                    {sec.label}
                  </h3>
                  <div className="flex items-center gap-1.5 no-print">
                    <CopyButton text={text} />
                    <button
                      onClick={() => handleRegenerate(sec.key)}
                      disabled={regenerating.has(sec.key)}
                      className="text-xs px-2.5 py-1 rounded-md bg-[#eef2f7] hover:bg-[#dfe8f2] text-[#1e3a5f] flex items-center gap-1 font-medium transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {regenerating.has(sec.key) ? <Spinner size="sm" /> : <RefreshCw className="h-3 w-3" />}
                      <span>Re-polish</span>
                    </button>
                  </div>
                </div>
                <div className="text-[14.5px] text-[#102a43] whitespace-pre-wrap leading-[1.7] font-normal">
                  {text}
                </div>
              </section>
            );
          })}

          {!SECTIONS.some((s) => entry[s.genField as keyof LogbookEntry]) && (
            <div className="py-10 text-center text-xs text-stone-500 space-y-3 no-print">
              <p>No formal logbook content has been generated for this date yet.</p>
              <Button
                size="sm"
                icon={<Edit className="h-3.5 w-3.5" />}
                onClick={() => navigate(`/entries/${entry.id}/edit`)}
              >
                Edit & Fill in Details
              </Button>
            </div>
          )}
        </div>

        {/* Evidence Photos */}
        {entry.images.length > 0 && (
          <section className="pt-2 space-y-3">
            <h3 className="text-xs font-bold text-[#1e3a5f] uppercase tracking-wider font-mono pb-1.5 border-b border-[#bee3f8] flex items-center gap-2">
              <ImageIcon className="h-3.5 w-3.5" />
              Activity Photos & Screenshots ({entry.images.length})
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {entry.images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setLightboxUrl(img.storageUrl)}
                  className="relative rounded-xl overflow-hidden border border-[#e5e0d5] aspect-video bg-[#f6f4ef] group cursor-zoom-in text-left"
                >
                  <img
                    src={img.storageUrl}
                    alt={img.fileName}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                  <div
                    className={`absolute bottom-0 inset-x-0 text-[10px] text-center py-0.5 font-semibold no-print ${
                      img.includeInExport ? 'bg-[#152232]/85 text-white' : 'bg-stone-800/75 text-stone-300'
                    }`}
                  >
                    {img.includeInExport ? 'Included in Word & PDF' : 'Omitted from Export'}
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </article>

      {/* Image Lightbox Preview */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-[#0e1722]/85 backdrop-blur-xs flex items-center justify-center p-4 no-print"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            aria-label="Close image preview"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Evidence full preview"
            className="max-w-full max-h-[88vh] rounded-xl shadow-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      <ConfirmDialog
        open={deleteOpen}
        title="Delete Logbook Entry?"
        description={`"${entry.title || 'This entry'}" recorded on ${formatDate(entry.date)} will be permanently removed.`}
        confirmLabel="Delete Permanently"
        dangerous
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </PageWrapper>
  );
}

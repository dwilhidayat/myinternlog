import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  Edit,
  Trash2,
  Download,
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
  FileText,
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
      className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1 font-medium transition-colors"
      title="Copy section"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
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
  const [exporting, setExporting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [regenerating, setRegenerating] = useState<Set<string>>(new Set());
  const [exportWarning, setExportWarning] = useState('');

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
            <Skeleton className="h-8 w-36 rounded-xl" />
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>
          <Card className="p-6 space-y-3">
            <Skeleton className="h-4 w-32 rounded-md" />
            <Skeleton className="h-8 w-2/3 rounded-xl" />
            <Skeleton className="h-4 w-1/2 rounded-md" />
          </Card>
          <Card className="p-5 space-y-3">
            <Skeleton className="h-4 w-28 rounded-md" />
            <Skeleton className="h-20 w-full rounded-xl" />
          </Card>
        </div>
      </PageWrapper>
    );
  }

  if (!entry) {
    return (
      <PageWrapper maxWidth="5xl" title="Entry Not Found">
        <p className="text-slate-500">This entry could not be found. It may have been deleted.</p>
        <Button className="mt-4" onClick={() => navigate('/')}>Back to Dashboard</Button>
      </PageWrapper>
    );
  }

  const week = getInternshipWeek(entry.date, settings.internshipStart);
  const fitAnalysis = analyzeOnePageFit(entry, settings);

  const allText = SECTIONS
    .filter((s) => entry[s.genField as keyof LogbookEntry])
    .map((s) => `${s.label}:\n${entry[s.genField as keyof LogbookEntry]}`)
    .join('\n\n');

  const handleCopyAll = async () => {
    const ok = await copyToClipboard(allText);
    if (ok) toast.success('All content copied to clipboard.');
    else toast.error('Could not copy.');
  };

  const handleExport = async () => {
    setExporting(true);
    setExportWarning('');
    try {
      const result = await exportToWord(entry, settings);
      if (result.warning) {
        setExportWarning(result.warning);
        toast(result.warning, { icon: '⚠️', duration: 6000 });
      }
      toast.success(`Downloaded: ${result.filename}`);
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Word export failed.');
    } finally {
      setExporting(false);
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
      {/* Top Navigation & Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <Button
          variant="ghost"
          size="sm"
          icon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => navigate('/')}
          className="self-start text-xs font-medium"
        >
          Back to Dashboard
        </Button>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={entry.status === 'completed' ? 'completed' : 'draft'}>
            {entry.status === 'completed' ? 'Completed' : 'Draft'}
          </Badge>
          {week !== null && (
            <Badge variant="blue">Week {week}</Badge>
          )}

          <div className="h-4 w-px bg-slate-200 mx-1 hidden sm:block" />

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
            variant="primary"
            size="sm"
            className="bg-slate-900 hover:bg-slate-800 text-white font-medium"
            icon={<Download className="h-3.5 w-3.5" />}
            onClick={handleExport}
            loading={exporting}
          >
            Word (.docx)
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={<Printer className="h-3.5 w-3.5" />}
            onClick={handlePrintPDF}
          >
            Print
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={<Trash2 className="h-3.5 w-3.5 text-rose-600" />}
            onClick={() => setDeleteOpen(true)}
            className="text-rose-600 border-slate-200 hover:border-rose-200 hover:bg-rose-50"
          >
            Delete
          </Button>
        </div>
      </div>

      {/* Export Warning Notice if any */}
      {exportWarning && (
        <div className="mb-4">
          <AlertBox type="warning">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0 text-amber-600" />
              <div>
                <p className="font-bold">Page Overflow Notice</p>
                <p className="mt-0.5 text-xs text-amber-800">{exportWarning}</p>
              </div>
            </div>
          </AlertBox>
        </div>
      )}

      {/* ─── Unified Academic Logbook Dossier ───────────────────────────────── */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-[0_1px_3px_0_rgba(0,0,0,0.02)] p-6 sm:p-8 space-y-6">
        {/* Document Masthead */}
        <div className="pb-6 border-b border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-2">
            <span className="font-semibold text-slate-700 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              {formatDate(entry.date)}
            </span>
            {entry.category && (
              <span className="text-slate-700 bg-slate-100 px-2 py-0.5 rounded text-[11px] font-medium">
                {entry.category}
              </span>
            )}
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {entry.title || '(Untitled Entry)'}
          </h1>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-2">
            <span className="flex items-center gap-1.5 text-slate-700 font-medium">
              <Building2 className="h-3.5 w-3.5 text-slate-400" />
              {settings.organisation || 'Organisation'} ({settings.department || 'Department'})
            </span>
            <span>•</span>
            <span className="flex items-center gap-1.5 text-slate-700 font-medium">
              <GraduationCap className="h-3.5 w-3.5 text-slate-400" />
              {settings.university || 'University'}
            </span>
          </div>

          {/* One-Page Word Fit Status Indicator */}
          <div className="mt-4 pt-3 border-t border-slate-100">
            {fitAnalysis.fitsOnOnePage ? (
              <div className="text-xs text-emerald-800 bg-emerald-50/70 border border-emerald-200/70 rounded-lg p-2.5 flex items-center justify-between">
                <span className="font-medium">
                  Word Document Target: <strong>1 A4 Page</strong> (~{Math.round(fitAnalysis.estimatedPages * 100)}% page occupancy)
                </span>
                <span className="font-semibold text-emerald-700 flex items-center gap-1">
                  ✓ Fits on 1 page
                </span>
              </div>
            ) : (
              <div className="text-xs text-amber-900 bg-amber-50/70 border border-amber-200/70 rounded-lg p-2.5 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  Estimated {Math.round(fitAnalysis.estimatedPages * 100)}% of A4 page
                </div>
                <p className="text-amber-800">{fitAnalysis.recommendation}</p>
              </div>
            )}
          </div>
        </div>

        {/* Evidence Photos Attachment */}
        {entry.images.length > 0 && (
          <div className="pb-6 border-b border-slate-100">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-2 mb-3">
              <ImageIcon className="h-3.5 w-3.5 text-slate-600" />
              Attached Evidence Photos ({entry.images.length})
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {entry.images.map((img) => (
                <div key={img.id} className="relative rounded-lg overflow-hidden border border-slate-200 aspect-video bg-slate-100 shadow-2xs">
                  <img src={img.storageUrl} alt={img.fileName} className="w-full h-full object-cover" />
                  <div className={`absolute bottom-0 inset-x-0 text-[10px] text-center py-0.5 font-semibold ${
                    img.includeInExport ? 'bg-slate-900/85 text-white' : 'bg-slate-800/80 text-slate-300'
                  }`}>
                    {img.includeInExport ? 'In Word Report' : 'Omitted from Word'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Formal Sections */}
        <div className="space-y-6 divide-y divide-slate-100">
          {SECTIONS.map((sec) => {
            const text = entry[sec.genField as keyof LogbookEntry] as string;
            if (!text?.trim()) return null;
            return (
              <div key={sec.key} className="pt-6 first:pt-0 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                    <FileText className="h-3.5 w-3.5 text-slate-600" />
                    {sec.label}
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <CopyButton text={text} />
                    <button
                      onClick={() => handleRegenerate(sec.key)}
                      disabled={regenerating.has(sec.key)}
                      className="text-xs px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1 font-medium transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {regenerating.has(sec.key) ? <Spinner size="sm" /> : <RefreshCw className="h-3 w-3" />}
                      <span>Re-polish</span>
                    </button>
                  </div>
                </div>
                <div className="text-[14px] text-slate-800 whitespace-pre-wrap leading-relaxed font-normal pt-1">
                  {text}
                </div>
              </div>
            );
          })}

          {!SECTIONS.some((s) => entry[s.genField as keyof LogbookEntry]) && (
            <div className="py-8 text-center text-xs text-slate-500 space-y-3">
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
      </div>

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

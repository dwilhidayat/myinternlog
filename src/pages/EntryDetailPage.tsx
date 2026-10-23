import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  Edit, Trash2, Download, Copy, Check, RefreshCw, AlertTriangle, Printer
} from 'lucide-react';
import { useLogbook } from '../contexts/LogbookContext';
import { useAuth } from '../contexts/AuthContext';
import {
  Button, Card, Badge, SectionHeading, Spinner, PageWrapper, AlertBox, ConfirmDialog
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
      className="text-xs px-2 py-0.5 rounded-md bg-navy-50 text-navy-600 hover:bg-navy-100 flex items-center gap-1 transition-colors"
      title="Copy section"
    >
      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      {copied ? 'Copied' : 'Copy'}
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
      <PageWrapper>
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      </PageWrapper>
    );
  }

  if (!entry) {
    return (
      <PageWrapper title="Entry Not Found">
        <p className="text-navy-500">This entry could not be found. It may have been deleted.</p>
        <Button className="mt-4" onClick={() => navigate('/logbook')}>Back to Logbook</Button>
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
    <PageWrapper>
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-navy-900">
              {entry.title || '(Untitled Entry)'}
            </h1>
            <p className="text-sm text-navy-500 mt-1">{formatDate(entry.date)}</p>
          </div>
          <Badge variant={entry.status === 'completed' ? 'completed' : 'draft'}>
            {entry.status === 'completed' ? 'Completed' : 'Draft'}
          </Badge>
        </div>

        {/* Metadata Badges */}
        <div className="flex flex-wrap gap-2 mt-2">
          {week !== null && (
            <Badge variant="blue">Week {week}</Badge>
          )}
          {entry.category && (
            <Badge>{entry.category}</Badge>
          )}
        </div>

        {/* Info Row */}
        <div className="text-xs text-navy-400 mt-2 space-y-0.5">
          <p>{settings.organisation} · {settings.department} · {settings.university}</p>
          {entry.updatedAt && (
            <p>Last updated: {new Date(entry.updatedAt).toLocaleString()}</p>
          )}
        </div>
      </div>

      {/* One-Page Word Fit Status Indicator */}
      <div className="mb-4">
        {fitAnalysis.fitsOnOnePage ? (
          <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 flex items-center justify-between">
            <span>
              Target: <strong>1 A4 Page</strong> (Est. {Math.round(fitAnalysis.estimatedPages * 100)}% of page)
            </span>
            <span className="font-semibold text-emerald-800">Fits on 1 page</span>
          </div>
        ) : (
          <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5 space-y-1">
            <div className="flex items-center gap-1 font-semibold">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
              Overflow Warning: Estimated {Math.round(fitAnalysis.estimatedPages * 100)}% of A4 page
            </div>
            <p>{fitAnalysis.recommendation}</p>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2 mb-6">
        <Button
          variant="outline"
          size="sm"
          icon={<Edit className="h-4 w-4" />}
          onClick={() => navigate(`/entries/${entry.id}/edit`)}
        >
          Edit Entry
        </Button>
        <Button
          variant="outline"
          size="sm"
          icon={<Copy className="h-4 w-4" />}
          onClick={handleCopyAll}
          disabled={!allText}
        >
          Copy All Text
        </Button>
        <Button
          variant="primary"
          size="sm"
          icon={<Download className="h-4 w-4" />}
          onClick={handleExport}
          loading={exporting}
        >
          Download Word (.docx)
        </Button>
        <Button
          variant="outline"
          size="sm"
          icon={<Printer className="h-4 w-4" />}
          onClick={handlePrintPDF}
          title="Print or Save as PDF"
        >
          PDF / Print
        </Button>
        <Button
          variant="danger"
          size="sm"
          icon={<Trash2 className="h-4 w-4" />}
          onClick={() => setDeleteOpen(true)}
        >
          Delete
        </Button>
      </div>

      {/* Export Warning */}
      {exportWarning && (
        <AlertBox type="warning">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium">Page Overflow Warning</p>
              <p className="mt-0.5 text-sm">{exportWarning}</p>
            </div>
          </div>
        </AlertBox>
      )}

      {/* Images Section */}
      {entry.images.length > 0 && (
        <Card className="p-4 mb-4">
          <SectionHeading>Pictures & Screenshots</SectionHeading>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {entry.images.map((img) => (
              <div key={img.id} className="relative rounded-lg overflow-hidden border border-navy-200 aspect-square">
                <img src={img.storageUrl} alt={img.fileName} className="w-full h-full object-cover" />
                <div className={`absolute bottom-0 inset-x-0 text-[10px] text-center py-0.5 font-medium ${
                  img.includeInExport ? 'bg-blue-600/90 text-white' : 'bg-navy-900/70 text-navy-200'
                }`}>
                  {img.includeInExport ? 'Exported in Word' : 'Excluded from Word'}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Logbook Sections (Only Populated) */}
      <div className="space-y-4">
        {SECTIONS.map((sec) => {
          const text = entry[sec.genField as keyof LogbookEntry] as string;
          if (!text?.trim()) return null;
          return (
            <Card key={sec.key} className="p-4">
              <div className="flex items-center justify-between mb-2 gap-2">
                <h3 className="text-sm font-semibold text-navy-800">{sec.label}</h3>
                <div className="flex gap-1">
                  <CopyButton text={text} />
                  <button
                    onClick={() => handleRegenerate(sec.key)}
                    disabled={regenerating.has(sec.key)}
                    className="text-xs px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 flex items-center gap-1 transition-colors disabled:opacity-50"
                  >
                    {regenerating.has(sec.key) ? <Spinner size="sm" /> : <RefreshCw className="h-3 w-3" />}
                    Regenerate
                  </button>
                </div>
              </div>
              <div className="text-sm text-navy-700 whitespace-pre-wrap leading-relaxed">
                {text}
              </div>
            </Card>
          );
        })}

        {!SECTIONS.some((s) => entry[s.genField as keyof LogbookEntry]) && (
          <Card className="p-6 text-center">
            <p className="text-navy-500 text-sm">No generated content saved yet.</p>
            <Button
              className="mt-3"
              size="sm"
              icon={<Edit className="h-4 w-4" />}
              onClick={() => navigate(`/entries/${entry.id}/edit`)}
            >
              Edit Entry
            </Button>
          </Card>
        )}
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete Entry?"
        description={`"${entry.title || 'This entry'}" will be permanently deleted. This action cannot be undone.`}
        confirmLabel="Delete"
        dangerous
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </PageWrapper>
  );
}

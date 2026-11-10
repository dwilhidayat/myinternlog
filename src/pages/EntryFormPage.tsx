import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, Link, useSearchParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  Sparkles,
  Upload,
  X,
  Eye,
  RefreshCw,
  Copy,
  Check,
  AlertTriangle,
  ImageIcon,
  Camera,
  CheckCircle2,
  Clock,
  ArrowLeft,
  Lightbulb,
  FileText,
  Calendar,
  HeartPulse,
  Info,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLogbook } from '../contexts/LogbookContext';
import {
  Button,
  Input,
  Textarea,
  Card,
  AlertBox,
  Spinner,
  PageWrapper,
  Badge,
} from '../components/ui';
import { uploadImage, deleteImage, validateImageFile } from '../services/storageService';
import { generateContent, isAiConfigured } from '../services/aiService';
import type { LogbookEntry, EntryImage, SectionKey } from '../types';
import { SECTIONS } from '../types';
import { todayISO, generateId, copyToClipboard } from '../utils/helpers';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function emptyEntry(userId: string): Omit<LogbookEntry, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    userId,
    date: todayISO(),
    title: '',
    category: '',
    status: 'draft',
    rawActivities: '',
    rawIssues: '',
    rawSolutions: '',
    rawKnowledge: '',
    rawOutcomes: '',
    rawReflection: '',
    genActivities: '',
    genIssues: '',
    genSolutions: '',
    genKnowledge: '',
    genOutcomes: '',
    genReflection: '',
    images: [],
  };
}

// ─── Image Preview Grid ───────────────────────────────────────────────────────

function ImageGrid({
  images,
  onRemove,
  onToggleExport,
}: {
  images: EntryImage[];
  onRemove: (id: string) => void;
  onToggleExport: (id: string) => void;
}) {
  if (images.length === 0) return null;
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
      {images.map((img) => (
        <div
          key={img.id}
          className="relative group rounded-xl overflow-hidden border border-slate-200 aspect-video bg-slate-100 shadow-2xs"
        >
          <img
            src={img.storageUrl}
            alt={img.fileName}
            className="w-full h-full object-cover transition-transform group-hover:scale-105 duration-200"
          />

          {/* Remove button */}
          <button
            type="button"
            onClick={() => onRemove(img.id)}
            className="absolute top-1.5 right-1.5 bg-rose-600 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-90 hover:opacity-100 shadow-sm transition-all"
            title="Remove image"
          >
            <X className="h-3.5 w-3.5" />
          </button>

          {/* Export toggle */}
          <button
            type="button"
            onClick={() => onToggleExport(img.id)}
            title={img.includeInExport ? 'Included in Word export' : 'Excluded from Word export'}
            className={`absolute bottom-1.5 left-1.5 rounded-lg px-2 py-0.5 flex items-center gap-1 text-[11px] font-semibold border backdrop-blur-md transition-all shadow-sm
              ${img.includeInExport
                ? 'bg-blue-600/90 text-white border-blue-600'
                : 'bg-white/90 text-slate-600 border-slate-300'}`}
          >
            <Eye className="h-3 w-3" />
            <span>{img.includeInExport ? 'In Word' : 'Omitted'}</span>
          </button>
        </div>
      ))}
    </div>
  );
}

// ─── Generated Section Card ───────────────────────────────────────────────────

function GeneratedSection({
  value,
  onChange,
  onRegenerate,
  loading,
}: {
  value: string;
  onChange: (v: string) => void;
  onRegenerate: () => void;
  loading: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  if (!value) return null;

  return (
    <div className="mt-3 pt-3 border-t border-blue-100/80 bg-blue-50/30 -mx-4 px-4 pb-2 rounded-b-2xl">
      <div className="flex items-center justify-between mb-1.5 gap-2">
        <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-blue-600" />
          <span>Polished Formal English</span>
        </span>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            className="text-xs px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center gap-1 font-medium shadow-2xs transition-colors"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <button
            type="button"
            onClick={onRegenerate}
            disabled={loading}
            className="text-xs px-2.5 py-1 rounded-lg bg-blue-600 text-white hover:bg-blue-700 flex items-center gap-1 font-semibold shadow-2xs transition-colors disabled:opacity-50"
          >
            {loading ? <Spinner size="sm" /> : <RefreshCw className="h-3 w-3" />}
            <span>Re-polish</span>
          </button>
        </div>
      </div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-blue-200/90 bg-white px-3.5 py-2.5 text-sm text-slate-900 leading-relaxed
          focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none shadow-2xs transition-all min-h-[80px]"
        rows={Math.max(2, value.split('\n').length + 1)}
      />
    </div>
  );
}

// ─── Main Entry Form ──────────────────────────────────────────────────────────

export function EntryFormPage() {
  const { id } = useParams<{ id?: string }>();
  const [searchParams] = useSearchParams();
  const dateFromQuery = searchParams.get('date');
  const isEditing = Boolean(id);
  const { user, getIdToken } = useAuth();
  const { getEntry, addEntry, editEntry, settings } = useLogbook();
  const navigate = useNavigate();

  const [form, setForm] = useState<Omit<LogbookEntry, 'id' | 'createdAt' | 'updatedAt'>>(() => {
    const base = emptyEntry(user?.uid ?? '');
    if (dateFromQuery) {
      base.date = dateFromQuery;
    }
    return base;
  });
  const [localImagePreviews, setLocalImagePreviews] = useState<
    Array<{ id: string; previewUrl: string; file: File; includeInExport: boolean }>
  >([]);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [generatingSections, setGeneratingSections] = useState<Set<string>>(new Set());
  const [generatingAll, setGeneratingAll] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingEntry, setLoadingEntry] = useState(isEditing);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [unsaved, setUnsaved] = useState(false);
  const [aiError, setAiError] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const entryIdRef = useRef<string | null>(id || null);

  // Load existing entry for editing
  useEffect(() => {
    if (!isEditing || !id) return;
    (async () => {
      const entry = await getEntry(id);
      if (entry) {
        const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = entry;
        setForm(rest);
      }
      setLoadingEntry(false);
    })();
  }, [id, isEditing, getEntry]);

  // Warn on unsaved changes
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (unsaved) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [unsaved]);

  const setField = <K extends keyof typeof form>(key: K, value: typeof form[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setUnsaved(true);
  };

  // ── Image handling ───────────────────────────────────────────────────────

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const validationErrors: string[] = [];
    const valid: File[] = [];

    for (const file of files) {
      const err = validateImageFile(file);
      if (err) {
        validationErrors.push(err);
      } else {
        valid.push(file);
      }
    }

    if (validationErrors.length > 0) {
      toast.error(validationErrors[0]);
    }

    const previews = valid.map((file) => ({
      id: generateId(),
      previewUrl: URL.createObjectURL(file),
      file,
      includeInExport: true,
    }));
    setLocalImagePreviews((prev) => [...prev, ...previews]);
    setUnsaved(true);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeLocalPreview = (id: string) => {
    setLocalImagePreviews((prev) => {
      const item = prev.find((p) => p.id === id);
      if (item) URL.revokeObjectURL(item.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
    setUnsaved(true);
  };

  const removeUploadedImage = async (imgId: string) => {
    const img = form.images.find((i) => i.id === imgId);
    if (img?.storagePath) {
      try { await deleteImage(img.storagePath); } catch { /* non-blocking */ }
    }
    setField('images', form.images.filter((i) => i.id !== imgId));
  };

  const toggleExportLocal = (id: string) => {
    setLocalImagePreviews((prev) =>
      prev.map((p) => p.id === id ? { ...p, includeInExport: !p.includeInExport } : p)
    );
  };

  const toggleExportUploaded = (imgId: string) => {
    setField(
      'images',
      form.images.map((i) => i.id === imgId ? { ...i, includeInExport: !i.includeInExport } : i)
    );
  };

  // Merge local previews into EntryImage format for display
  const allImagePreviews: EntryImage[] = [
    ...form.images,
    ...localImagePreviews.map((p) => ({
      id: p.id,
      storageUrl: p.previewUrl,
      storagePath: '',
      fileName: p.file.name,
      includeInExport: p.includeInExport,
    })),
  ];

  // ── AI generation ────────────────────────────────────────────────────────

  const buildGenerateRequest = (section: SectionKey | 'all') => ({
    section,
    rawActivities: form.rawActivities,
    rawIssues: form.rawIssues,
    rawSolutions: form.rawSolutions,
    rawKnowledge: form.rawKnowledge,
    rawOutcomes: form.rawOutcomes,
    rawReflection: form.rawReflection,
    title: form.title,
    date: form.date,
    organisation: settings.organisation,
    department: settings.department,
  });

  const handleGenerateAll = async () => {
    setAiError('');
    setGeneratingAll(true);
    try {
      const token = await getIdToken();
      const result = await generateContent(buildGenerateRequest('all'), token, settings.geminiApiKey);
      setForm((prev) => ({
        ...prev,
        genActivities: result.genActivities ?? prev.genActivities,
        genIssues: result.genIssues ?? prev.genIssues,
        genSolutions: result.genSolutions ?? prev.genSolutions,
        genKnowledge: result.genKnowledge ?? prev.genKnowledge,
        genOutcomes: result.genOutcomes ?? prev.genOutcomes,
        genReflection: result.genReflection ?? prev.genReflection,
      }));
      setUnsaved(true);
      toast.success('Logbook content generated successfully.');
    } catch (err: unknown) {
      const msg = (err as Error).message || 'AI generation failed.';
      setAiError(msg);
      toast.error(msg);
    } finally {
      setGeneratingAll(false);
    }
  };

  const handleRegenerateSection = async (section: SectionKey) => {
    setAiError('');
    setGeneratingSections((prev) => new Set(prev).add(section));
    try {
      const token = await getIdToken();
      const result = await generateContent(buildGenerateRequest(section), token, settings.geminiApiKey);
      const genKey = `gen${section}` as keyof typeof form;
      const resObj = result as Record<string, string>;
      setField(genKey, resObj[`gen${section}`] ?? '');
      toast.success(`${section} section regenerated.`);
    } catch (err: unknown) {
      const msg = (err as Error).message || 'AI generation failed.';
      setAiError(msg);
      toast.error(msg);
    } finally {
      setGeneratingSections((prev) => {
        const next = new Set(prev);
        next.delete(section);
        return next;
      });
    }
  };

  const handleFillSample = () => {
    setForm((prev) => ({
      ...prev,
      title: prev.title || 'Learning Automated Testing and System Integration',
      category: prev.category || 'Quality Assurance & Automation',
      rawActivities: '- Configured Playwright automated browser test suite\n- Built end-to-end test scenarios for authentication\n- Reviewed test assertions with supervisor',
      rawIssues: '- Test execution failed due to dynamic element locators and timeout latency',
      rawSolutions: '- Replaced brittle XPath locators with data-testid attributes and configured explicit wait conditions',
      rawKnowledge: '- Mastered Page Object Model design pattern and automated UI assertions',
      rawOutcomes: '- All 12 automated test cases passed green with under 15 seconds runtime',
      rawReflection: '- Ready to integrate the test suite into the CI/CD deployment pipeline',
    }));
    setUnsaved(true);
    toast.success('Sample work notes loaded.');
  };

  const handleFillHoliday = () => {
    setForm((prev) => ({
      ...prev,
      title: 'Public Holiday (No Operational Duties)',
      category: 'Public Holiday',
      rawActivities: '- Observed official public holiday\n- Company operations and internship duties closed for the day',
      rawIssues: '',
      rawSolutions: '',
      rawKnowledge: '',
      rawOutcomes: '- Rest and recuperation',
      rawReflection: '- Prepared to resume ongoing internship projects on the next working day',
      genActivities: 'Observed official gazetted public holiday. No operational company activities or assigned university training duties were scheduled on this date.',
      genIssues: '',
      genSolutions: '',
      genKnowledge: '',
      genOutcomes: 'Official public holiday observed in accordance with corporate calendar.',
      genReflection: 'Scheduled and ready to resume ongoing departmental assignments and projects on the next working day.',
    }));
    setErrors({});
    setUnsaved(true);
    toast.success('Public Holiday template loaded! You can now click Complete & Save Entry.');
  };

  const handleFillMC = () => {
    setForm((prev) => ({
      ...prev,
      title: 'Medical Leave (MC)',
      category: 'Medical Leave',
      rawActivities: '- On approved medical leave with certified MC from doctor\n- Informed supervisor and teammates',
      rawIssues: '',
      rawSolutions: '',
      rawKnowledge: '',
      rawOutcomes: '- Rest and medical recovery',
      rawReflection: '- Medical certificate submitted for company and faculty records',
      genActivities: 'On authorized medical leave supported by a certified medical certificate (MC). Department supervisor was duly informed and pending duties were queued.',
      genIssues: '',
      genSolutions: '',
      genKnowledge: '',
      genOutcomes: 'Medical consultation completed and required rest taken for full recovery.',
      genReflection: 'Formal medical leave documentation submitted in compliance with company and university internship regulations.',
    }));
    setErrors({});
    setUnsaved(true);
    toast.success('Medical Leave (MC) template loaded! You can now click Complete & Save Entry.');
  };

  // ── Copy all text ─────────────────────────────────────────────────────────

  const handleCopyAll = async () => {
    const text = SECTIONS
      .filter((s) => form[s.genField as keyof typeof form])
      .map((s) => `${s.label}:\n${form[s.genField as keyof typeof form]}`)
      .join('\n\n');
    const ok = await copyToClipboard(text);
    if (ok) toast.success('All generated text copied.');
    else toast.error('Could not copy to clipboard.');
  };

  // ── Save ──────────────────────────────────────────────────────────────────

  const validate = (status: 'draft' | 'completed'): boolean => {
    const errs: Record<string, string> = {};

    if (!form.date) {
      errs.date = 'You must select a Date before saving.';
    }

    if (status === 'completed' && !form.title.trim()) {
      errs.title = 'You need to fill in this Activity Title to complete your entry (e.g. "Public Holiday" or your task title).';
    }

    setErrors(errs);

    if (Object.keys(errs).length > 0) {
      if (errs.title) {
        toast.error('You need to fill in the Activity Title before completing this log! (e.g. "Public Holiday")', {
          duration: 5000,
        });
        titleInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        titleInputRef.current?.focus();
      } else if (errs.date) {
        toast.error('You need to select a Date for this entry before saving.');
      }
      return false;
    }
    return true;
  };

  const uploadPendingImages = async (): Promise<EntryImage[]> => {
    if (localImagePreviews.length === 0) return [];
    setUploadingImages(true);
    const uploaded: EntryImage[] = [];
    const entryId = entryIdRef.current ?? generateId();
    entryIdRef.current = entryId;

    for (const preview of localImagePreviews) {
      try {
        const result = await uploadImage(user?.uid || 'guest', entryId, preview.file);
        uploaded.push({
          id: result.id,
          storageUrl: result.storageUrl,
          storagePath: result.storagePath,
          fileName: result.fileName,
          includeInExport: preview.includeInExport,
        });
      } catch (err: unknown) {
        toast.error(`Image upload failed: ${(err as Error).message}`);
      }
    }
    setUploadingImages(false);
    return uploaded;
  };

  const handleSave = async (status: 'draft' | 'completed') => {
    if (!validate(status)) return;
    setSaving(true);
    try {
      const newImages = await uploadPendingImages();
      const allImages = [...form.images, ...newImages];

      const payload = { ...form, images: allImages, status };

      if (isEditing && id) {
        await editEntry(id, payload);
        toast.success(status === 'completed' ? 'Entry saved as completed.' : 'Draft saved.');
        navigate(`/entries/${id}`);
      } else {
        const newId = await addEntry(payload);
        entryIdRef.current = newId;
        toast.success(status === 'completed' ? 'Entry saved as completed.' : 'Draft saved.');
        navigate(`/entries/${newId}`);
      }

      setLocalImagePreviews([]);
      setUnsaved(false);
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  if (loadingEntry) {
    return (
      <PageWrapper maxWidth="5xl">
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      </PageWrapper>
    );
  }

  const aiReady = isAiConfigured(settings.geminiApiKey);

  return (
    <PageWrapper
      maxWidth="5xl"
      title={isEditing ? 'Edit Logbook Entry' : 'New Logbook Entry'}
      subtitle={isEditing ? 'Modify your internship activity record' : 'Draft notes or generate formal sentences with Gemini AI'}
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/logbook')}
            icon={<ArrowLeft className="h-4 w-4" />}
          >
            Back
          </Button>
          {!form.rawActivities && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={handleFillSample}
                icon={<Lightbulb className="h-4 w-4 text-amber-500" />}
                className="text-xs font-semibold"
              >
                Fill Sample
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleFillHoliday}
                className="text-xs font-semibold bg-white border-blue-200 text-blue-700 hover:bg-blue-50"
                icon={<Calendar className="h-3.5 w-3.5 text-blue-600" />}
              >
                Public Holiday
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleFillMC}
                className="text-xs font-semibold bg-white border-rose-200 text-rose-700 hover:bg-rose-50"
                icon={<HeartPulse className="h-3.5 w-3.5 text-rose-500" />}
              >
                Sick Leave (MC)
              </Button>
            </>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        {/* Mandatory Fields Guidance Banner */}
        <div className="rounded-2xl border border-blue-200/90 bg-gradient-to-r from-blue-50/90 via-sky-50/50 to-white p-4 text-xs shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-blue-600 text-white shrink-0 mt-0.5 sm:mt-0 shadow-xs">
                <Info className="h-4 w-4" />
              </div>
              <div>
                <p className="font-bold text-slate-900 text-xs sm:text-sm">
                  Logbook Requirements: What needs to be filled?
                </p>
                <p className="text-slate-600 mt-0.5 leading-relaxed">
                  Only <span className="font-bold text-blue-700 underline">Date</span> and <span className="font-bold text-blue-700 underline">Activity Title</span> are required to save an entry as Completed. All other sections (daily notes, issues, category, pictures) are optional.
                </p>
                <p className="text-slate-500 mt-1">
                  💡 Was yesterday an off-day or holiday? Click <strong>Public Holiday</strong> to automatically fill the log.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleFillHoliday}
                className="bg-white border-blue-300 text-blue-700 hover:bg-blue-50 font-bold text-xs py-1.5 px-3 shadow-2xs"
                icon={<Calendar className="h-3.5 w-3.5 text-blue-600" />}
              >
                Public Holiday
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleFillMC}
                className="bg-white border-rose-200 text-rose-700 hover:bg-rose-50 font-bold text-xs py-1.5 px-3 shadow-2xs"
                icon={<HeartPulse className="h-3.5 w-3.5 text-rose-500" />}
              >
                Sick Leave (MC)
              </Button>
            </div>
          </div>
        </div>

        {/* Top Details Card */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <FileText className="h-4 w-4 text-blue-600" />
              General Entry Information
            </h3>
            <Badge variant={form.status === 'completed' ? 'completed' : 'draft'}>
              {form.status === 'completed' ? 'Completed Status' : 'Draft In-Progress'}
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Date picker */}
            <div>
              <Input
                label="Date"
                type="date"
                value={form.date}
                onChange={(e) => setField('date', e.target.value)}
                required
                hint="Preserves historical dates when recording past entries."
              />
            </div>

            {/* Activity Title */}
            <div className="md:col-span-2">
              <Input
                ref={titleInputRef}
                label="Activity Title"
                type="text"
                value={form.title}
                onChange={(e) => {
                  setField('title', e.target.value);
                  if (errors.title) setErrors((prev) => ({ ...prev, title: '' }));
                }}
                placeholder="e.g. Automated Integration Testing, or Public Holiday"
                error={errors.title}
                required={true}
                hint="Required to mark an entry completed. (For holidays or leaves, type e.g. 'Public Holiday')."
                maxLength={200}
              />
            </div>
          </div>

          {/* Activity Category */}
          <Input
            label="Activity Category (Optional)"
            type="text"
            value={form.category}
            onChange={(e) => setField('category', e.target.value)}
            placeholder="e.g. Quality Assurance, Cloud Engineering, Frontend (or leave blank)"
            hint="Completely optional. You can leave this blank or type any category."
            maxLength={100}
          />
        </Card>

        {/* Pictures / Screenshots */}
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
            <div>
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-blue-600" />
                Pictures & Screenshots
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload work evidence, system diagrams, or daily photos (auto-compressed).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => cameraInputRef.current?.click()}
                icon={<Camera className="h-3.5 w-3.5 text-slate-600" />}
              >
                Camera
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                icon={<Upload className="h-3.5 w-3.5" />}
              >
                Add Photos
              </Button>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleImageSelect}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleImageSelect}
          />

          {uploadingImages && (
            <div className="flex items-center gap-2 text-sm text-slate-500 py-2">
              <Spinner size="sm" /> Uploading images…
            </div>
          )}

          <ImageGrid
            images={allImagePreviews}
            onRemove={(imgId) => {
              if (localImagePreviews.some((p) => p.id === imgId)) {
                removeLocalPreview(imgId);
              } else {
                removeUploadedImage(imgId);
              }
            }}
            onToggleExport={(imgId) => {
              if (localImagePreviews.some((p) => p.id === imgId)) {
                toggleExportLocal(imgId);
              } else {
                toggleExportUploaded(imgId);
              }
            }}
          />

          {allImagePreviews.length === 0 && (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="mt-3 text-center py-6 px-4 bg-slate-50/70 rounded-2xl border-2 border-dashed border-slate-200 hover:border-blue-400 hover:bg-blue-50/20 cursor-pointer transition-all"
            >
              <Upload className="h-6 w-6 text-slate-400 mx-auto mb-1.5" />
              <p className="text-xs font-semibold text-slate-600">Click to upload pictures or screenshots</p>
              <p className="text-[11px] text-slate-400 mt-0.5">PNG, JPG, WEBP up to 5MB each</p>
            </div>
          )}
        </Card>

        {/* Daily Activity Sections (Raw + AI) */}
        <Card className="p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-blue-600" />
                Daily Activity Details
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Type rough bullet notes. Click <strong>Generate Logbook Content</strong> to expand them into formal university sentences.
              </p>
            </div>

            <Button
              type="button"
              variant="primary"
              size="sm"
              icon={<Sparkles className="h-4 w-4" />}
              onClick={handleGenerateAll}
              loading={generatingAll}
              disabled={!aiReady}
            >
              {generatingAll ? 'Writing...' : 'Generate with Gemini'}
            </Button>
          </div>

          <div className="space-y-4">
            {SECTIONS.map((sec) => (
              <div
                key={sec.key}
                className="rounded-2xl border border-slate-200/90 p-4 bg-white shadow-2xs hover:border-slate-300 transition-colors"
              >
                <Textarea
                  label={sec.label}
                  value={form[sec.rawField as keyof typeof form] as string}
                  onChange={(e) =>
                    setField(sec.rawField as keyof typeof form, e.target.value as never)
                  }
                  placeholder={sec.placeholder}
                  rows={3}
                />
                <GeneratedSection
                  value={form[sec.genField as keyof typeof form] as string}
                  onChange={(v) =>
                    setField(sec.genField as keyof typeof form, v as never)
                  }
                  onRegenerate={() => handleRegenerateSection(sec.key)}
                  loading={generatingSections.has(sec.key)}
                />
              </div>
            ))}
          </div>
        </Card>

        {/* AI Error Alert */}
        {aiError && (
          <AlertBox type="error">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0 text-rose-600" />
              <div>
                <p className="font-bold">AI Generation Notice</p>
                <p className="mt-0.5 text-xs text-rose-800">{aiError}</p>
                <p className="mt-1 text-xs text-rose-600/90">
                  You can edit your text directly and save your entry without AI.
                </p>
              </div>
            </div>
          </AlertBox>
        )}

        {!aiReady && (
          <AlertBox type="info">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <p className="font-bold text-xs text-blue-950 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                  Gemini AI Key Not Connected
                </p>
                <p className="mt-0.5 text-xs text-blue-800 leading-relaxed">
                  To enable one-click formal sentence writing, enter your free Gemini API key in Settings.
                </p>
              </div>
              <Link
                to="/settings"
                className="inline-flex items-center gap-1 whitespace-nowrap px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700 shadow-sm transition"
              >
                Connect Key in Settings →
              </Link>
            </div>
          </AlertBox>
        )}

        {/* Primary Action Buttons */}
        <div className="space-y-3 pt-2">
          {/* Generate All Button */}
          <Button
            type="button"
            className="w-full text-base font-bold py-3 bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
            size="lg"
            icon={<Sparkles className="h-5 w-5" />}
            onClick={handleGenerateAll}
            loading={generatingAll}
            disabled={!aiReady}
          >
            {generatingAll ? 'Gemini AI is writing... (usually 4–8s)' : 'Generate Logbook Content with AI'}
          </Button>

          {/* Copy all generated text */}
          {SECTIONS.some((s) => form[s.genField as keyof typeof form]) && (
            <Button
              type="button"
              variant="outline"
              className="w-full font-semibold"
              icon={<Copy className="h-4 w-4" />}
              onClick={handleCopyAll}
            >
              Copy All Generated Text to Clipboard
            </Button>
          )}

          {/* Missing Mandatory Field Error Banner */}
          {errors.title && (
            <div className="rounded-2xl border-2 border-rose-300 bg-rose-50/95 p-4 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="p-2 rounded-xl bg-rose-600 text-white shrink-0 mt-0.5 sm:mt-0">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-bold text-rose-950 text-sm flex items-center gap-1.5">
                      <span>Mandatory Field Not Filled: Activity Title</span>
                    </p>
                    <p className="text-xs text-rose-800 mt-0.5">
                      You need to enter an <strong>Activity Title</strong> above before clicking <strong>Complete & Save Entry</strong>.
                    </p>
                    <p className="text-[11px] text-rose-700 mt-1">
                      If yesterday was a public holiday or day off, click <strong>Auto-Fill as Holiday</strong> on the right.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      titleInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      titleInputRef.current?.focus();
                    }}
                    className="text-xs font-bold bg-white text-rose-700 border-rose-300 hover:bg-rose-100"
                  >
                    Go to Title Input ↑
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleFillHoliday}
                    className="text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 shadow-sm"
                    icon={<Calendar className="h-3.5 w-3.5" />}
                  >
                    Auto-Fill as Holiday
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Save Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div>
              <Button
                type="button"
                variant="outline"
                className="w-full font-semibold py-2.5 bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                onClick={() => handleSave('draft')}
                loading={saving}
                icon={<Clock className="h-4 w-4 text-slate-500" />}
              >
                Save as Draft
              </Button>
              <p className="text-[11px] text-slate-500 text-center mt-1.5">
                Saves progress anytime. No title or completed fields required.
              </p>
            </div>
            <div>
              <Button
                type="button"
                variant="primary"
                className="w-full font-bold py-2.5 bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
                onClick={() => handleSave('completed')}
                loading={saving}
                icon={<CheckCircle2 className="h-4 w-4" />}
              >
                Complete & Save Entry
              </Button>
              <p className="text-[11px] text-slate-500 text-center mt-1.5">
                Finalizes entry and counts toward attendance (requires Activity Title).
              </p>
            </div>
          </div>

          {unsaved && (
            <p className="text-xs text-amber-700 font-medium text-center flex items-center justify-center gap-1.5 pt-1">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
              <span>You have unsaved changes in this entry.</span>
            </p>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}

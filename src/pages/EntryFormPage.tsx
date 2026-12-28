import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate, useParams, Link, useSearchParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  Wand2,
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
  FileText,
  AlertCircle,
  RotateCcw,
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
  Skeleton,
  PageWrapper,
  Badge,
} from '../components/ui';
import { uploadImage, deleteImage, validateImageFile } from '../services/storageService';
import { generateContent, isAiConfigured } from '../services/aiService';
import { analyzeOnePageFit } from '../services/wordExportService';
import type { LogbookEntry, EntryImage, SectionKey } from '../types';
import { SECTIONS } from '../types';
import { todayISO, generateId, copyToClipboard } from '../utils/helpers';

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

function hasDraftContent(f: Omit<LogbookEntry, 'id' | 'createdAt' | 'updatedAt'>): boolean {
  return Boolean(
    f.title?.trim() ||
    f.category?.trim() ||
    f.rawActivities?.trim() ||
    f.rawIssues?.trim() ||
    f.rawSolutions?.trim() ||
    f.rawKnowledge?.trim() ||
    f.rawOutcomes?.trim() ||
    f.rawReflection?.trim() ||
    f.genActivities?.trim() ||
    f.genIssues?.trim() ||
    f.genSolutions?.trim() ||
    f.genKnowledge?.trim() ||
    f.genOutcomes?.trim() ||
    f.genReflection?.trim(),
  );
}

interface DraftCachePayload {
  form: Omit<LogbookEntry, 'id' | 'createdAt' | 'updatedAt'>;
  savedAt: number;
  cloudId?: string | null;
}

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
          className="relative group rounded-xl overflow-hidden border border-[#e5e0d5] aspect-video bg-[#f6f4ef]"
        >
          <img
            src={img.storageUrl}
            alt={img.fileName}
            className="w-full h-full object-cover transition-transform group-hover:scale-105 duration-200"
          />

          <button
            type="button"
            onClick={() => onRemove(img.id)}
            className="absolute top-1.5 right-1.5 bg-rose-700 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-90 hover:opacity-100 shadow-sm transition-all cursor-pointer"
            title="Remove image"
          >
            <X className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onToggleExport(img.id)}
            title={img.includeInExport ? 'Included in Word & PDF export' : 'Excluded from Word & PDF export'}
            className={`absolute bottom-1.5 left-1.5 rounded-md px-2 py-0.5 flex items-center gap-1 text-[10px] font-semibold border backdrop-blur-md transition-all shadow-sm cursor-pointer
              ${img.includeInExport
                ? 'bg-[#152232]/90 text-white border-[#152232]'
                : 'bg-white/95 text-stone-600 border-[#dedad0]'}`}
          >
            <Eye className="h-3 w-3" />
            <span>{img.includeInExport ? 'In Export' : 'Omitted'}</span>
          </button>
        </div>
      ))}
    </div>
  );
}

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
    <div className="mt-3.5 pt-3 border-t border-[#efece5] bg-[#f8f9fb] border-l-[3px] border-l-[#1e3a5f] rounded-r-lg px-3.5 pb-3">
      <div className="flex items-center justify-between mb-2 gap-2">
        <span className="text-[11px] font-mono font-semibold text-[#1e3a5f] uppercase tracking-wider flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
          <span>Formal Record (Word & PDF Output)</span>
        </span>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            className="text-xs px-2 py-1 rounded-md bg-white border border-[#dedad0] text-stone-700 hover:bg-[#faf8f4] flex items-center gap-1 font-medium transition-colors cursor-pointer"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-700" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <button
            type="button"
            onClick={onRegenerate}
            disabled={loading}
            className="text-xs px-2.5 py-1 rounded-md bg-[#eef2f7] hover:bg-[#dfe8f2] text-[#1e3a5f] border border-[#d5e0ec] flex items-center gap-1 font-medium transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading ? <Spinner size="sm" /> : <RefreshCw className="h-3 w-3" />}
            <span>Re-polish</span>
          </button>
        </div>
      </div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-[#d5e0ec] bg-white px-3 py-2.5 text-sm text-[#102a43] leading-relaxed
          focus:border-[#1e3a5f] focus:ring-2 focus:ring-[#1e3a5f]/15 outline-none transition-all min-h-[90px]"
        rows={Math.max(3, value.split('\n').length + 1)}
      />
    </div>
  );
}

export function EntryFormPage() {
  const { id } = useParams<{ id?: string }>();
  const [searchParams] = useSearchParams();
  const dateFromQuery = searchParams.get('date');
  const isEditing = Boolean(id);
  const { user, getIdToken } = useAuth();
  const { getEntry, addEntry, editEntry, settings } = useLogbook();
  const navigate = useNavigate();

  const draftKey = `myinternlog_draft_${isEditing && id ? id : 'new'}_${user?.uid || 'guest'}`;

  const [form, setForm] = useState<Omit<LogbookEntry, 'id' | 'createdAt' | 'updatedAt'>>(() => {
    const base = emptyEntry(user?.uid ?? '');
    if (dateFromQuery) {
      base.date = dateFromQuery;
    }
    if (!isEditing) {
      try {
        const raw = localStorage.getItem(`myinternlog_draft_new_${user?.uid || 'guest'}`);
        if (raw) {
          const parsed: DraftCachePayload = JSON.parse(raw);
          if (parsed?.form && hasDraftContent(parsed.form)) {
            return {
              ...base,
              ...parsed.form,
              date: dateFromQuery || parsed.form.date || base.date,
            };
          }
        }
      } catch {
        /* ignore parse error */
      }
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

  const [draftRestored, setDraftRestored] = useState<{ time: string } | null>(null);
  const [lastAutosaved, setLastAutosaved] = useState<Date | null>(null);
  const [elaborationLength, setElaborationLength] = useState<'detailed' | 'concise'>('detailed');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const entryIdRef = useRef<string | null>(id || null);

  const formRef = useRef(form);
  formRef.current = form;
  const unsavedRef = useRef(unsaved);
  unsavedRef.current = unsaved;

  // Restore draft banner metadata on mount for new entry
  useEffect(() => {
    if (!isEditing) {
      try {
        const raw = localStorage.getItem(`myinternlog_draft_new_${user?.uid || 'guest'}`);
        if (raw) {
          const parsed: DraftCachePayload = JSON.parse(raw);
          if (parsed?.form && hasDraftContent(parsed.form)) {
            if (parsed.cloudId) entryIdRef.current = parsed.cloudId;
            if (parsed.savedAt) {
              const d = new Date(parsed.savedAt);
              setDraftRestored({
                time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              });
              setLastAutosaved(d);
            }
            setUnsaved(true);
          }
        }
      } catch {
        /* ignore */
      }
    }
  }, [isEditing, user?.uid]);

  // Load existing entry for editing (preferring newer local uncommitted draft)
  useEffect(() => {
    if (!isEditing || !id) return;
    (async () => {
      const entry = await getEntry(id);
      if (entry) {
        const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = entry;
        const editDraftKey = `myinternlog_draft_${id}_${user?.uid || 'guest'}`;
        try {
          const raw = localStorage.getItem(editDraftKey);
          if (raw) {
            const parsed: DraftCachePayload = JSON.parse(raw);
            if (
              parsed?.form &&
              hasDraftContent(parsed.form) &&
              parsed.savedAt &&
              new Date(parsed.savedAt).getTime() > new Date(entry.updatedAt).getTime()
            ) {
              setForm(parsed.form);
              const d = new Date(parsed.savedAt);
              setDraftRestored({
                time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              });
              setLastAutosaved(d);
              setUnsaved(true);
              setLoadingEntry(false);
              return;
            }
          }
        } catch {
          /* ignore */
        }
        setForm(rest);
      }
      setLoadingEntry(false);
    })();
  }, [id, isEditing, getEntry, user?.uid]);

  const saveLocalDraft = useCallback(
    (currentForm: typeof form) => {
      if (!hasDraftContent(currentForm)) {
        try {
          localStorage.removeItem(draftKey);
        } catch {
          /* ignore */
        }
        return;
      }
      try {
        const payload: DraftCachePayload = {
          form: currentForm,
          savedAt: Date.now(),
          cloudId: entryIdRef.current,
        };
        localStorage.setItem(draftKey, JSON.stringify(payload));
        setLastAutosaved(new Date());
      } catch {
        /* ignore storage quota errors */
      }
    },
    [draftKey],
  );

  // Debounced autosave as user types
  useEffect(() => {
    if (!unsaved) return;
    const timer = setTimeout(() => {
      saveLocalDraft(form);
    }, 400);
    return () => clearTimeout(timer);
  }, [form, unsaved, saveLocalDraft]);

  // Synchronous flush on tab switch, page hide, close, or SPA route unmount
  useEffect(() => {
    const flushDraft = () => {
      if (unsavedRef.current) {
        saveLocalDraft(formRef.current);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && unsavedRef.current) {
        flushDraft();
      }
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (unsavedRef.current) {
        flushDraft();
        e.preventDefault();
        e.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', flushDraft);

    return () => {
      flushDraft();
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', flushDraft);
    };
  }, [saveLocalDraft]);

  // Background cloud draft sync every 20s
  useEffect(() => {
    if (!unsaved || !user) return;

    const syncCloudDraft = async () => {
      const current = formRef.current;
      if (!current.date) return;
      if (!current.title.trim() && !current.rawActivities.trim()) return;

      try {
        const payload = { ...current, status: 'draft' as const };
        if (isEditing && id) {
          await editEntry(id, payload);
        } else if (entryIdRef.current) {
          await editEntry(entryIdRef.current, payload);
        } else {
          const newId = await addEntry(payload);
          entryIdRef.current = newId;
          saveLocalDraft(current);
        }
      } catch {
        // Non-blocking: localStorage draft already preserves input
      }
    };

    const interval = setInterval(syncCloudDraft, 20000);
    return () => clearInterval(interval);
  }, [unsaved, user, isEditing, id, editEntry, addEntry, saveLocalDraft]);

  const handleDiscardDraft = () => {
    if (window.confirm('Are you sure you want to discard this unsaved draft and clear the form?')) {
      try {
        localStorage.removeItem(draftKey);
      } catch {
        /* ignore */
      }
      setForm(emptyEntry(user?.uid ?? ''));
      setUnsaved(false);
      setDraftRestored(null);
      setLastAutosaved(null);
      entryIdRef.current = isEditing ? id || null : null;
      toast.success('Draft discarded.');
    }
  };

  const setField = <K extends keyof typeof form>(key: K, value: typeof form[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setUnsaved(true);
  };

  // Image handling
  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const validationErrors: string[] = [];
    const valid: File[] = [];

    for (const file of files) {
      const err = validateImageFile(file);
      if (err) validationErrors.push(err);
      else valid.push(file);
    }

    if (validationErrors.length > 0) {
      toast.error(validationErrors[0]);
    }

    if (valid.length > 0) {
      const previews = valid.map((file) => ({
        id: generateId(),
        previewUrl: URL.createObjectURL(file),
        file,
        includeInExport: true,
      }));
      setLocalImagePreviews((prev) => [...prev, ...previews]);
      setUnsaved(true);
    }
    e.target.value = '';
  };

  const removeLocalPreview = (previewId: string) => {
    setLocalImagePreviews((prev) => {
      const item = prev.find((p) => p.id === previewId);
      if (item) URL.revokeObjectURL(item.previewUrl);
      return prev.filter((p) => p.id !== previewId);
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

  const toggleExportLocal = (previewId: string) => {
    setLocalImagePreviews((prev) =>
      prev.map((p) => (p.id === previewId ? { ...p, includeInExport: !p.includeInExport } : p)),
    );
  };

  const toggleExportUploaded = (imgId: string) => {
    setField(
      'images',
      form.images.map((i) => (i.id === imgId ? { ...i, includeInExport: !i.includeInExport } : i)),
    );
  };

  const allImagePreviews: EntryImage[] = useMemo(
    () => [
      ...form.images,
      ...localImagePreviews.map((p) => ({
        id: p.id,
        storageUrl: p.previewUrl,
        storagePath: '',
        fileName: p.file.name,
        includeInExport: p.includeInExport,
      })),
    ],
    [form.images, localImagePreviews],
  );

  // Live 1-page occupancy calculation for Word & PDF fit
  const liveFit = useMemo(() => {
    const pseudoEntry: LogbookEntry = {
      ...form,
      id: id || 'draft',
      images: allImagePreviews,
      createdAt: '',
      updatedAt: '',
    };
    return analyzeOnePageFit(pseudoEntry, settings);
  }, [form, allImagePreviews, settings, id]);

  // AI generation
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
    elaborationLength,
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

  const handleCopyAll = async () => {
    const text = SECTIONS
      .filter((s) => form[s.genField as keyof typeof form])
      .map((s) => `${s.label}:\n${form[s.genField as keyof typeof form]}`)
      .join('\n\n');
    const ok = await copyToClipboard(text);
    if (ok) toast.success('All generated text copied.');
    else toast.error('Could not copy to clipboard.');
  };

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
        toast.error('Please fill in the Activity Title before completing this log.', { duration: 5000 });
        titleInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        titleInputRef.current?.focus();
      } else if (errs.date) {
        toast.error('Please select a Date before saving.');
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
        try { localStorage.removeItem(draftKey); } catch { /* ignore */ }
        setUnsaved(false);
        toast.success(status === 'completed' ? 'Entry saved as completed.' : 'Draft saved.');
        navigate(`/entries/${id}`);
      } else if (entryIdRef.current) {
        await editEntry(entryIdRef.current, payload);
        try { localStorage.removeItem(draftKey); } catch { /* ignore */ }
        setUnsaved(false);
        toast.success(status === 'completed' ? 'Entry saved as completed.' : 'Draft saved.');
        navigate(`/entries/${entryIdRef.current}`);
      } else {
        const newId = await addEntry(payload);
        entryIdRef.current = newId;
        try { localStorage.removeItem(draftKey); } catch { /* ignore */ }
        setUnsaved(false);
        toast.success(status === 'completed' ? 'Entry saved as completed.' : 'Draft saved.');
        navigate(`/entries/${newId}`);
      }

      setLocalImagePreviews([]);
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  if (loadingEntry) {
    return (
      <PageWrapper maxWidth="5xl" title="Loading Logbook Entry…">
        <div className="space-y-6">
          <Card className="p-6 space-y-4">
            <Skeleton className="h-5 w-40 rounded-md" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          </Card>
          <Card className="p-6 space-y-3">
            <Skeleton className="h-5 w-48 rounded-md" />
            <Skeleton className="h-24 w-full rounded-lg" />
          </Card>
        </div>
      </PageWrapper>
    );
  }

  const aiReady = isAiConfigured(settings.geminiApiKey);
  const liveOccupancyPct = Math.round(liveFit.estimatedPages * 100);

  return (
    <PageWrapper
      maxWidth="5xl"
      title={isEditing ? 'Edit Logbook Entry' : 'New Daily Entry'}
      subtitle={isEditing ? 'Modify your industrial training record' : 'Record tasks, challenges, and learning outcomes — auto-saved as you write'}
      action={
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/')}
          icon={<ArrowLeft className="h-4 w-4" />}
        >
          Back to Overview
        </Button>
      }
    >
      <div className="space-y-5">
        {/* Restored Draft Banner */}
        {draftRestored && (
          <div className="rounded-xl border border-[#cbd8e8] bg-[#eef2f7] px-4 py-3 text-xs text-[#152232] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#1e3a5f] shrink-0" />
              <span>
                <strong>Unsaved Draft Restored:</strong> Your previous inputs from {draftRestored.time} were preserved.
              </span>
            </div>
            <button
              type="button"
              onClick={handleDiscardDraft}
              className="font-semibold text-rose-700 hover:text-rose-900 underline shrink-0 cursor-pointer text-xs"
            >
              Discard Draft
            </button>
          </div>
        )}

        {/* Top Entry Metadata Card */}
        <Card className="p-5 sm:p-6 space-y-4 border-t-[3px] border-t-[#1e3a5f]">
          <div className="flex flex-wrap items-center justify-between pb-3 border-b border-[#efece5] gap-2">
            <h3 className="text-xs font-mono font-bold text-[#152232] uppercase tracking-wider flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#1e3a5f]" />
              General Entry Information
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              {lastAutosaved && (
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200/80 text-[11px] text-emerald-900 font-medium font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                  <span>
                    Saved {lastAutosaved.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              )}
              <span
                className={`px-2 py-1 rounded-md border text-[11px] font-mono font-medium ${
                  liveFit.fitsOnOnePage
                    ? 'bg-[#faf9f6] border-[#e5e0d5] text-stone-600'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
                title="Live estimate of 1-page A4 Word & PDF fit"
              >
                A4 Fit: {liveOccupancyPct}%
              </span>
              <Badge variant={form.status === 'completed' ? 'completed' : 'draft'}>
                {form.status === 'completed' ? 'Completed' : 'Draft'}
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Input
                label="Date"
                type="date"
                value={form.date}
                onChange={(e) => setField('date', e.target.value)}
                required
              />
            </div>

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
                placeholder="e.g. Automated Integration Testing with Playwright"
                error={errors.title}
                required
                maxLength={200}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Input
              label="Activity Category"
              type="text"
              value={form.category}
              onChange={(e) => setField('category', e.target.value)}
              placeholder="e.g. Technical Development, Quality Assurance, Public Holiday"
              maxLength={100}
            />
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[11px] text-stone-400 font-medium">Quick tags:</span>
              {['Technical Development', 'Project Work', 'Meeting', 'Public Holiday', 'Medical Leave'].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    if (tag === 'Public Holiday') {
                      handleFillHoliday();
                    } else {
                      setField('category', tag);
                      if (tag === 'Medical Leave' && !form.title) {
                        setField('title', 'Medical Leave (MC)');
                      }
                    }
                  }}
                  className="text-[11px] font-medium px-2.5 py-0.5 rounded-md bg-[#f3f0e9] hover:bg-[#e7e2d8] text-stone-700 border border-[#e7e4dc] transition-colors cursor-pointer"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* Evidence Photos Card */}
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
            <div>
              <h3 className="text-xs font-mono font-bold text-[#152232] uppercase tracking-wider flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-[#1e3a5f]" />
                Pictures & Screenshots
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Attach work evidence, diagrams, or daily screenshots (included in Word & PDF exports).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label
                htmlFor="entry-camera-input"
                className="inline-flex items-center justify-center gap-2 h-8 px-3 rounded-lg text-xs font-medium border border-[#dedad0] bg-white text-stone-700 hover:bg-[#faf8f4] hover:text-[#152232] hover:border-[#cbc5b8] active:scale-[0.985] transition-all cursor-pointer select-none btn-tactile-white"
              >
                <Camera className="h-3.5 w-3.5 text-[#1e3a5f]" />
                <span>Camera</span>
              </label>
              <label
                htmlFor="entry-gallery-input"
                className="inline-flex items-center justify-center gap-2 h-8 px-3 rounded-lg text-xs font-medium bg-[#efece5] text-stone-800 hover:bg-[#e5e0d5] border border-[#e2ddd3] active:scale-[0.985] transition-all cursor-pointer select-none"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Add Photos</span>
              </label>
            </div>
          </div>

          <input
            id="entry-gallery-input"
            ref={fileInputRef}
            type="file"
            accept="image/*,.heic,.heif"
            multiple
            className="sr-only"
            onChange={handleImageSelect}
          />
          <input
            id="entry-camera-input"
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={handleImageSelect}
          />

          {uploadingImages && (
            <div className="flex items-center gap-2 text-sm text-stone-500 py-2">
              <Spinner size="sm" /> Uploading images…
            </div>
          )}

          <ImageGrid
            images={allImagePreviews}
            onRemove={(imgId) => {
              if (localImagePreviews.some((p) => p.id === imgId)) removeLocalPreview(imgId);
              else removeUploadedImage(imgId);
            }}
            onToggleExport={(imgId) => {
              if (localImagePreviews.some((p) => p.id === imgId)) toggleExportLocal(imgId);
              else toggleExportUploaded(imgId);
            }}
          />

          {allImagePreviews.length === 0 && (
            <label
              htmlFor="entry-gallery-input"
              className="mt-3 block text-center py-6 px-4 bg-[#faf9f6] rounded-xl border border-dashed border-[#d6d0c4] hover:border-[#1e3a5f] hover:bg-[#f2f5f9]/40 cursor-pointer transition-all"
            >
              <Upload className="h-5 w-5 text-stone-400 mx-auto mb-1.5" />
              <p className="text-xs font-semibold text-stone-700">Tap to choose pictures or screenshots from your device</p>
              <p className="text-[11px] text-stone-400 mt-0.5">PNG, JPG, WEBP, HEIC up to 20MB each — or use Camera above</p>
            </label>
          )}
        </Card>

        {/* Daily Activity Sections */}
        <Card className="p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-[#efece5] mb-5">
            <div>
              <h3 className="text-xs font-mono font-bold text-[#152232] uppercase tracking-wider flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#1e3a5f]" />
                Daily Activity Details
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Enter rough bullet points, then formalize them into full academic paragraphs.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center bg-[#efece5] p-0.5 rounded-lg border border-[#e3ded4] text-xs">
                <button
                  type="button"
                  onClick={() => setElaborationLength('detailed')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer ${
                    elaborationLength === 'detailed'
                      ? 'bg-white text-[#152232] shadow-2xs font-semibold'
                      : 'text-stone-500 hover:text-[#152232]'
                  }`}
                >
                  Detailed & Long
                </button>
                <button
                  type="button"
                  onClick={() => setElaborationLength('concise')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer ${
                    elaborationLength === 'concise'
                      ? 'bg-white text-[#152232] shadow-2xs font-semibold'
                      : 'text-stone-500 hover:text-[#152232]'
                  }`}
                >
                  Concise
                </button>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={<Wand2 className="h-3.5 w-3.5 text-[#1e3a5f]" />}
                onClick={handleGenerateAll}
                loading={generatingAll}
                disabled={!aiReady}
              >
                {generatingAll ? 'Generating…' : 'Formalize with AI'}
              </Button>
            </div>
          </div>

          <div className="space-y-4">
            {SECTIONS.map((sec) => (
              <div
                key={sec.key}
                className="rounded-xl border border-[#e7e4dc] p-4 bg-[#fcfbf9] hover:border-[#d5cfc3] transition-colors"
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
              <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0 text-rose-700" />
              <div>
                <p className="font-bold">AI Generation Notice</p>
                <p className="mt-0.5 text-xs text-rose-900">{aiError}</p>
                <p className="mt-1 text-xs text-rose-700">
                  You can still edit your text directly and save your entry manually.
                </p>
              </div>
            </div>
          </AlertBox>
        )}

        {!aiReady && (
          <AlertBox type="info">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <p className="font-bold text-xs text-[#152232] flex items-center gap-1.5">
                  <Wand2 className="h-3.5 w-3.5 text-[#1e3a5f]" />
                  Gemini Writing Key Not Connected
                </p>
                <p className="mt-0.5 text-xs text-stone-600 leading-relaxed">
                  To enable one-click formal sentence writing, enter your free Gemini API key in Settings.
                </p>
              </div>
              <Link
                to="/settings"
                className="inline-flex items-center gap-1 whitespace-nowrap px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#152232] text-white hover:bg-[#1e3a5f] transition"
              >
                Connect Key in Settings →
              </Link>
            </div>
          </AlertBox>
        )}

        {/* Primary Action Footer */}
        <div className="space-y-3 pt-1">
          <Button
            type="button"
            className="w-full"
            size="lg"
            icon={<Wand2 className="h-4 w-4" />}
            onClick={handleGenerateAll}
            loading={generatingAll}
            disabled={!aiReady}
          >
            {generatingAll ? 'Polishing formal entry…' : 'Polish All Sections with AI Assistant'}
          </Button>

          {SECTIONS.some((s) => form[s.genField as keyof typeof form]) && (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              icon={<Copy className="h-4 w-4" />}
              onClick={handleCopyAll}
            >
              Copy All Formal Text to Clipboard
            </Button>
          )}

          {errors.title && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                <span>Please fill in the <strong>Activity Title</strong> above before completing this log.</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  titleInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  titleInputRef.current?.focus();
                }}
                className="font-bold text-rose-700 hover:text-rose-900 underline shrink-0 cursor-pointer"
              >
                Go to field ↑
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                size="lg"
                onClick={() => handleSave('draft')}
                loading={saving}
                icon={<Clock className="h-4 w-4 text-stone-500" />}
              >
                Save as Draft
              </Button>
              <p className="text-[11px] text-stone-500 text-center mt-1.5">
                Saves your progress to continue later.
              </p>
            </div>
            <div>
              <Button
                type="button"
                variant="primary"
                className="w-full"
                size="lg"
                onClick={() => handleSave('completed')}
                loading={saving}
                icon={<CheckCircle2 className="h-4 w-4" />}
              >
                Complete & Save Entry
              </Button>
              <p className="text-[11px] text-stone-500 text-center mt-1.5">
                Marks entry complete and updates attendance.
              </p>
            </div>
          </div>

          {unsaved && (
            <div className="flex flex-wrap items-center justify-between text-xs pt-2 px-1 gap-2 border-t border-[#e7e4dc]">
              <span className="flex items-center gap-1.5 text-emerald-800 font-medium">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                <span>Inputs auto-saved locally — safe if you switch tabs or visit Settings.</span>
              </span>
              <button
                type="button"
                onClick={handleDiscardDraft}
                className="text-rose-700 hover:text-rose-900 text-[11px] font-semibold underline cursor-pointer flex items-center gap-1"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Discard Draft</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}

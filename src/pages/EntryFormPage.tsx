import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  Save, Sparkles, Upload, X, Eye, RefreshCw, Copy, Check,
  AlertTriangle, ImageIcon
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLogbook } from '../contexts/LogbookContext';
import {
  Button, Input, Textarea, Card, AlertBox, SectionHeading, Spinner, PageWrapper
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
    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mt-3">
      {images.map((img) => (
        <div key={img.id} className="relative group rounded-lg overflow-hidden border border-navy-200 aspect-square bg-navy-50">
          <img
            src={img.storageUrl}
            alt={img.fileName}
            className="w-full h-full object-cover"
          />
          {/* Remove button */}
          <button
            type="button"
            onClick={() => onRemove(img.id)}
            className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center opacity-90 hover:opacity-100 transition-opacity text-xs"
            title="Remove image"
          >
            <X className="h-3 w-3" />
          </button>
          {/* Export toggle */}
          <button
            type="button"
            onClick={() => onToggleExport(img.id)}
            title={img.includeInExport ? 'Included in Word export (click to exclude)' : 'Excluded from Word export (click to include)'}
            className={`absolute bottom-1 left-1 rounded px-1.5 py-0.5 flex items-center gap-1 text-[10px] font-medium border transition-colors shadow-sm
              ${img.includeInExport
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white/90 text-navy-500 border-navy-300'}`}
          >
            <Eye className="h-2.5 w-2.5" />
            {img.includeInExport ? 'In Word' : 'Skip'}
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
    <div className="mt-2.5 pt-2 border-t border-navy-100">
      <div className="flex items-center justify-between mb-1 gap-2">
        <span className="text-xs font-semibold text-blue-700 uppercase tracking-wide">
          Generated Sentence(s)
        </span>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={handleCopy}
            className="text-xs px-2 py-0.5 rounded-md bg-navy-50 text-navy-600 hover:bg-navy-100 flex items-center gap-1 transition-colors"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={onRegenerate}
            disabled={loading}
            className="text-xs px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 flex items-center gap-1 transition-colors disabled:opacity-50"
          >
            {loading ? <Spinner size="sm" /> : <RefreshCw className="h-3 w-3" />}
            Regenerate Section
          </button>
        </div>
      </div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-blue-200 bg-blue-50/50 px-3 py-2 text-sm text-navy-900
          focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-colors min-h-[75px]"
        rows={Math.max(2, value.split('\n').length + 1)}
      />
    </div>
  );
}

// ─── Main Entry Form ──────────────────────────────────────────────────────────

export function EntryFormPage() {
  const { id } = useParams<{ id?: string }>();
  const isEditing = Boolean(id);
  const { user, getIdToken } = useAuth();
  const { getEntry, addEntry, editEntry, settings } = useLogbook();
  const navigate = useNavigate();

  const [form, setForm] = useState<Omit<LogbookEntry, 'id' | 'createdAt' | 'updatedAt'>>(
    emptyEntry(user?.uid ?? '')
  );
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
      const result = await generateContent(buildGenerateRequest('all'), token);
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
      const result = await generateContent(buildGenerateRequest(section), token);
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
    if (status === 'completed' && !form.title.trim()) {
      errs.title = 'Activity title is required when saving as completed.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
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
      // Upload pending images first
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

  // ─────────────────────────────────────────────────────────────────────────

  if (loadingEntry) {
    return (
      <PageWrapper>
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      title={isEditing ? 'Edit Entry' : 'New Entry'}
      subtitle={isEditing ? 'Update your logbook entry' : 'Record your daily internship activities'}
    >
      <div className="space-y-5">

        {/* Date picker */}
        <Input
          label="Date"
          type="date"
          value={form.date}
          onChange={(e) => setField('date', e.target.value)}
          required
          hint="Preserves historical dates when recording past entries."
        />

        {/* Activity Title */}
        <Input
          label="Activity Title"
          type="text"
          value={form.title}
          onChange={(e) => setField('title', e.target.value)}
          placeholder="e.g. Learning Automated Testing with Playwright"
          error={errors.title}
          required={form.status === 'completed'}
          hint="Required when completing an entry. Drafts can be saved without title."
          maxLength={200}
        />

        {/* Activity Category (Optional, blank by default, normal text input) */}
        <Input
          label="Activity Category"
          type="text"
          value={form.category}
          onChange={(e) => setField('category', e.target.value)}
          placeholder="Leave blank or type your own custom category"
          hint="Completely optional. You can leave this blank or type any category."
          maxLength={100}
        />

        {/* Pictures / Screenshots */}
        <Card className="p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-navy-700 flex items-center gap-2">
              <ImageIcon className="h-4 w-4" />
              Pictures or Screenshots (optional)
            </h3>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-xs px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 flex items-center gap-1.5 font-medium transition-colors"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Images
            </button>
          </div>
          <p className="text-xs text-navy-500 mb-2">
            Supports JPG, PNG, and WebP. Images are automatically compressed. Use the "In Word" button to select which photos appear in the Word export.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={handleImageSelect}
          />
          {uploadingImages && (
            <div className="flex items-center gap-2 text-sm text-navy-500 py-2">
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
            <p className="text-xs text-navy-400 text-center py-4 bg-navy-50/50 rounded-lg border border-dashed border-navy-200">
              No pictures attached. Upload photos from your phone gallery or laptop if desired.
            </p>
          )}
        </Card>

        {/* Raw notes & AI sections */}
        <Card className="p-4">
          <SectionHeading>Daily Activity Details</SectionHeading>
          <p className="text-xs text-navy-500 mb-4">
            Type short bullet points or rough notes. Click <strong>Generate Logbook Content</strong> below to expand them into formal sentences.
          </p>
          <div className="space-y-4">
            {SECTIONS.map((sec) => (
              <div key={sec.key} className="rounded-lg border border-navy-100 p-3 bg-white">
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
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">AI Generation Notice</p>
                <p className="mt-0.5 text-xs">{aiError}</p>
                <p className="mt-1 text-xs opacity-80">
                  You can edit your text directly and save your entry without AI.
                </p>
              </div>
            </div>
          </AlertBox>
        )}

        {!isAiConfigured() && (
          <AlertBox type="info">
            <p className="font-medium text-xs">AI Backend Configuration</p>
            <p className="mt-0.5 text-xs">
              To enable Gemini writing assistance, set <code>VITE_AI_FUNCTION_URL</code> to your backend Cloud Function. In the meantime, you can enter, edit, and save logbook entries manually.
            </p>
          </AlertBox>
        )}

        {/* Action buttons */}
        <div className="space-y-3 pt-2">
          {/* Generate All Button */}
          <Button
            type="button"
            className="w-full"
            size="lg"
            icon={<Sparkles className="h-5 w-5" />}
            onClick={handleGenerateAll}
            loading={generatingAll}
            disabled={!isAiConfigured()}
          >
            Generate Logbook Content
          </Button>

          {/* Copy all generated text */}
          {SECTIONS.some((s) => form[s.genField as keyof typeof form]) && (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              icon={<Copy className="h-4 w-4" />}
              onClick={handleCopyAll}
            >
              Copy All Generated Text
            </Button>
          )}

          {/* Save Buttons */}
          <div className="flex gap-3">
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              onClick={() => handleSave('draft')}
              loading={saving}
              icon={<Save className="h-4 w-4" />}
            >
              Save Draft
            </Button>
            <Button
              type="button"
              className="flex-1"
              onClick={() => handleSave('completed')}
              loading={saving}
              icon={<Save className="h-4 w-4" />}
            >
              Save Entry
            </Button>
          </div>

          {unsaved && (
            <p className="text-xs text-amber-600 text-center flex items-center justify-center gap-1">
              <AlertTriangle className="h-3 w-3" />
              You have unsaved changes.
            </p>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}

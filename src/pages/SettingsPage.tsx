import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { FileSpreadsheet, FileCode, CheckCircle2, Sparkles } from 'lucide-react';
import { useLogbook } from '../contexts/LogbookContext';
import { useAuth } from '../contexts/AuthContext';
import { Input, Button, Card, AlertBox, PageWrapper, SectionHeading } from '../components/ui';
import { exportEntriesToCSV, exportEntriesToJSON } from '../utils/helpers';
import { getStoredGeminiApiKey, setStoredGeminiApiKey } from '../services/aiService';
import type { UserSettings } from '../types';

export function SettingsPage() {
  const { settings, updateSettings, entries } = useLogbook();
  const { isLocalMode } = useAuth();
  const [form, setForm] = useState<UserSettings>(settings);
  const [geminiApiKey, setGeminiApiKey] = useState(getStoredGeminiApiKey());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleChange = (key: keyof UserSettings) => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.internshipStart || !form.internshipEnd) {
      toast.error('Please enter both internship start and end dates.');
      return;
    }
    if (form.internshipStart >= form.internshipEnd) {
      toast.error('Internship end date must be after the start date.');
      return;
    }
    setSaving(true);
    try {
      await updateSettings(form);
      setStoredGeminiApiKey(geminiApiKey);
      toast.success('Settings and API configuration saved.');
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleBackupCSV = () => {
    if (entries.length === 0) {
      toast.error('No entries to backup.');
      return;
    }
    exportEntriesToCSV(entries);
    toast.success('CSV backup downloaded.');
  };

  const handleBackupJSON = () => {
    if (entries.length === 0) {
      toast.error('No entries to backup.');
      return;
    }
    exportEntriesToJSON(entries);
    toast.success('JSON backup downloaded.');
  };

  return (
    <PageWrapper
      title="Settings"
      subtitle="Manage your internship profile, AI access, and data backups"
    >
      <form onSubmit={handleSave} className="space-y-5">
        {/* Storage status banner */}
        {isLocalMode ? (
          <AlertBox type="warning">
            <p className="font-semibold text-xs">Storage Mode: Local Browser Storage</p>
            <p className="mt-0.5 text-xs">
              Your entries are stored safely in this browser's persistent storage. If you connect Firebase later, you can sync entries across devices using Firebase Authentication and Cloud Firestore without paying for Firebase Cloud Storage.
            </p>
          </AlertBox>
        ) : (
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
            <span>Connected to Firebase Cloud Firestore and Authentication. Multi-device sync active.</span>
          </div>
        )}

        {/* Gemini AI Key Section (Zero-Cost / No Blaze Plan Required) */}
        <Card className="p-4 border-blue-200 bg-blue-50/20">
          <SectionHeading>
            <span className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-blue-600" />
              Gemini AI Writing Key (Free)
            </span>
          </SectionHeading>
          <div className="space-y-2">
            <Input
              label="Gemini API Key"
              type="password"
              value={geminiApiKey}
              onChange={(e) => setGeminiApiKey(e.target.value)}
              placeholder="AIzaSy..."
              hint="Get a 100% free API key from Google AI Studio (aistudio.google.com). No credit card required."
            />
            <p className="text-xs text-navy-500">
              Entering your key here allows the AI writing assistant to work directly without deploying any server functions or paying for Firebase Blaze. Your key is stored locally in your browser.
            </p>
          </div>
        </Card>

        {/* Organisation details */}
        <Card className="p-4">
          <SectionHeading>Organisation & Department</SectionHeading>
          <div className="space-y-4">
            <Input
              label="Organisation / Company"
              value={form.organisation}
              onChange={handleChange('organisation')}
              required
              placeholder="e.g. Perodua HQ Rawang"
              hint="Default: Perodua HQ Rawang"
            />
            <Input
              label="Department"
              value={form.department}
              onChange={handleChange('department')}
              required
              placeholder="e.g. Innovation and Digital Excellence (I-Dex)"
              hint="Default: Innovation and Digital Excellence (I-Dex)"
            />
          </div>
        </Card>

        {/* University */}
        <Card className="p-4">
          <SectionHeading>University Details</SectionHeading>
          <Input
            label="University / Institution"
            value={form.university}
            onChange={handleChange('university')}
            required
            placeholder="e.g. Universiti Utara Malaysia (UUM)"
            hint="Default: Universiti Utara Malaysia (UUM)"
          />
        </Card>

        {/* Internship period */}
        <Card className="p-4">
          <SectionHeading>Internship Duration</SectionHeading>
          <div className="space-y-4">
            <Input
              label="Start Date"
              type="date"
              value={form.internshipStart}
              onChange={handleChange('internshipStart')}
              required
              hint="Week 1 begins on 21 September 2026 by default."
            />
            <Input
              label="End Date"
              type="date"
              value={form.internshipEnd}
              onChange={handleChange('internshipEnd')}
              required
              hint="Default: 22 March 2027"
            />
          </div>
        </Card>

        {/* Supervisor (optional) */}
        <Card className="p-4">
          <SectionHeading>Supervisor Information (Optional)</SectionHeading>
          <div className="space-y-4">
            <Input
              label="Supervisor Name"
              value={form.supervisorName ?? ''}
              onChange={handleChange('supervisorName')}
              placeholder="Leave blank if not applicable"
            />
            <Input
              label="Supervisor Title / Role"
              value={form.supervisorTitle ?? ''}
              onChange={handleChange('supervisorTitle')}
              placeholder="e.g. Senior Software Engineer / Lead Mentor"
            />
          </div>
        </Card>

        <Button type="submit" loading={saving} className="w-full" size="lg">
          {saving ? 'Saving Settings…' : 'Save Settings'}
        </Button>
      </form>

      {/* Data Backup & Export Section (Requirement 13) */}
      <div className="mt-8 pt-6 border-t border-navy-100">
        <h2 className="text-base font-semibold text-navy-800 mb-2">Backup & Data Preservation</h2>
        <p className="text-xs text-navy-500 mb-4">
          Export your complete logbook archive at any time to preserve records independently of free-tier limits or online connectivity.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Button
            type="button"
            variant="outline"
            className="w-full justify-start text-xs py-2.5"
            icon={<FileSpreadsheet className="h-4 w-4 text-emerald-600" />}
            onClick={handleBackupCSV}
          >
            Export All Entries as CSV ({entries.length})
          </Button>
          <Button
            type="button"
            variant="outline"
            className="w-full justify-start text-xs py-2.5"
            icon={<FileCode className="h-4 w-4 text-blue-600" />}
            onClick={handleBackupJSON}
          >
            Export Structured JSON ({entries.length})
          </Button>
        </div>
      </div>

      {/* Zero Cost Notice */}
      <div className="mt-6">
        <AlertBox type="info">
          <p className="font-semibold text-xs mb-1">Zero-Cost Guarantee</p>
          <ul className="text-xs space-y-1 list-disc list-inside text-navy-700">
            <li>You do NOT need a paid Firebase Blaze plan or credit card.</li>
            <li>Photos are automatically compressed and saved safely within the free Cloud Firestore quota.</li>
            <li>Gemini AI can be connected with your free Google AI Studio key with zero charges.</li>
          </ul>
        </AlertBox>
      </div>
    </PageWrapper>
  );
}

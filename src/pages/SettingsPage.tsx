import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import {
  FileSpreadsheet,
  FileCode,
  CheckCircle2,
  ShieldCheck,
  Key,
  ExternalLink,
} from 'lucide-react';
import { useLogbook } from '../contexts/LogbookContext';
import { useAuth } from '../contexts/AuthContext';
import { Input, PasswordInput, Button, Card, AlertBox, PageWrapper } from '../components/ui';
import { exportEntriesToCSV, exportEntriesToJSON } from '../utils/helpers';
import { getStoredGeminiApiKey, setStoredGeminiApiKey, testGeminiApiKey } from '../services/aiService';
import type { UserSettings } from '../types';

function SettingsRow({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 py-6 first:pt-0 border-b border-[#e5e1d8] last:border-b-0">
      <div className="lg:col-span-4 space-y-1">
        <h3 className="text-sm font-bold text-[#152232] tracking-tight">{title}</h3>
        <p className="text-xs text-stone-500 leading-relaxed">{description}</p>
      </div>
      <div className="lg:col-span-8">
        <Card className="p-5 sm:p-6">{children}</Card>
      </div>
    </div>
  );
}

export function SettingsPage() {
  const { settings, updateSettings, entries } = useLogbook();
  const { isLocalMode } = useAuth();
  const [form, setForm] = useState<UserSettings>(settings);
  const [geminiApiKey, setGeminiApiKey] = useState(
    settings.geminiApiKey || getStoredGeminiApiKey(),
  );
  const [saving, setSaving] = useState(false);
  const [testingKey, setTestingKey] = useState(false);
  const [testResult, setTestResult] = useState<{ valid: boolean; message: string; models?: string[] } | null>(null);

  useEffect(() => {
    setForm(settings);
    if (settings.geminiApiKey) {
      setGeminiApiKey(settings.geminiApiKey);
    }
  }, [settings]);

  const handleChange = (key: keyof UserSettings) => (
    e: React.ChangeEvent<HTMLInputElement>,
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
      const updatedSettings = {
        ...form,
        geminiApiKey: geminiApiKey.trim(),
      };
      await updateSettings(updatedSettings);
      setStoredGeminiApiKey(geminiApiKey.trim());
      toast.success('Settings and API configuration saved across your devices.');
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleTestKey = async () => {
    if (!geminiApiKey.trim()) {
      toast.error('Please enter a Gemini API Key to test.');
      return;
    }
    setTestingKey(true);
    setTestResult(null);
    try {
      const res = await testGeminiApiKey(geminiApiKey.trim());
      setTestResult(res);
      if (res.valid) {
        toast.success('Gemini API Key is valid and connected!');
      } else {
        toast.error(`Key error: ${res.message}`);
      }
    } finally {
      setTestingKey(false);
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
      maxWidth="5xl"
      title="Settings & Profile"
      subtitle="Manage your placement metadata printed on Word & PDF exports, AI key, and local backups"
    >
      {/* Storage Sync Status */}
      <div className="mb-6">
        {isLocalMode ? (
          <AlertBox type="warning">
            <p className="font-bold text-xs text-amber-950">Storage Mode: Local Browser Storage</p>
            <p className="mt-0.5 text-xs text-amber-900 leading-relaxed">
              Your entries are stored locally in this browser. Connect Firebase to sync records across devices.
            </p>
          </AlertBox>
        ) : (
          <div className="bg-emerald-50/75 border border-emerald-200/80 rounded-xl px-4 py-3 text-xs text-emerald-950 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4.5 w-4.5 text-emerald-700 shrink-0" />
              <div>
                <p className="font-semibold text-[#152232]">Cloud Sync Active</p>
                <p className="text-stone-600 mt-0.5">
                  Connected to Firebase Cloud Firestore. Entries sync across phone and laptop.
                </p>
              </div>
            </div>
            <span className="hidden sm:inline-block text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-700 text-white">
              ONLINE
            </span>
          </div>
        )}
      </div>

      <form onSubmit={handleSave}>
        <SettingsRow
          title="Gemini API Writing Key"
          description="Used directly from your browser to expand bullet points into formal academic paragraphs. Free from Google AI Studio."
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-700">Personal Key</span>
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1e3a5f] hover:underline"
              >
                <span>Get free key at AI Studio</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <PasswordInput
              value={geminiApiKey}
              onChange={(e) => {
                setGeminiApiKey(e.target.value);
                setTestResult(null);
              }}
              placeholder="Paste your Gemini key here (starts with AIzaSy...)"
              hint="Stored privately in your user profile. Never shared with third-party servers."
              className="font-mono text-xs"
            />

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleTestKey}
                loading={testingKey}
                icon={<Key className="h-3.5 w-3.5 text-[#1e3a5f]" />}
              >
                Test Key Connection
              </Button>

              {testResult && (
                <span
                  className={`text-xs px-3 py-1 rounded-lg flex items-center gap-1.5 font-semibold border ${
                    testResult.valid
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border-rose-200'
                  }`}
                >
                  {testResult.valid && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                  )}
                  {testResult.message}
                </span>
              )}
            </div>
          </div>
        </SettingsRow>

        <SettingsRow
          title="Host Organisation & University"
          description="Printed in the masthead and cover page of every Word (.docx) and PDF (.pdf) report."
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Organisation / Host Company"
                value={form.organisation}
                onChange={handleChange('organisation')}
                required
                placeholder="e.g. Perodua HQ Rawang"
              />
              <Input
                label="Department / Unit"
                value={form.department}
                onChange={handleChange('department')}
                required
                placeholder="e.g. Innovation and Digital Excellence (I-Dex)"
              />
            </div>

            <Input
              label="University / Institution Name"
              value={form.university}
              onChange={handleChange('university')}
              required
              placeholder="e.g. Universiti Utara Malaysia (UUM)"
            />
          </div>
        </SettingsRow>

        <SettingsRow
          title="Internship Schedule"
          description="Defines Week 1 calculation, dashboard progress bar, and missing workday alerts."
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Start Date"
              type="date"
              value={form.internshipStart}
              onChange={handleChange('internshipStart')}
              required
              hint="Week 1 begins on this date."
            />
            <Input
              label="End Date"
              type="date"
              value={form.internshipEnd}
              onChange={handleChange('internshipEnd')}
              required
              hint="Used to calculate elapsed percentage and countdown."
            />
          </div>
        </SettingsRow>

        <SettingsRow
          title="Industry Supervisor"
          description="Optional supervisor details included in compiled dossier cover pages and daily log headers."
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Supervisor Name"
              value={form.supervisorName ?? ''}
              onChange={handleChange('supervisorName')}
              placeholder="e.g. Ts. Ahmad Razali"
            />
            <Input
              label="Supervisor Title / Role"
              value={form.supervisorTitle ?? ''}
              onChange={handleChange('supervisorTitle')}
              placeholder="e.g. Senior Software Engineer"
            />
          </div>
        </SettingsRow>

        <div className="pt-4 pb-8 flex justify-end border-b border-[#e5e1d8]">
          <Button type="submit" loading={saving} size="lg" className="w-full sm:w-auto min-w-[200px]">
            {saving ? 'Saving Configuration…' : 'Save All Settings'}
          </Button>
        </div>
      </form>

      {/* Data Backup Row */}
      <div className="pt-6">
        <SettingsRow
          title="Data Backup & Privacy"
          description="Download your complete raw archive locally at any time as CSV or structured JSON."
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Button
                type="button"
                variant="outline"
                className="w-full justify-start"
                icon={<FileSpreadsheet className="h-4 w-4 text-emerald-700" />}
                onClick={handleBackupCSV}
              >
                Export CSV ({entries.length} records)
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full justify-start"
                icon={<FileCode className="h-4 w-4 text-[#1e3a5f]" />}
                onClick={handleBackupJSON}
              >
                Export JSON ({entries.length} records)
              </Button>
            </div>
            <p className="text-xs text-stone-500 leading-relaxed pt-1 border-t border-[#efece5]">
              Your logbook entries and photos remain scoped strictly to your private account. AI prompts are sent directly to Google Gemini using your own API key.
            </p>
          </div>
        </SettingsRow>
      </div>
    </PageWrapper>
  );
}

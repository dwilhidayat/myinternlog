import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import {
  FileSpreadsheet,
  FileCode,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Building2,
  GraduationCap,
  Calendar,
  User,
  Key,
  Eye,
  EyeOff,
  Database,
  ExternalLink,
} from 'lucide-react';
import { useLogbook } from '../contexts/LogbookContext';
import { useAuth } from '../contexts/AuthContext';
import { Input, Button, Card, AlertBox, PageWrapper, SectionHeading } from '../components/ui';
import { exportEntriesToCSV, exportEntriesToJSON } from '../utils/helpers';
import { getStoredGeminiApiKey, setStoredGeminiApiKey, testGeminiApiKey } from '../services/aiService';
import type { UserSettings } from '../types';

export function SettingsPage() {
  const { settings, updateSettings, entries } = useLogbook();
  const { isLocalMode } = useAuth();
  const [form, setForm] = useState<UserSettings>(settings);
  const [geminiApiKey, setGeminiApiKey] = useState(
    settings.geminiApiKey || getStoredGeminiApiKey(),
  );
  const [showKey, setShowKey] = useState(false);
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
      const updatedSettings = {
        ...form,
        geminiApiKey: geminiApiKey.trim(),
      };
      await updateSettings(updatedSettings);
      setStoredGeminiApiKey(geminiApiKey.trim());
      toast.success('Settings and API configuration saved across all your devices.');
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
      title="Internship & AI Settings"
      subtitle="Configure your placement profile, Gemini AI writing assistant, and data backups"
    >
      <form onSubmit={handleSave} className="space-y-6">
        {/* Storage status banner */}
        {isLocalMode ? (
          <AlertBox type="warning">
            <p className="font-bold text-xs text-amber-900">Storage Mode: Local Browser Storage</p>
            <p className="mt-0.5 text-xs text-amber-800 leading-relaxed">
              Your entries are stored safely in this browser's persistent storage. If you connect Firebase later, you can sync entries across devices seamlessly.
            </p>
          </AlertBox>
        ) : (
          <div className="bg-emerald-50/80 border border-emerald-200/80 rounded-2xl p-4 text-xs text-emerald-900 flex items-center justify-between shadow-2xs">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-xl bg-emerald-100 text-emerald-700">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <p className="font-bold text-slate-900">Cloud Sync Active</p>
                <p className="text-slate-600 mt-0.5">Connected to Firebase Cloud Firestore. Entries sync across phone & laptop.</p>
              </div>
            </div>
            <span className="hidden sm:inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
              Spark Tier (Free)
            </span>
          </div>
        )}

        {/* Gemini AI Key Section */}
        <Card className="p-6 border-blue-200/80 bg-white shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-blue-100/80 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Gemini AI Writing Key
                </h3>
                <p className="text-xs text-blue-700 font-medium">100% Free · Client-Side Execution</p>
              </div>
            </div>

            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline"
            >
              <span>Get Free Key</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Gemini API Key
              </label>
              <div className="relative flex items-center">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={geminiApiKey}
                  onChange={(e) => {
                    setGeminiApiKey(e.target.value);
                    setTestResult(null);
                  }}
                  placeholder="Paste your Gemini key here (starts with AQ. or AIzaSy...)"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 pr-10 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 shadow-2xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  className="absolute right-3 text-slate-500 hover:text-slate-700 p-1"
                  title={showKey ? 'Hide key' : 'Show key'}
                >
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5">
                Saved securely to your private cloud profile so it syncs across both laptop and phone.
              </p>
            </div>

            {/* Test Connection Button & Result */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleTestKey}
                loading={testingKey}
                icon={<Key className="h-3.5 w-3.5 text-slate-500" />}
                className="font-semibold"
              >
                Test Key Connection
              </Button>

              {testResult && (
                <span
                  className={`text-xs px-3 py-1 rounded-xl flex items-center gap-1.5 font-semibold ${
                    testResult.valid
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {testResult.valid && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 flex-shrink-0" />
                  )}
                  {testResult.message}
                </span>
              )}
            </div>
          </div>
        </Card>

        {/* Organisation details */}
        <Card className="p-6">
          <SectionHeading>
            <span className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-blue-600" />
              Organisation & Department
            </span>
          </SectionHeading>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Organisation / Host Company"
              value={form.organisation}
              onChange={handleChange('organisation')}
              required
              placeholder="e.g. Perodua HQ Rawang"
              hint="Default: Perodua HQ Rawang"
            />
            <Input
              label="Department / Unit"
              value={form.department}
              onChange={handleChange('department')}
              required
              placeholder="e.g. Innovation and Digital Excellence (I-Dex)"
              hint="Default: Innovation and Digital Excellence (I-Dex)"
            />
          </div>
        </Card>

        {/* University */}
        <Card className="p-6">
          <SectionHeading>
            <span className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-blue-600" />
              University Details
            </span>
          </SectionHeading>
          <Input
            label="University / Institution Name"
            value={form.university}
            onChange={handleChange('university')}
            required
            placeholder="e.g. Universiti Utara Malaysia (UUM)"
            hint="Printed at the top of every generated Word document."
          />
        </Card>

        {/* Internship period */}
        <Card className="p-6">
          <SectionHeading>
            <span className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-blue-600" />
              Internship Schedule & Duration
            </span>
          </SectionHeading>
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
              hint="Used to calculate total duration and countdown."
            />
          </div>
        </Card>

        {/* Supervisor (optional) */}
        <Card className="p-6">
          <SectionHeading>
            <span className="flex items-center gap-2">
              <User className="h-4 w-4 text-blue-600" />
              Supervisor Information (Optional)
            </span>
          </SectionHeading>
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
              placeholder="e.g. Senior Software Engineer / Lead Mentor"
            />
          </div>
        </Card>

        {/* Save CTA */}
        <Button
          type="submit"
          loading={saving}
          className="w-full py-3 text-base font-bold bg-blue-600 hover:bg-blue-700 shadow-sm shadow-blue-500/25"
          size="lg"
        >
          {saving ? 'Saving Configuration…' : 'Save All Settings'}
        </Button>
      </form>

      {/* Data Backup & Export Section */}
      <div className="mt-10 pt-6 border-t border-slate-200/80">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-1">
          <Database className="h-4.5 w-4.5 text-blue-600" />
          Backup & Data Preservation
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Export your complete logbook archive at any time to preserve records independently of free-tier limits or online connectivity.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Button
            type="button"
            variant="outline"
            className="w-full justify-start text-xs font-semibold py-3"
            icon={<FileSpreadsheet className="h-4 w-4 text-emerald-600" />}
            onClick={handleBackupCSV}
          >
            Export All Entries as CSV ({entries.length} records)
          </Button>
          <Button
            type="button"
            variant="outline"
            className="w-full justify-start text-xs font-semibold py-3"
            icon={<FileCode className="h-4 w-4 text-blue-600" />}
            onClick={handleBackupJSON}
          >
            Export Full Structured JSON Backup ({entries.length} records)
          </Button>
        </div>
      </div>

      {/* Zero Cost Notice */}
      <div className="mt-6">
        <AlertBox type="info">
          <p className="font-bold text-xs mb-1">Zero-Cost Guarantee & Architecture</p>
          <ul className="text-xs space-y-1 list-disc list-inside text-blue-900/90 leading-relaxed">
            <li>Zero paid subscriptions: Runs completely on the free Firebase Spark plan.</li>
            <li>Photos are automatically compressed to ensure smooth multi-device performance within free quotas.</li>
            <li>Gemini AI connects directly via your free Google AI Studio key with zero usage fees.</li>
          </ul>
        </AlertBox>
      </div>
    </PageWrapper>
  );
}

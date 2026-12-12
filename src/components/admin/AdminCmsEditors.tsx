import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  FileText,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  EducationItem,
  MarketplaceProduct,
  SectionVisibility,
  SiteConfig,
  SkillItem,
} from '../../types.ts';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (val: boolean) => void;
  label: string;
  description?: string;
}

export function ToggleSwitch({ checked, onChange, label, description }: ToggleSwitchProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 border-b border-[#EFE9E0] last:border-b-0">
      <div>
        <div className="text-sm font-medium text-[#1F1916]">{label}</div>
        {description && <div className="text-xs text-[#6E625B] mt-0.5">{description}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
          checked ? 'bg-[#5C1D24]' : 'bg-[#D5C9BC]'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-[#FAF8F5] shadow-xs transition-transform mt-0.5 ${
            checked ? 'translate-x-5.5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}

interface HeroAboutEditorProps {
  draft: SiteConfig;
  setDraft: React.Dispatch<React.SetStateAction<SiteConfig>>;
  onSave: (override?: SiteConfig) => Promise<void>;
  saving: boolean;
  uploadAdminFile: (file: File) => Promise<string>;
  notify: (msg: string) => void;
}

export function HeroAboutEditor({
  draft,
  setDraft,
  onSave,
  saving,
  uploadAdminFile,
  notify,
}: HeroAboutEditorProps) {
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  const handleUpload = async (field: 'heroImageUrl' | 'aboutImageUrl' | 'cvPdfUrl', file: File) => {
    setUploadingField(field);
    try {
      const url = await uploadAdminFile(file);
      const next = { ...draft, [field]: url };
      setDraft(next);
      await onSave(next);
      notify('File uploaded and published live to the Homepage!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingField(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EFE9E0]">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[#1F1916]">
              Hero Section &amp; Resume
            </h2>
            <p className="text-xs text-[#6E625B]">
              Controls the top hero headline, subtitle, portrait photo, and downloadable CV PDF.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => onSave()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#5C1D24] hover:bg-[#451319] text-[#FAF8F5] text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save &amp; Publish to Homepage</span>
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">Display Name</label>
            <input
              type="text"
              value={draft.heroName}
              onChange={(e) => setDraft({ ...draft, heroName: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">
              Tagline / Role Subtitle
            </label>
            <input
              type="text"
              value={draft.heroSubtitle}
              onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">Hero Bio Paragraph</label>
          <textarea
            rows={3}
            value={draft.heroBio}
            onChange={(e) => setDraft({ ...draft, heroBio: e.target.value })}
            className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
          />
        </div>

        <div className="grid md:grid-cols-3 gap-4 pt-2">
          {/* Hero Portrait Uploader */}
          <div className="p-4 rounded-xl bg-white border border-[#E5DDD2] space-y-3">
            <div className="text-xs font-semibold text-[#1F1916]">Hero Portrait Photo</div>
            <div className="aspect-[4/4] rounded-lg bg-[#EFE9E0] overflow-hidden border border-[#E5DDD2]">
              <img
                src={draft.heroImageUrl}
                alt="Hero preview"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <label className="inline-flex w-full items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#F5F1EB] hover:bg-[#EFE9E0] border border-[#D8CEC0] text-xs font-semibold text-[#1F1916] cursor-pointer">
              {uploadingField === 'heroImageUrl' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5 text-[#5C1D24]" />
              )}
              <span>Replace Hero Photo</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleUpload('heroImageUrl', file);
                }}
              />
            </label>
          </div>

          {/* About Photo Uploader */}
          <div className="p-4 rounded-xl bg-white border border-[#E5DDD2] space-y-3">
            <div className="text-xs font-semibold text-[#1F1916]">About Me Portrait Photo</div>
            <div className="aspect-[4/4] rounded-lg bg-[#EFE9E0] overflow-hidden border border-[#E5DDD2]">
              <img
                src={draft.aboutImageUrl}
                alt="About preview"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <label className="inline-flex w-full items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#F5F1EB] hover:bg-[#EFE9E0] border border-[#D8CEC0] text-xs font-semibold text-[#1F1916] cursor-pointer">
              {uploadingField === 'aboutImageUrl' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5 text-[#5C1D24]" />
              )}
              <span>Replace About Photo</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleUpload('aboutImageUrl', file);
                }}
              />
            </label>
          </div>

          {/* CV PDF Uploader */}
          <div className="p-4 rounded-xl bg-white border border-[#E5DDD2] flex flex-col justify-between space-y-3">
            <div>
              <div className="text-xs font-semibold text-[#1F1916] mb-2">CV / Resume PDF</div>
              <div className="p-4 rounded-lg bg-[#FAF8F5] border border-[#EFE9E0] text-center">
                <FileText className="w-8 h-8 text-[#5C1D24] mx-auto mb-2" />
                <p className="text-xs font-medium text-[#1F1916] truncate">
                  {draft.cvPdfUrl.startsWith('/uploads/') ? 'Custom PDF Uploaded' : 'Auto-Generated Studio CV'}
                </p>
                <a
                  href="/api/cv/download"
                  download="Mandeep_Chaudhary_CV.pdf"
                  className="mt-2 inline-block text-xs font-semibold text-[#5C1D24] hover:underline"
                >
                  Test Download PDF
                </a>
              </div>
            </div>
            <label className="inline-flex w-full items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#F5F1EB] hover:bg-[#EFE9E0] border border-[#D8CEC0] text-xs font-semibold text-[#1F1916] cursor-pointer">
              {uploadingField === 'cvPdfUrl' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5 text-[#5C1D24]" />
              )}
              <span>Upload New CV PDF</span>
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleUpload('cvPdfUrl', file);
                }}
              />
            </label>
          </div>
        </div>
      </div>

      {/* About & Stats */}
      <div className="bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl p-6 space-y-4">
        <h2 className="font-editorial text-xl font-semibold text-[#1F1916]">
          About Story, Stats &amp; Footer Contact
        </h2>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">About Kicker Tag</label>
            <input
              type="text"
              value={draft.aboutTag}
              onChange={(e) => setDraft({ ...draft, aboutTag: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">About Heading</label>
            <input
              type="text"
              value={draft.aboutHeading}
              onChange={(e) => setDraft({ ...draft, aboutHeading: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">About Story Text</label>
          <textarea
            rows={4}
            value={draft.aboutBio}
            onChange={(e) => setDraft({ ...draft, aboutBio: e.target.value })}
            className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
          />
        </div>

        <div className="grid sm:grid-cols-3 gap-4 pt-2">
          <div className="p-3.5 rounded-lg bg-white border border-[#E5DDD2] space-y-2">
            <label className="block text-[11px] font-semibold text-[#6E625B]">Stat 1 Value &amp; Label</label>
            <input
              type="text"
              value={draft.statProjectsValue}
              onChange={(e) => setDraft({ ...draft, statProjectsValue: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded border border-[#DED5C8] text-sm font-semibold tabular-nums"
            />
            <input
              type="text"
              value={draft.statProjectsLabel}
              onChange={(e) => setDraft({ ...draft, statProjectsLabel: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded border border-[#DED5C8] text-xs"
            />
          </div>
          <div className="p-3.5 rounded-lg bg-white border border-[#E5DDD2] space-y-2">
            <label className="block text-[11px] font-semibold text-[#6E625B]">Stat 2 Value &amp; Label</label>
            <input
              type="text"
              value={draft.statYearsValue}
              onChange={(e) => setDraft({ ...draft, statYearsValue: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded border border-[#DED5C8] text-sm font-semibold tabular-nums"
            />
            <input
              type="text"
              value={draft.statYearsLabel}
              onChange={(e) => setDraft({ ...draft, statYearsLabel: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded border border-[#DED5C8] text-xs"
            />
          </div>
          <div className="p-3.5 rounded-lg bg-white border border-[#E5DDD2] space-y-2">
            <label className="block text-[11px] font-semibold text-[#6E625B]">Stat 3 Value &amp; Label</label>
            <input
              type="text"
              value={draft.statSatisfactionValue}
              onChange={(e) => setDraft({ ...draft, statSatisfactionValue: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded border border-[#DED5C8] text-sm font-semibold tabular-nums"
            />
            <input
              type="text"
              value={draft.statSatisfactionLabel}
              onChange={(e) => setDraft({ ...draft, statSatisfactionLabel: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded border border-[#DED5C8] text-xs"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4 pt-3 border-t border-[#EFE9E0]">
          <div>
            <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">Public Contact Email</label>
            <input
              type="email"
              value={draft.contactEmail}
              onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">Mobile / WhatsApp Number</label>
            <input
              type="text"
              value={draft.contactWhatsapp}
              onChange={(e) => setDraft({ ...draft, contactWhatsapp: e.target.value })}
              placeholder="+91 98765 43210"
              className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">Location / Address</label>
            <input
              type="text"
              value={draft.locationText}
              onChange={(e) => setDraft({ ...draft, locationText: e.target.value })}
              placeholder="City, State, Country"
              className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
            />
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">GitHub URL</label>
            <input
              type="url"
              value={draft.socialGithub}
              onChange={(e) => setDraft({ ...draft, socialGithub: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">LinkedIn URL</label>
            <input
              type="url"
              value={draft.socialLinkedin}
              onChange={(e) => setDraft({ ...draft, socialLinkedin: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">Instagram URL</label>
            <input
              type="url"
              value={draft.socialInstagram}
              onChange={(e) => setDraft({ ...draft, socialInstagram: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">YouTube URL</label>
            <input
              type="url"
              value={draft.socialYoutube}
              onChange={(e) => setDraft({ ...draft, socialYoutube: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-[#EFE9E0] flex justify-end">
          <button
            type="button"
            disabled={saving}
            onClick={() => onSave()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#5C1D24] hover:bg-[#451319] text-[#FAF8F5] text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save &amp; Publish to Homepage</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface TogglesServicesEditorProps {
  draft: SiteConfig;
  setDraft: React.Dispatch<React.SetStateAction<SiteConfig>>;
  onSave: (override?: SiteConfig) => Promise<void>;
  saving: boolean;
}

export function TogglesServicesEditor({
  draft,
  setDraft,
  onSave,
  saving,
}: TogglesServicesEditorProps) {
  const [newServiceLabel, setNewServiceLabel] = useState('');

  const sectionList: Array<{ key: keyof SectionVisibility; label: string; desc: string }> = [
    { key: 'about', label: 'About Me Section', desc: 'Portrait, story text, and 3 highlight stats' },
    { key: 'education', label: 'Education & My Journey', desc: 'Horizontal timeline with milestone cards' },
    { key: 'process', label: 'My Work Process', desc: '5-step workflow cards (Discuss to Deliver)' },
    { key: 'skills', label: 'My Skills & Tech Stack', desc: 'Proficiency bars and 80+ more tools card' },
    { key: 'marketplace', label: 'Digital Asset Marketplace', desc: 'Ready-to-sell websites & mobile apps' },
    { key: 'feedback', label: 'Live Client Feedback', desc: 'Verified client reviews and submission form' },
    { key: 'contact', label: 'Hire Me & Advance Payment', desc: 'Project form, UPI QR code, and screenshot upload' },
  ];

  const toggleSection = (key: keyof SectionVisibility, val: boolean) => {
    const next: SiteConfig = {
      ...draft,
      sectionVisibility: { ...draft.sectionVisibility, [key]: val },
    };
    setDraft(next);
    void onSave(next);
  };

  const toggleService = (id: string, val: boolean) => {
    const next: SiteConfig = {
      ...draft,
      serviceOptions: draft.serviceOptions.map((s) => (s.id === id ? { ...s, enabled: val } : s)),
    };
    setDraft(next);
    void onSave(next);
  };

  const addService = () => {
    const trimmed = newServiceLabel.trim();
    if (!trimmed) return;
    const next: SiteConfig = {
      ...draft,
      serviceOptions: [
        ...draft.serviceOptions,
        { id: `srv-${Date.now()}`, label: trimmed, enabled: true },
      ],
    };
    setDraft(next);
    setNewServiceLabel('');
    void onSave(next);
  };

  const removeService = (id: string) => {
    const next: SiteConfig = {
      ...draft,
      serviceOptions: draft.serviceOptions.filter((s) => s.id !== id),
    };
    setDraft(next);
    void onSave(next);
  };

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <div className="bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl p-6">
        <div className="pb-3 mb-2 border-b border-[#EFE9E0]">
          <h2 className="font-editorial text-xl font-semibold text-[#1F1916]">
            Homepage Sections (ON / OFF)
          </h2>
          <p className="text-xs text-[#6E625B] mt-0.5">
            Instantly show or hide entire sections on the live homepage. Changes sync immediately.
          </p>
        </div>
        <div>
          {sectionList.map((sec) => (
            <ToggleSwitch
              key={sec.key}
              label={sec.label}
              description={sec.desc}
              checked={draft.sectionVisibility[sec.key]}
              onChange={(val) => toggleSection(sec.key, val)}
            />
          ))}
        </div>
      </div>

      <div className="bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl p-6 flex flex-col justify-between">
        <div>
          <div className="pb-3 mb-2 border-b border-[#EFE9E0]">
            <h2 className="font-editorial text-xl font-semibold text-[#1F1916]">
              Hire Dropdown Services (ON / OFF)
            </h2>
            <p className="text-xs text-[#6E625B] mt-0.5">
              Enable or disable individual service choices inside &ldquo;What do you want to build?&rdquo;.
            </p>
          </div>

          <div className="divide-y divide-[#EFE9E0]">
            {draft.serviceOptions.map((srv) => (
              <div key={srv.id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={srv.enabled}
                    onClick={() => toggleService(srv.id, !srv.enabled)}
                    className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
                      srv.enabled ? 'bg-[#5C1D24]' : 'bg-[#D5C9BC]'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-[#FAF8F5] shadow-xs transition-transform mt-0.5 ${
                        srv.enabled ? 'translate-x-5.5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                  <span
                    className={`text-sm font-medium truncate ${
                      srv.enabled ? 'text-[#1F1916]' : 'text-[#9D9188] line-through'
                    }`}
                  >
                    {srv.label}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => removeService(srv.id)}
                  aria-label={`Remove ${srv.label}`}
                  className="p-1.5 text-[#8A7D74] hover:text-[#991B1B] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-[#EFE9E0] flex gap-2">
          <input
            type="text"
            value={newServiceLabel}
            onChange={(e) => setNewServiceLabel(e.target.value)}
            placeholder="Add new service (e.g., SaaS MVP)"
            className="flex-1 px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
          />
          <button
            type="button"
            disabled={saving || !newServiceLabel.trim()}
            onClick={addService}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#5C1D24] hover:bg-[#451319] disabled:opacity-50 text-[#FAF8F5] text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface SkillsEducationEditorProps {
  draft: SiteConfig;
  setDraft: React.Dispatch<React.SetStateAction<SiteConfig>>;
  onSave: () => Promise<void>;
  saving: boolean;
}

export function SkillsEducationEditor({
  draft,
  setDraft,
  onSave,
  saving,
}: SkillsEducationEditorProps) {
  const moveItem = <T,>(arr: T[], idx: number, dir: -1 | 1): T[] => {
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return arr;
    const copy = [...arr];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    return copy;
  };

  const addSkill = () => {
    const nextSkill: SkillItem = {
      id: `skill-${Date.now()}`,
      name: 'React / Next.js',
      percentage: 94,
      iconKey: 'react',
      category: 'Engineering',
    };
    setDraft((prev) => ({ ...prev, skills: [...prev.skills, nextSkill] }));
  };

  const addEducation = () => {
    const nextEdu: EducationItem = {
      id: `edu-${Date.now()}`,
      period: '2024 – Present',
      title: 'New Milestone Title',
      subtitle: 'Organization / Institution',
      bullets: ['Key achievement or focus area'],
    };
    setDraft((prev) => ({ ...prev, educationItems: [...prev.educationItems, nextEdu] }));
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={onSave}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#5C1D24] hover:bg-[#451319] text-[#FAF8F5] text-xs font-semibold cursor-pointer disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          <span>Save Skills, Education &amp; Process</span>
        </button>
      </div>

      {/* Skills Manager */}
      <div className="bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[#1F1916]">Skills &amp; Proficiency</h2>
            <p className="text-xs text-[#6E625B]">Add, reorder, delete, or adjust skill bar percentages.</p>
          </div>
          <button
            type="button"
            onClick={addSkill}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#5C1D24] text-[#5C1D24] hover:bg-[#5C1D24] hover:text-[#FAF8F5] text-xs font-semibold transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Skill</span>
          </button>
        </div>

        <div className="space-y-3">
          {draft.skills.map((skill, idx) => (
            <div
              key={skill.id}
              className="p-3.5 rounded-lg bg-white border border-[#E5DDD2] grid sm:grid-cols-12 gap-3 items-center"
            >
              <input
                type="text"
                value={skill.name}
                onChange={(e) => {
                  const skills = draft.skills.map((s) =>
                    s.id === skill.id ? { ...s, name: e.target.value } : s
                  );
                  setDraft({ ...draft, skills });
                }}
                placeholder="Skill Name"
                className="sm:col-span-3 px-3 py-1.5 rounded border border-[#DED5C8] text-sm font-medium"
              />
              <select
                value={skill.iconKey}
                onChange={(e) => {
                  const skills = draft.skills.map((s) =>
                    s.id === skill.id ? { ...s, iconKey: e.target.value } : s
                  );
                  setDraft({ ...draft, skills });
                }}
                className="sm:col-span-2 px-2.5 py-1.5 rounded border border-[#DED5C8] text-xs"
              >
                <option value="js">JS Badge</option>
                <option value="html">HTML5</option>
                <option value="css">CSS3</option>
                <option value="canva">Canva</option>
                <option value="figma">Figma</option>
                <option value="react">React/Next</option>
                <option value="ai">AI / Auto</option>
                <option value="video">Video</option>
                <option value="design">Design</option>
              </select>
              <div className="sm:col-span-4 flex items-center gap-3">
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={skill.percentage}
                  onChange={(e) => {
                    const skills = draft.skills.map((s) =>
                      s.id === skill.id ? { ...s, percentage: Number(e.target.value) } : s
                    );
                    setDraft({ ...draft, skills });
                  }}
                  className="flex-1 accent-[#5C1D24]"
                />
                <span className="text-xs font-mono font-semibold text-[#5C1D24] w-10 text-right tabular-nums">
                  {skill.percentage}%
                </span>
              </div>
              <div className="sm:col-span-3 flex items-center justify-end gap-1">
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, skills: moveItem(draft.skills, idx, -1) })}
                  className="p-1.5 rounded border border-[#E5DDD2] hover:bg-[#F5F1EB] cursor-pointer"
                  aria-label="Move skill up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, skills: moveItem(draft.skills, idx, 1) })}
                  className="p-1.5 rounded border border-[#E5DDD2] hover:bg-[#F5F1EB] cursor-pointer"
                  aria-label="Move skill down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDraft({ ...draft, skills: draft.skills.filter((s) => s.id !== skill.id) })
                  }
                  className="p-1.5 rounded border border-[#E5DDD2] text-[#991B1B] hover:bg-[#991B1B]/10 cursor-pointer"
                  aria-label="Delete skill"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-[#EFE9E0] grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#1F1916] mb-1">
              Highlight Card Title
            </label>
            <input
              type="text"
              value={draft.moreSkillsTitle}
              onChange={(e) => setDraft({ ...draft, moreSkillsTitle: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1F1916] mb-1">
              Highlight Card Tools List
            </label>
            <input
              type="text"
              value={draft.moreSkillsSubtitle}
              onChange={(e) => setDraft({ ...draft, moreSkillsSubtitle: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
            />
          </div>
        </div>
      </div>

      {/* Education Timeline Manager */}
      <div className="bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[#1F1916]">
              Education &amp; Journey Cards
            </h2>
            <p className="text-xs text-[#6E625B]">Manage timeline milestones displayed on the homepage.</p>
          </div>
          <button
            type="button"
            onClick={addEducation}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#5C1D24] text-[#5C1D24] hover:bg-[#5C1D24] hover:text-[#FAF8F5] text-xs font-semibold transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Card</span>
          </button>
        </div>

        <div className="space-y-4">
          {draft.educationItems.map((edu, idx) => (
            <div key={edu.id} className="p-4 rounded-xl bg-white border border-[#E5DDD2] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#5C1D24]">Card #{idx + 1}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        educationItems: moveItem(draft.educationItems, idx, -1),
                      })
                    }
                    className="p-1 rounded border border-[#E5DDD2] cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        educationItems: moveItem(draft.educationItems, idx, 1),
                      })
                    }
                    className="p-1 rounded border border-[#E5DDD2] cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        educationItems: draft.educationItems.filter((item) => item.id !== edu.id),
                      })
                    }
                    className="p-1 rounded border border-[#E5DDD2] text-[#991B1B] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={edu.period}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      educationItems: draft.educationItems.map((item) =>
                        item.id === edu.id ? { ...item, period: e.target.value } : item
                      ),
                    })
                  }
                  placeholder="Period (e.g. 2020 – 2023)"
                  className="px-3 py-1.5 rounded border border-[#DED5C8] text-xs"
                />
                <input
                  type="text"
                  value={edu.title}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      educationItems: draft.educationItems.map((item) =>
                        item.id === edu.id ? { ...item, title: e.target.value } : item
                      ),
                    })
                  }
                  placeholder="Title"
                  className="px-3 py-1.5 rounded border border-[#DED5C8] text-xs font-semibold"
                />
                <input
                  type="text"
                  value={edu.subtitle}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      educationItems: draft.educationItems.map((item) =>
                        item.id === edu.id ? { ...item, subtitle: e.target.value } : item
                      ),
                    })
                  }
                  placeholder="Subtitle / Institution"
                  className="px-3 py-1.5 rounded border border-[#DED5C8] text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#6E625B] mb-1">
                  Bullet points (one per line)
                </label>
                <textarea
                  rows={2}
                  value={edu.bullets.join('\n')}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      educationItems: draft.educationItems.map((item) =>
                        item.id === edu.id
                          ? {
                              ...item,
                              bullets: e.target.value
                                .split('\n')
                                .map((l) => l.trim())
                                .filter(Boolean),
                            }
                          : item
                      ),
                    })
                  }
                  className="w-full px-3 py-1.5 rounded border border-[#DED5C8] text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface MarketplaceEditorProps {
  products: MarketplaceProduct[];
  createProduct: (product: Omit<MarketplaceProduct, 'id'>) => Promise<void>;
  updateProduct: (id: string, patch: Partial<MarketplaceProduct>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  uploadAdminFile: (file: File) => Promise<string>;
  notify: (msg: string) => void;
}

export function MarketplaceEditor({
  products,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadAdminFile,
  notify,
}: MarketplaceEditorProps) {
  const [editing, setEditing] = useState<MarketplaceProduct | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setIsNew(true);
    setEditing({
      id: '',
      title: '',
      subtitle: '',
      description: '',
      price: 990,
      priceDisplay: '$990',
      category: 'Website Development',
      imageUrl: '/src/assets/images/marketplace_aura_ecommerce_1796737623839.jpg',
      demoUrl: '#contact',
      features: ['Complete production source code', 'Responsive editorial layout', 'Admin CMS ready'],
      enabled: true,
      sortOrder: products.length + 1,
    });
  };

  const handleImageUpload = async (file: File) => {
    if (!editing) return;
    setUploading(true);
    try {
      const url = await uploadAdminFile(file);
      setEditing({ ...editing, imageUrl: url });
      notify('Product image uploaded.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    setSaving(true);
    try {
      if (isNew) {
        const { id: _ignore, ...payload } = editing;
        await createProduct(payload);
        notify('New marketplace product published!');
      } else {
        await updateProduct(editing.id, editing);
        notify('Marketplace product updated!');
      }
      setEditing(null);
      setIsNew(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-editorial text-xl font-semibold text-[#1F1916]">
            Ready-to-Sell Digital Assets
          </h2>
          <p className="text-xs text-[#6E625B]">
            Add, edit, price, toggle visibility, or replace preview images for Marketplace items.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#5C1D24] hover:bg-[#451319] text-[#FAF8F5] text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Digital Asset</span>
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-[#FAF8F5] border-2 border-[#5C1D24]/40 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-lg font-semibold text-[#5C1D24]">
              {isNew ? 'Add New Marketplace Product' : `Editing: ${editing.title}`}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs text-[#6E625B] hover:text-[#1F1916] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Product Title</label>
              <input
                type="text"
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                placeholder="e.g., AURA — Luxury E-Commerce Platform"
                className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Category</label>
              <input
                type="text"
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Numeric Price</label>
              <input
                type="number"
                min={0}
                value={editing.price}
                onChange={(e) => {
                  const num = Number(e.target.value);
                  setEditing({
                    ...editing,
                    price: num,
                    priceDisplay: `$${num.toLocaleString('en-US')}`,
                  });
                }}
                className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Formatted Display Price</label>
              <input
                type="text"
                required
                value={editing.priceDisplay}
                onChange={(e) => setEditing({ ...editing, priceDisplay: e.target.value })}
                placeholder="$1,250"
                className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Short Subtitle</label>
              <input
                type="text"
                value={editing.subtitle}
                onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Open Link / Live Preview URL
              </label>
              <input
                type="text"
                value={editing.demoUrl}
                onChange={(e) => setEditing({ ...editing, demoUrl: e.target.value })}
                placeholder="https://your-demo-link.com"
                className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Full Description</label>
            <textarea
              rows={3}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
            />
          </div>

          <div className="grid md:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Included Deliverables (one per line)
              </label>
              <textarea
                rows={3}
                value={editing.features.join('\n')}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    features: e.target.value
                      .split('\n')
                      .map((f) => f.trim())
                      .filter(Boolean),
                  })
                }
                className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-xs"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-semibold">Preview Image</label>
              <div className="flex items-center gap-3">
                <img
                  src={editing.imageUrl}
                  alt="Product thumbnail"
                  className="w-24 h-18 rounded-lg object-cover border border-[#E5DDD2]"
                />
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] hover:bg-[#F5F1EB] text-xs font-semibold cursor-pointer">
                  {uploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5 text-[#5C1D24]" />
                  )}
                  <span>Upload Image</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleImageUpload(f);
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-lg border border-[#D8CEC0] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#5C1D24] text-[#FAF8F5] text-xs font-semibold cursor-pointer"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{isNew ? 'Publish Product' : 'Update Product'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="grid md:grid-cols-3 gap-5">
        {products.map((prod) => (
          <div
            key={prod.id}
            className="bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="aspect-[4/3] bg-[#EFE9E0] relative overflow-hidden">
                <img
                  src={prod.imageUrl}
                  alt={prod.title}
                  className="w-full h-full object-cover"
                />
                {!prod.enabled && (
                  <div className="absolute inset-0 bg-[#1F1916]/60 flex items-center justify-center text-xs font-semibold text-white">
                    Hidden from Homepage
                  </div>
                )}
              </div>
              <div className="p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-editorial text-base font-semibold text-[#1F1916] leading-snug">
                    {prod.title}
                  </h3>
                  <span className="font-editorial font-bold text-[#5C1D24] tabular-nums shrink-0">
                    {prod.priceDisplay}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#6E625B] line-clamp-2">{prod.subtitle}</p>
              </div>
            </div>

            <div className="px-4 py-3 border-t border-[#EFE9E0] flex items-center justify-between gap-2 bg-white/60">
              <button
                type="button"
                onClick={() => updateProduct(prod.id, { enabled: !prod.enabled })}
                className="text-xs font-semibold text-[#6E625B] hover:text-[#1F1916] cursor-pointer"
              >
                {prod.enabled ? 'Hide' : 'Show'}
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsNew(false);
                    setEditing(prod);
                  }}
                  className="px-3 py-1 rounded-md border border-[#DED5C8] text-xs font-semibold hover:bg-[#F5F1EB] cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => deleteProduct(prod.id)}
                  className="p-1.5 rounded-md text-[#991B1B] hover:bg-[#991B1B]/10 cursor-pointer"
                  aria-label={`Delete ${prod.title}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface PaymentQrEditorProps {
  draft: SiteConfig;
  setDraft: React.Dispatch<React.SetStateAction<SiteConfig>>;
  onSave: (override?: SiteConfig) => Promise<void>;
  saving: boolean;
  uploadAdminFile: (file: File) => Promise<string>;
  notify: (msg: string) => void;
}

export function PaymentQrEditor({
  draft,
  setDraft,
  onSave,
  saving,
  uploadAdminFile,
  notify,
}: PaymentQrEditorProps) {
  const [uploadingQr, setUploadingQr] = useState(false);

  const handleQrUpload = async (file: File) => {
    setUploadingQr(true);
    try {
      const url = await uploadAdminFile(file);
      const next = { ...draft, qrCodeUrl: url };
      setDraft(next);
      await onSave(next);
      notify('New UPI QR Code uploaded and synced live to Homepage!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'QR code upload failed.');
    } finally {
      setUploadingQr(false);
    }
  };

  const resetToDefaultQr = async () => {
    const next = { ...draft, qrCodeUrl: '/api/qr/default' };
    setDraft(next);
    await onSave(next);
    notify('Reverted to dynamic generated UPI QR code.');
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#EFE9E0]">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[#1F1916]">
              UPI Payment &amp; Advance Booking Controls
            </h2>
            <p className="text-xs text-[#6E625B]">
              Updates reflect immediately in the public Hire Me &amp; Advance Payment panel.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => onSave()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#5C1D24] hover:bg-[#451319] text-[#FAF8F5] text-xs font-semibold cursor-pointer"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save Payment Settings</span>
          </button>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">
            Active UPI ID (displayed &amp; copyable on Homepage)
          </label>
          <input
            type="text"
            value={draft.upiId}
            onChange={(e) => setDraft({ ...draft, upiId: e.target.value })}
            placeholder="mandeep@upi"
            className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#DED5C8] text-sm font-mono"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">
            Advance Booking Amount &amp; Payment Instructions
          </label>
          <textarea
            rows={3}
            value={draft.advanceAmountText}
            onChange={(e) => setDraft({ ...draft, advanceAmountText: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#DED5C8] text-sm"
          />
        </div>

        <div className="pt-2">
          <ToggleSwitch
            label="Show UPI App Badges (GPay, PhonePe, Paytm, BHIM)"
            description="Displays supported UPI payment network labels beneath the scanner QR code."
            checked={draft.showUpiApps}
            onChange={(val) => {
              const next = { ...draft, showUpiApps: val };
              setDraft(next);
              void onSave(next);
            }}
          />
          <ToggleSwitch
            label="Require Payment Screenshot Upload"
            description="When enabled, visitors must upload a payment receipt image before submitting the project form."
            checked={draft.screenshotRequired}
            onChange={(val) => {
              const next = { ...draft, screenshotRequired: val };
              setDraft(next);
              void onSave(next);
            }}
          />
        </div>
      </div>

      {/* Live QR Code Scanner Uploader */}
      <div className="lg:col-span-5 bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl p-6 flex flex-col items-center text-center justify-between">
        <div className="w-full">
          <h3 className="font-editorial text-lg font-semibold text-[#1F1916] mb-1">
            Live Advance Payment QR Code
          </h3>
          <p className="text-xs text-[#6E625B] mb-5">
            Upload your personal GPay / PhonePe / Paytm merchant QR image (PNG, JPG, or SVG).
          </p>

          <div className="w-52 h-52 mx-auto rounded-2xl bg-[#0A0A0A] border border-[#5C1D24]/30 p-3 flex items-center justify-center shadow-md overflow-hidden">
            <img
              src={draft.qrCodeUrl || '/api/qr/default'}
              alt="Active UPI QR preview"
              className="w-full h-full object-contain rounded-lg"
            />
          </div>

          <p className="mt-3 text-xs font-mono font-medium text-[#5C1D24]">
            UPI ID: {draft.upiId}
          </p>
        </div>

        <div className="w-full space-y-2.5 mt-6">
          <label className="inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#5C1D24] hover:bg-[#451319] text-[#FAF8F5] text-xs font-semibold cursor-pointer transition-colors">
            {uploadingQr ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            <span>Upload Custom QR Code Image</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleQrUpload(file);
              }}
            />
          </label>

          {draft.qrCodeUrl !== '/api/qr/default' && (
            <button
              type="button"
              onClick={resetToDefaultQr}
              className="inline-flex w-full items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-[#DED5C8] bg-white hover:bg-[#F5F1EB] text-xs font-medium text-[#6E625B] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Use Auto-Generated QR</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface ContactLocationEditorProps {
  draft: SiteConfig;
  setDraft: React.Dispatch<React.SetStateAction<SiteConfig>>;
  onSave: (override?: SiteConfig) => Promise<void>;
  saving: boolean;
}

export function ContactLocationEditor({
  draft,
  setDraft,
  onSave,
  saving,
}: ContactLocationEditorProps) {
  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Contact & Location Fields */}
        <div className="lg:col-span-7 bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl p-6 space-y-5">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[#1F1916]">
              Contact &amp; Location Details
            </h2>
            <p className="text-xs text-[#6E625B] mt-1">
              Edit your public email, WhatsApp/phone number, office/city location, and footer copyright. Changes update live on both the Contact section and Footer.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="cms-contact-email"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#1F1916] mb-1.5"
              >
                <Mail className="w-3.5 h-3.5 text-[#5C1D24]" />
                <span>Public Contact Email</span>
              </label>
              <input
                id="cms-contact-email"
                type="email"
                value={draft.contactEmail}
                onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })}
                placeholder="contact@example.com"
                className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#DED5C8] text-sm text-[#1F1916]"
              />
            </div>

            <div>
              <label
                htmlFor="cms-contact-whatsapp"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#1F1916] mb-1.5"
              >
                <Phone className="w-3.5 h-3.5 text-[#5C1D24]" />
                <span>Mobile / WhatsApp Number</span>
              </label>
              <input
                id="cms-contact-whatsapp"
                type="text"
                value={draft.contactWhatsapp}
                onChange={(e) => setDraft({ ...draft, contactWhatsapp: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#DED5C8] text-sm text-[#1F1916]"
              />
              <p className="mt-1 text-[11px] text-[#6E625B]">
                Visitors can click this number directly to message you on WhatsApp.
              </p>
            </div>

            <div>
              <label
                htmlFor="cms-location-text"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#1F1916] mb-1.5"
              >
                <MapPin className="w-3.5 h-3.5 text-[#5C1D24]" />
                <span>Location / Address</span>
              </label>
              <input
                id="cms-location-text"
                type="text"
                value={draft.locationText}
                onChange={(e) => setDraft({ ...draft, locationText: e.target.value })}
                placeholder="e.g. New Delhi, India — Available Worldwide"
                className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#DED5C8] text-sm text-[#1F1916]"
              />
            </div>

            <div>
              <label
                htmlFor="cms-copyright-text"
                className="block text-xs font-semibold text-[#1F1916] mb-1.5"
              >
                Footer Copyright Line
              </label>
              <input
                id="cms-copyright-text"
                type="text"
                value={draft.copyrightText}
                onChange={(e) => setDraft({ ...draft, copyrightText: e.target.value })}
                placeholder="© 2025 Mandeep Chaudhary. All rights reserved."
                className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#DED5C8] text-sm text-[#1F1916]"
              />
            </div>
          </div>
        </div>

        {/* Right: Live Preview Card */}
        <div className="lg:col-span-5 bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl p-6 flex flex-col justify-between space-y-5">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#5C1D24]">
              Live Website Preview
            </p>
            <h3 className="font-editorial text-lg font-semibold text-[#1F1916] mt-1">
              How Clients See Your Contact Details
            </h3>
            <p className="text-xs text-[#6E625B] mt-1">
              Shown in the Contact &amp; Booking section and Footer across your site.
            </p>

            <div className="mt-5 space-y-3">
              <div className="p-3.5 rounded-xl bg-white border border-[#E5DDD2] flex items-start gap-3">
                <span className="w-8 h-8 rounded-lg bg-[#5C1D24]/10 text-[#5C1D24] flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6E625B]">
                    Email
                  </div>
                  <div className="text-sm font-medium text-[#1F1916] break-all">
                    {draft.contactEmail || 'Not set'}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-[#E5DDD2] flex items-start gap-3">
                <span className="w-8 h-8 rounded-lg bg-[#5C1D24]/10 text-[#5C1D24] flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6E625B]">
                    Phone / WhatsApp
                  </div>
                  <div className="text-sm font-medium text-[#1F1916]">
                    {draft.contactWhatsapp || 'Not set'}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-[#E5DDD2] flex items-start gap-3">
                <span className="w-8 h-8 rounded-lg bg-[#5C1D24]/10 text-[#5C1D24] flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6E625B]">
                    Location
                  </div>
                  <div className="text-sm font-medium text-[#1F1916]">
                    {draft.locationText || 'Not set'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#EFE9E0] text-xs text-[#6E625B]">
            {draft.copyrightText || `© ${new Date().getFullYear()} ${draft.heroName}`}
          </div>
        </div>
      </div>

      {/* Social Media Links */}
      <div className="bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-[#5C1D24]" />
          <h3 className="font-editorial text-lg font-semibold text-[#1F1916]">
            Social Media Links (Footer)
          </h3>
        </div>
        <p className="text-xs text-[#6E625B]">
          Leave a link blank if you want to hide that icon from the footer.
        </p>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">GitHub URL</label>
            <input
              type="url"
              value={draft.socialGithub}
              onChange={(e) => setDraft({ ...draft, socialGithub: e.target.value })}
              placeholder="https://github.com/username"
              className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">LinkedIn URL</label>
            <input
              type="url"
              value={draft.socialLinkedin}
              onChange={(e) => setDraft({ ...draft, socialLinkedin: e.target.value })}
              placeholder="https://linkedin.com/in/username"
              className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">Instagram URL</label>
            <input
              type="url"
              value={draft.socialInstagram}
              onChange={(e) => setDraft({ ...draft, socialInstagram: e.target.value })}
              placeholder="https://instagram.com/username"
              className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">YouTube URL</label>
            <input
              type="url"
              value={draft.socialYoutube}
              onChange={(e) => setDraft({ ...draft, socialYoutube: e.target.value })}
              placeholder="https://youtube.com/@channel"
              className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C8] text-sm"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-[#EFE9E0] flex justify-end">
          <button
            type="button"
            disabled={saving}
            onClick={() => onSave()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#5C1D24] hover:bg-[#451319] text-[#FAF8F5] text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save &amp; Publish Contact &amp; Location</span>
          </button>
        </div>
      </div>
    </div>
  );
}


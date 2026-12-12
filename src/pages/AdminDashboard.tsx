import React, { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  Cloud,
  CloudOff,
  ExternalLink,
  Eye,
  FileCheck2,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  MessageSquareQuote,
  QrCode,
  RefreshCw,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  Trash2,
  UserCog,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  ContactLocationEditor,
  HeroAboutEditor,
  MarketplaceEditor,
  PaymentQrEditor,
  SkillsEducationEditor,
  TogglesServicesEditor,
} from '../components/admin/AdminCmsEditors.tsx';
import { usePortfolio } from '../context/PortfolioContext.tsx';
import type { ClientLead, PaymentStatus, SiteConfig } from '../types.ts';

interface AdminDashboardProps {
  onNavigate: (path: string) => void;
}

type AdminTab =
  | 'overview'
  | 'hero'
  | 'contact'
  | 'toggles'
  | 'skills'
  | 'marketplace'
  | 'payment'
  | 'leads'
  | 'reviews'
  | 'security';

export function AdminDashboard({ onNavigate }: AdminDashboardProps) {
  const {
    siteConfig,
    allProducts,
    allReviews,
    leads,
    isAdminAuthenticated,
    adminEmail,
    firebaseUser,
    isCloudSyncActive,
    cloudSyncBusy,
    cloudConnecting,
    cloudError,
    clearCloudError,
    lastCloudSavedAt,
    loginWithGoogle,
    logoutAdmin,
    changeAdminCredentials,
    syncAllToCloud,
    saveSiteConfig,
    createProduct,
    updateProduct,
    deleteProduct,
    updateReview,
    deleteReview,
    updateLead,
    deleteLead,
    uploadAdminFile,
  } = usePortfolio();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [draft, setDraftState] = useState<SiteConfig>(siteConfig);
  const [draftDirty, setDraftDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ text: string; type: 'ok' | 'err' } | null>(null);

  const setDraft: React.Dispatch<React.SetStateAction<SiteConfig>> = (updater) => {
    setDraftDirty(true);
    setDraftState(updater);
  };

  // Leads filtering & full-size screenshot viewer
  const [leadFilter, setLeadFilter] = useState<'all' | PaymentStatus>('all');
  const [leadSearch, setLeadSearch] = useState('');
  const [inspectLead, setInspectLead] = useState<ClientLead | null>(null);

  // Security Settings state
  const [secEmail, setSecEmail] = useState(adminEmail);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [secLoading, setSecLoading] = useState(false);
  const [secMessage, setSecMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!isAdminAuthenticated) {
      onNavigate('/admin/login');
    }
  }, [isAdminAuthenticated, onNavigate]);

  // Only sync remote siteConfig into draft when user doesn't have unsaved local edits
  useEffect(() => {
    if (!draftDirty) {
      setDraftState(siteConfig);
    }
  }, [siteConfig, draftDirty]);

  useEffect(() => {
    if (adminEmail) setSecEmail(adminEmail);
  }, [adminEmail]);

  const notify = (msg: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ text: msg, type });
    window.setTimeout(() => setToast(null), type === 'err' ? 6000 : 3600);
  };

  const handleConnectCloud = async () => {
    const res = await loginWithGoogle();
    if (res.ok) {
      notify(
        res.error
          ? res.error
          : 'Permanent Cloud Save (Firestore) connect ho gaya aur saara data sync ho raha hai!',
        res.error ? 'err' : 'ok'
      );
    } else if (res.error) {
      notify(res.error, 'err');
    }
  };

  const handleSaveConfig = async (override?: SiteConfig) => {
    setSaving(true);
    try {
      const payload = override || draft;
      await saveSiteConfig(payload);
      setDraftState(payload);
      setDraftDirty(false);
      notify(
        isCloudSyncActive
          ? 'Saved permanently to Cloud Database & Live Website (Contact + Footer updated)!'
          : 'Saved to Live Website (Contact + Footer updated)! Connect Permanent Cloud Save to survive server resets.'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save changes.', 'err');
    } finally {
      setSaving(false);
    }
  };

  // KPI Metrics
  const kpis = useMemo(() => {
    const totalLeads = leads.length;
    const verifiedTotal = leads
      .filter((l) => l.paymentStatus === 'verified')
      .reduce((acc, l) => acc + (Number(l.advanceAmount) || 0), 0);
    const pendingCount = leads.filter((l) => l.paymentStatus === 'pending').length;
    const qrStatus = siteConfig.qrCodeUrl?.startsWith('/uploads/')
      ? 'Custom QR Active'
      : 'Dynamic UPI QR Active';
    return { totalLeads, verifiedTotal, pendingCount, qrStatus };
  }, [leads, siteConfig.qrCodeUrl]);

  const filteredLeads = useMemo(() => {
    const q = leadSearch.trim().toLowerCase();
    return leads.filter((lead) => {
      if (leadFilter !== 'all' && lead.paymentStatus !== leadFilter) return false;
      if (!q) return true;
      return (
        lead.fullName.toLowerCase().includes(q) ||
        lead.email.toLowerCase().includes(q) ||
        lead.serviceType.toLowerCase().includes(q) ||
        lead.whatsapp.toLowerCase().includes(q)
      );
    });
  }, [leads, leadFilter, leadSearch]);

  const pendingReviewsCount = allReviews.filter((r) => !r.approved).length;

  const formatWhatsappHref = (phone: string, clientName: string) => {
    const digits = phone.replace(/[^\d]/g, '');
    const text = encodeURIComponent(
      `Hi ${clientName}, this is Mandeep Chaudhary regarding your project inquiry & advance booking.`
    );
    return `https://wa.me/${digits}?text=${text}`;
  };

  const handleSecurityUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecMessage(null);
    if (!currentPassword) {
      setSecMessage({ type: 'err', text: 'Please enter your current password to verify.' });
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      setSecMessage({ type: 'err', text: 'New password and confirmation do not match.' });
      return;
    }
    if (newPassword && newPassword.length < 8) {
      setSecMessage({ type: 'err', text: 'New password must be at least 8 characters long.' });
      return;
    }

    setSecLoading(true);
    const res = await changeAdminCredentials(currentPassword, secEmail.trim(), newPassword);
    setSecLoading(false);

    if (res.ok) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSecMessage({
        type: 'ok',
        text: res.message || 'Admin credentials updated successfully.',
      });
    } else {
      setSecMessage({
        type: 'err',
        text: res.error || 'Could not update credentials.',
      });
    }
  };

  const handleLeadStatusChange = async (lead: ClientLead, status: PaymentStatus) => {
    await updateLead(lead.id, { paymentStatus: status });
    if (inspectLead?.id === lead.id) {
      setInspectLead({ ...inspectLead, paymentStatus: status });
    }
    notify(`Lead payment marked as ${status}.`);
  };

  if (!isAdminAuthenticated) return null;

  const navTabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'leads', label: 'Leads & Payments', icon: <Users className="w-4 h-4" />, badge: kpis.pendingCount || undefined },
    { id: 'hero', label: 'Hero, About & CV', icon: <UserCog className="w-4 h-4" /> },
    { id: 'contact', label: 'Contact & Location', icon: <MapPin className="w-4 h-4" /> },
    { id: 'toggles', label: 'Sections & Services', icon: <SlidersHorizontal className="w-4 h-4" /> },
    { id: 'skills', label: 'Skills & Education', icon: <Layers className="w-4 h-4" /> },
    { id: 'marketplace', label: 'Marketplace Assets', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'payment', label: 'UPI & QR Code', icon: <QrCode className="w-4 h-4" /> },
    { id: 'reviews', label: 'Client Reviews', icon: <MessageSquareQuote className="w-4 h-4" />, badge: pendingReviewsCount || undefined },
    { id: 'security', label: 'Security Settings', icon: <Lock className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#1F1916] flex flex-col lg:flex-row">
      {/* Sidebar Navigation */}
      <aside className="lg:w-64 bg-[#FAF8F5] border-b lg:border-b-0 lg:border-r border-[#E5DDD2] flex flex-col shrink-0">
        <div className="p-5 border-b border-[#E5DDD2]">
          <div className="font-editorial text-base font-bold tracking-[0.1em] uppercase text-[#1F1916]">
            MANDEEP CHAUDHARY <span className="text-[#5C1D24]">&bull;</span>
          </div>
          <p className="text-[11px] text-[#6E625B] mt-1 truncate">{adminEmail || 'Admin Console'}</p>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-x-visible flex-1">
          {navTabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#5C1D24] text-[#FAF8F5]'
                    : 'text-[#4F453F] hover:bg-[#EFE9E0] hover:text-[#1F1916]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  {tab.icon}
                  <span>{tab.label}</span>
                </span>
                {tab.badge ? (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums ${
                      active ? 'bg-[#FAF8F5]/20 text-[#FAF8F5]' : 'bg-[#5C1D24]/12 text-[#5C1D24]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E5DDD2] hidden lg:block space-y-2">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-[#DED5C8] bg-white hover:bg-[#F5F1EB] text-xs font-semibold text-[#1F1916] cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#5C1D24]" />
            <span>View Live Website</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              await logoutAdmin();
              onNavigate('/admin/login');
            }}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold text-[#7F1D1D] hover:bg-[#991B1B]/10 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-16 px-5 sm:px-8 bg-[#FAF8F5] border-b border-[#E5DDD2] flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-[#6E625B] truncate">
            <span>Admin CMS</span>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#1F1916] truncate">
              {navTabs.find((t) => t.id === activeTab)?.label}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {isCloudSyncActive ? (
              <button
                type="button"
                disabled={cloudSyncBusy}
                onClick={async () => {
                  const res = await syncAllToCloud();
                  notify(res.message);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#166534]/30 bg-[#166534]/10 hover:bg-[#166534]/15 text-xs font-semibold text-[#166534] cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <Cloud className="w-3.5 h-3.5" />
                <span>{cloudSyncBusy ? 'Syncing...' : 'Cloud Saved'}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={cloudConnecting}
                onClick={handleConnectCloud}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#5C1D24]/30 bg-[#5C1D24] hover:bg-[#451319] text-xs font-semibold text-[#FAF8F5] cursor-pointer whitespace-nowrap shadow-sm disabled:opacity-60"
              >
                {cloudConnecting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Cloud className="w-3.5 h-3.5" />
                )}
                <span>{cloudConnecting ? 'Connecting...' : 'Enable Cloud Save'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DED5C8] bg-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#5C1D24]" />
              <span>Live Site</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                await logoutAdmin();
                onNavigate('/admin/login');
              }}
              className="lg:hidden p-2 rounded-lg text-[#7F1D1D] hover:bg-[#991B1B]/10 cursor-pointer"
              aria-label="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Live Toast Banner */}
        {toast && (
          <div
            role={toast.type === 'err' ? 'alert' : 'status'}
            className={`fixed bottom-5 right-5 z-50 max-w-md px-4 py-3 rounded-xl text-[#FAF8F5] text-xs font-medium shadow-xl flex items-start gap-2.5 ${
              toast.type === 'err' ? 'bg-[#7F1D1D]' : 'bg-[#1F1916]'
            }`}
          >
            {toast.type === 'err' ? (
              <XCircle className="w-4 h-4 text-[#FCA5A5] shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
            )}
            <span>{toast.text}</span>
          </div>
        )}

        <main className="p-5 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
          {/* Permanent Cloud Persistence Banner */}
          {isCloudSyncActive ? (
            <div className="bg-[#FAF8F5] border border-[#166534]/25 rounded-xl px-4 py-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs">
                  <span className="w-8 h-8 rounded-lg bg-[#166534]/12 text-[#166534] flex items-center justify-center shrink-0">
                    <Cloud className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="font-semibold text-[#1F1916]">
                      Permanent Cloud Storage Active (Survives Server Reset)
                    </p>
                    <p className="text-[11px] text-[#6E625B]">
                      Connected as {firebaseUser?.email} &bull; Every edit &amp; photo upload is locked permanently in Cloud Firestore
                      {lastCloudSavedAt
                        ? ` • Last cloud save: ${new Date(lastCloudSavedAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}`
                        : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={cloudSyncBusy}
                  onClick={async () => {
                    const res = await syncAllToCloud();
                    notify(res.message, res.ok ? 'ok' : 'err');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DED5C8] bg-white hover:bg-[#F5F1EB] text-xs font-semibold text-[#1F1916] cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-[#5C1D24] ${cloudSyncBusy ? 'animate-spin' : ''}`} />
                  <span>{cloudSyncBusy ? 'Syncing...' : 'Sync All to Cloud Now'}</span>
                </button>
              </div>
              {cloudError && (
                <div className="flex items-start justify-between gap-2 px-3 py-2 rounded-lg bg-[#991B1B]/10 border border-[#991B1B]/25 text-xs text-[#7F1D1D]">
                  <span>{cloudError}</span>
                  <button
                    type="button"
                    onClick={clearCloudError}
                    className="p-0.5 hover:opacity-75 cursor-pointer shrink-0"
                    aria-label="Dismiss cloud error"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-[#FAF8F5] border border-[#B45309]/35 rounded-xl px-4 py-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs">
                  <span className="w-8 h-8 rounded-lg bg-[#B45309]/12 text-[#B45309] flex items-center justify-center shrink-0">
                    <CloudOff className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="font-semibold text-[#1F1916]">
                      Permanent Cloud Save Not Connected Yet
                    </p>
                    <p className="text-[11px] text-[#6E625B]">
                      1-click Google verify karein (mandeepkumar63558@gmail.com ya work96619661@gmail.com) taaki saare Admin changes server reset par bhi permanently save rahein.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={cloudConnecting}
                    onClick={handleConnectCloud}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#5C1D24] hover:bg-[#451319] text-xs font-semibold text-[#FAF8F5] cursor-pointer shadow-sm disabled:opacity-60"
                  >
                    {cloudConnecting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Cloud className="w-3.5 h-3.5" />
                    )}
                    <span>{cloudConnecting ? 'Connecting Google...' : 'Connect Permanent Cloud Save'}</span>
                  </button>
                  <a
                    href={typeof window !== 'undefined' ? window.location.href : '/admin'}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DED5C8] bg-white hover:bg-[#F5F1EB] text-xs font-semibold text-[#1F1916]"
                    title="Agar preview frame popup block kare, to is link se naye browser tab mein open karein"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#5C1D24]" />
                    <span>Open in New Tab</span>
                  </a>
                </div>
              </div>

              {cloudError && (
                <div
                  role="alert"
                  className="flex items-start justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-[#991B1B]/10 border border-[#991B1B]/25 text-xs text-[#7F1D1D] leading-relaxed"
                >
                  <div className="flex items-start gap-2">
                    <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#991B1B]" />
                    <span>{cloudError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={clearCloudError}
                    className="p-0.5 hover:opacity-75 cursor-pointer shrink-0"
                    aria-label="Dismiss error"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1F1916]">
                  Portfolio Control Center
                </h1>
                <p className="text-xs sm:text-sm text-[#6E625B] mt-1">
                  Real-time overview of incoming client projects, advance UPI payments, and live homepage status.
                </p>
              </div>

              {/* 4 KPI Summary Cards */}
              <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl p-5">
                  <p className="text-xs font-medium text-[#6E625B]">Total Leads Received</p>
                  <p className="mt-2 font-editorial text-3xl font-bold text-[#1F1916] tabular-nums">
                    {kpis.totalLeads}
                  </p>
                  <p className="mt-1 text-[11px] text-[#6E625B]">Project &amp; marketplace inquiries</p>
                </div>

                <div className="bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl p-5">
                  <p className="text-xs font-medium text-[#6E625B]">Advance Payments Collected</p>
                  <p className="mt-2 font-editorial text-3xl font-bold text-[#5C1D24] tabular-nums">
                    ₹{kpis.verifiedTotal.toLocaleString('en-IN')}
                  </p>
                  <p className="mt-1 text-[11px] text-[#166534] font-medium">Verified receipts total</p>
                </div>

                <div className="bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl p-5">
                  <p className="text-xs font-medium text-[#6E625B]">Pending Screenshot Verifications</p>
                  <p className="mt-2 font-editorial text-3xl font-bold text-[#B45309] tabular-nums">
                    {kpis.pendingCount}
                  </p>
                  <p className="mt-1 text-[11px] text-[#6E625B]">Awaiting manual review</p>
                </div>

                <div className="bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl p-5">
                  <p className="text-xs font-medium text-[#6E625B]">Active QR Code Status</p>
                  <p className="mt-2 font-editorial text-lg font-bold text-[#166534]">
                    {kpis.qrStatus}
                  </p>
                  <p className="mt-1 text-xs font-mono text-[#6E625B] truncate">
                    UPI: {siteConfig.upiId}
                  </p>
                </div>
              </div>

              {/* Live Homepage Configuration Snapshot */}
              <div className="bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE9E0] pb-3.5">
                  <div>
                    <h2 className="font-editorial text-lg font-semibold text-[#1F1916]">
                      Live Homepage Sync Status
                    </h2>
                    <p className="text-xs text-[#6E625B]">
                      Every change saved in any tab updates the live public Homepage immediately.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('/')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#5C1D24] hover:bg-[#451319] text-[#FAF8F5] text-xs font-semibold cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Live Homepage</span>
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
                  <div className="p-3.5 rounded-lg bg-white border border-[#E5DDD2]">
                    <p className="text-[#6E625B] font-medium">Hero Title &amp; Stats</p>
                    <p className="mt-1 font-semibold text-[#1F1916] truncate">{siteConfig.heroName}</p>
                    <p className="text-[11px] text-[#5C1D24] mt-0.5 tabular-nums">
                      {siteConfig.statProjectsValue} {siteConfig.statProjectsLabel} &middot; {siteConfig.statYearsValue} {siteConfig.statYearsLabel}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-lg bg-white border border-[#E5DDD2]">
                    <p className="text-[#6E625B] font-medium">Active Sections &amp; Services</p>
                    <p className="mt-1 font-semibold text-[#1F1916] tabular-nums">
                      {Object.values(siteConfig.sectionVisibility).filter(Boolean).length} / 7 Sections Live
                    </p>
                    <p className="text-[11px] text-[#5C1D24] mt-0.5 tabular-nums">
                      {siteConfig.serviceOptions.filter((s) => s.enabled).length} Services Enabled
                    </p>
                  </div>

                  <div className="p-3.5 rounded-lg bg-white border border-[#E5DDD2]">
                    <p className="text-[#6E625B] font-medium">Skills &amp; Education</p>
                    <p className="mt-1 font-semibold text-[#1F1916] tabular-nums">
                      {siteConfig.skills.length} Core Skills &middot; {siteConfig.educationItems.length} Milestones
                    </p>
                    <p className="text-[11px] text-[#5C1D24] mt-0.5 truncate">
                      {siteConfig.moreSkillsTitle}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-lg bg-white border border-[#E5DDD2]">
                    <p className="text-[#6E625B] font-medium">Marketplace &amp; Reviews</p>
                    <p className="mt-1 font-semibold text-[#1F1916] tabular-nums">
                      {allProducts.filter((p) => p.enabled).length} Live Assets
                    </p>
                    <p className="text-[11px] text-[#166534] mt-0.5 tabular-nums">
                      {allReviews.filter((r) => r.approved).length} Approved Reviews
                    </p>
                  </div>
                </div>
              </div>

              {/* Recent Leads Snapshot */}
              <div className="bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-[#EFE9E0] flex items-center justify-between">
                  <h2 className="font-editorial text-lg font-semibold text-[#1F1916]">
                    Recent Client Inquiries &amp; Screenshots
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('leads')}
                    className="text-xs font-semibold text-[#5C1D24] hover:underline cursor-pointer"
                  >
                    Manage All Leads
                  </button>
                </div>

                {leads.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#6E625B]">
                    No client inquiries yet. Submissions from the Hire Me section will appear here automatically.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F5F1EB] text-[#6E625B] border-b border-[#E5DDD2]">
                        <tr>
                          <th className="py-3 px-5 font-semibold">Client</th>
                          <th className="py-3 px-4 font-semibold">Project Type</th>
                          <th className="py-3 px-4 font-semibold">Budget</th>
                          <th className="py-3 px-4 font-semibold">Status</th>
                          <th className="py-3 px-5 font-semibold text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFE9E0]">
                        {leads.slice(0, 5).map((lead) => (
                          <tr key={lead.id} className="hover:bg-white/70">
                            <td className="py-3.5 px-5">
                              <div className="font-semibold text-[#1F1916]">{lead.fullName}</div>
                              <div className="text-[11px] text-[#6E625B]">{lead.whatsapp}</div>
                            </td>
                            <td className="py-3.5 px-4 text-[#1F1916]">{lead.serviceType}</td>
                            <td className="py-3.5 px-4 text-[#6E625B] tabular-nums">{lead.budget}</td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`font-semibold capitalize ${
                                  lead.paymentStatus === 'verified'
                                    ? 'text-[#166534]'
                                    : lead.paymentStatus === 'rejected'
                                      ? 'text-[#991B1B]'
                                      : 'text-[#B45309]'
                                }`}
                              >
                                {lead.paymentStatus}
                              </span>
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              <button
                                type="button"
                                onClick={() => setInspectLead(lead)}
                                className="inline-flex items-center gap-1 text-[#5C1D24] font-semibold hover:underline cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Inspect</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: HERO, ABOUT & CV */}
          {activeTab === 'hero' && (
            <HeroAboutEditor
              draft={draft}
              setDraft={setDraft}
              onSave={handleSaveConfig}
              saving={saving}
              uploadAdminFile={uploadAdminFile}
              notify={notify}
            />
          )}

          {/* TAB 2B: CONTACT & LOCATION */}
          {activeTab === 'contact' && (
            <ContactLocationEditor
              draft={draft}
              setDraft={setDraft}
              onSave={handleSaveConfig}
              saving={saving}
            />
          )}

          {/* TAB 3: SECTIONS & SERVICES TOGGLES */}
          {activeTab === 'toggles' && (
            <TogglesServicesEditor
              draft={draft}
              setDraft={setDraft}
              onSave={handleSaveConfig}
              saving={saving}
            />
          )}

          {/* TAB 4: SKILLS, EDUCATION & PROCESS */}
          {activeTab === 'skills' && (
            <SkillsEducationEditor
              draft={draft}
              setDraft={setDraft}
              onSave={() => handleSaveConfig()}
              saving={saving}
            />
          )}

          {/* TAB 5: MARKETPLACE */}
          {activeTab === 'marketplace' && (
            <MarketplaceEditor
              products={allProducts}
              createProduct={createProduct}
              updateProduct={updateProduct}
              deleteProduct={deleteProduct}
              uploadAdminFile={uploadAdminFile}
              notify={notify}
            />
          )}

          {/* TAB 6: PAYMENT & QR CODE */}
          {activeTab === 'payment' && (
            <PaymentQrEditor
              draft={draft}
              setDraft={setDraft}
              onSave={handleSaveConfig}
              saving={saving}
              uploadAdminFile={uploadAdminFile}
              notify={notify}
            />
          )}

          {/* TAB 7: CLIENT LEADS & SCREENSHOT VERIFICATION */}
          {activeTab === 'leads' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-editorial text-2xl font-semibold text-[#1F1916]">
                    Client Projects, Leads &amp; Screenshot Verification
                  </h2>
                  <p className="text-xs text-[#6E625B]">
                    Review submitted project requirements, verify UPI payment screenshots, and chat on WhatsApp.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#8A7D74] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={leadSearch}
                      onChange={(e) => setLeadSearch(e.target.value)}
                      placeholder="Search client or service..."
                      className="pl-8 pr-3 py-1.5 rounded-lg bg-white border border-[#DED5C8] text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-[#EFE9E0]">
                    {(['all', 'pending', 'verified', 'rejected'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setLeadFilter(status)}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold capitalize cursor-pointer transition-colors ${
                          leadFilter === status
                            ? 'bg-[#FAF8F5] text-[#5C1D24] shadow-2xs'
                            : 'text-[#6E625B] hover:text-[#1F1916]'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {filteredLeads.length === 0 ? (
                <div className="bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl p-10 text-center text-sm text-[#6E625B]">
                  No matching client leads found for this filter.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredLeads.map((lead) => (
                    <div
                      key={lead.id}
                      className="bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl p-5 grid lg:grid-cols-12 gap-5 items-start"
                    >
                      <div className="lg:col-span-8 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="font-editorial text-lg font-semibold text-[#1F1916]">
                              {lead.fullName}
                            </h3>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E625B] mt-0.5">
                              <span>{lead.email}</span>
                              <span aria-hidden="true">&middot;</span>
                              <span className="tabular-nums">{lead.whatsapp}</span>
                              <span aria-hidden="true">&middot;</span>
                              <span className="font-semibold text-[#5C1D24]">{lead.serviceType}</span>
                            </div>
                          </div>

                          <span
                            className={`text-xs font-semibold uppercase tracking-wider ${
                              lead.paymentStatus === 'verified'
                                ? 'text-[#166534]'
                                : lead.paymentStatus === 'rejected'
                                  ? 'text-[#991B1B]'
                                  : 'text-[#B45309]'
                            }`}
                          >
                            Payment: {lead.paymentStatus}
                          </span>
                        </div>

                        {lead.selectedProduct && (
                          <div className="text-xs px-3 py-1.5 rounded-lg bg-[#5C1D24]/8 text-[#5C1D24] font-medium">
                            Marketplace Asset: {lead.selectedProduct}
                          </div>
                        )}

                        <div className="text-xs text-[#6E625B]">
                          <strong className="text-[#1F1916]">Budget:</strong> {lead.budget}
                        </div>

                        <p className="text-sm text-[#3F3632] leading-relaxed bg-white border border-[#EFE9E0] rounded-lg p-3.5">
                          {lead.description}
                        </p>

                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                          <a
                            href={formatWhatsappHref(lead.whatsapp, lead.fullName)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#166534] hover:bg-[#14532D] text-white text-xs font-semibold transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Chat on WhatsApp</span>
                          </a>

                          <button
                            type="button"
                            onClick={() => handleLeadStatusChange(lead, 'verified')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FAF8F5] border border-[#166534]/40 text-[#166534] hover:bg-[#166534]/10 text-xs font-semibold cursor-pointer"
                          >
                            <FileCheck2 className="w-3.5 h-3.5" />
                            <span>Mark as Verified</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleLeadStatusChange(lead, 'rejected')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FAF8F5] border border-[#991B1B]/40 text-[#991B1B] hover:bg-[#991B1B]/10 text-xs font-semibold cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteLead(lead.id)}
                            className="ml-auto inline-flex items-center gap-1 text-xs text-[#8A7D74] hover:text-[#991B1B] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>

                      {/* Payment Screenshot Card */}
                      <div className="lg:col-span-4 bg-white border border-[#E5DDD2] rounded-xl p-3.5 space-y-3">
                        <div className="flex items-center justify-between text-xs font-semibold text-[#1F1916]">
                          <span>Payment Screenshot</span>
                          <div className="flex items-center gap-1 text-[11px] font-mono text-[#5C1D24]">
                            <span>₹</span>
                            <input
                              type="number"
                              min={0}
                              defaultValue={lead.advanceAmount || 0}
                              onBlur={(e) =>
                                updateLead(lead.id, { advanceAmount: Number(e.target.value) || 0 })
                              }
                              aria-label="Advance payment amount"
                              className="w-20 px-1.5 py-0.5 rounded border border-[#DED5C8] text-right tabular-nums"
                            />
                          </div>
                        </div>

                        {lead.paymentScreenshotUrl ? (
                          <button
                            type="button"
                            onClick={() => setInspectLead(lead)}
                            className="group relative block w-full aspect-[4/3] rounded-lg overflow-hidden border border-[#E5DDD2] bg-[#F5F1EB] cursor-pointer"
                          >
                            <img
                              src={lead.paymentScreenshotUrl}
                              alt={`Payment screenshot from ${lead.fullName}`}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-[#1F1916]/0 group-hover:bg-[#1F1916]/45 transition-colors flex items-center justify-center">
                              <span className="opacity-0 group-hover:opacity-100 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF8F5] text-[#1F1916] text-xs font-semibold transition-opacity">
                                <Eye className="w-3.5 h-3.5" />
                                <span>View Full Size</span>
                              </span>
                            </div>
                          </button>
                        ) : (
                          <div className="aspect-[4/3] rounded-lg border border-dashed border-[#D5C9BC] flex flex-col items-center justify-center text-xs text-[#8A7D74] gap-1">
                            <ImageIcon className="w-5 h-5" />
                            <span>No screenshot uploaded</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 8: CLIENT REVIEWS MODERATION */}
          {activeTab === 'reviews' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#1F1916]">
                  Client Feedback &amp; Review Moderation
                </h2>
                <p className="text-xs text-[#6E625B]">
                  Approve visitor reviews to display them live on the homepage, mark as Verified, or remove spam.
                </p>
              </div>

              {allReviews.length === 0 ? (
                <div className="bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl p-10 text-center text-sm text-[#6E625B]">
                  No reviews submitted yet.
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-4">
                  {allReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold text-[#1F1916]">{rev.clientName}</h3>
                            <p className="text-xs text-[#6E625B]">{rev.clientRole}</p>
                          </div>
                          <span
                            className={`text-xs font-semibold ${
                              rev.approved ? 'text-[#166534]' : 'text-[#B45309]'
                            }`}
                          >
                            {rev.approved ? 'Live on Site' : 'Pending Approval'}
                          </span>
                        </div>

                        <div className="flex items-center gap-0.5 my-2">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= rev.rating ? 'fill-[#C88A2B] text-[#C88A2B]' : 'text-[#D8CEC0]'
                              }`}
                            />
                          ))}
                        </div>

                        <p className="text-sm text-[#493F3A] leading-relaxed">&ldquo;{rev.message}&rdquo;</p>
                      </div>

                      <div className="pt-3 border-t border-[#EFE9E0] flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateReview(rev.id, { approved: !rev.approved })}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                              rev.approved
                                ? 'border border-[#DED5C8] bg-white text-[#6E625B]'
                                : 'bg-[#5C1D24] text-[#FAF8F5]'
                            }`}
                          >
                            {rev.approved ? 'Hide Review' : 'Approve & Publish'}
                          </button>
                          <button
                            type="button"
                            onClick={() => updateReview(rev.id, { verified: !rev.verified })}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#DED5C8] bg-white text-xs font-semibold text-[#1F1916] cursor-pointer"
                          >
                            <BadgeCheck
                              className={`w-3.5 h-3.5 ${rev.verified ? 'text-[#166534]' : 'text-[#9D9188]'}`}
                            />
                            <span>{rev.verified ? 'Verified' : 'Mark Verified'}</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => deleteReview(rev.id)}
                          className="p-1.5 text-[#991B1B] hover:bg-[#991B1B]/10 rounded-lg cursor-pointer"
                          aria-label="Delete review"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 9: SECURITY SETTINGS (CHANGE ADMIN PASSWORD / EMAIL) */}
          {activeTab === 'security' && (
            <div className="max-w-xl bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl p-6 sm:p-8 space-y-5">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#1F1916]">
                  Security Settings — Change Admin Credentials
                </h2>
                <p className="text-xs text-[#6E625B] mt-1 leading-relaxed">
                  Admin passwords can only be modified here while authenticated. Enter your current password to confirm updates.
                </p>
              </div>

              <form onSubmit={handleSecurityUpdate} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">
                    Admin Login Email
                  </label>
                  <input
                    type="email"
                    required
                    value={secEmail}
                    onChange={(e) => setSecEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#DED5C8] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">
                    Current Password (Required)
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current admin password"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#DED5C8] text-sm"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">
                      New Password
                    </label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min. 8 characters"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#DED5C8] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1F1916] mb-1.5">
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#DED5C8] text-sm"
                    />
                  </div>
                </div>

                {secMessage && (
                  <div
                    className={`px-4 py-3 rounded-lg text-xs font-medium ${
                      secMessage.type === 'ok'
                        ? 'bg-[#166534]/10 border border-[#166534]/25 text-[#14532D]'
                        : 'bg-[#991B1B]/10 border border-[#991B1B]/25 text-[#7F1D1D]'
                    }`}
                  >
                    {secMessage.text}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={secLoading}
                  className="px-6 py-2.5 rounded-lg bg-[#5C1D24] hover:bg-[#451319] disabled:opacity-60 text-[#FAF8F5] text-xs font-semibold cursor-pointer"
                >
                  {secLoading ? 'Updating Security Settings...' : 'Update Admin Email & Password'}
                </button>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* Full-Size Payment Screenshot Lightbox Modal */}
      {inspectLead && (
        <div
          className="fixed inset-0 z-50 bg-[#1F1916]/75 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setInspectLead(null)}
        >
          <div
            className="bg-[#FAF8F5] border border-[#E5DDD2] rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#EFE9E0] pb-4">
              <div>
                <h3 className="font-editorial text-xl font-semibold text-[#1F1916]">
                  {inspectLead.fullName} — Payment Verification
                </h3>
                <p className="text-xs text-[#6E625B] mt-0.5">
                  {inspectLead.serviceType} &middot; {inspectLead.budget} &middot; {inspectLead.whatsapp}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectLead(null)}
                aria-label="Close viewer"
                className="w-8 h-8 rounded-full border border-[#E5DDD2] flex items-center justify-center hover:bg-[#EFE9E0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {inspectLead.paymentScreenshotUrl ? (
              <div className="rounded-xl bg-[#EFE9E0] border border-[#E5DDD2] p-3 flex items-center justify-center">
                <img
                  src={inspectLead.paymentScreenshotUrl}
                  alt={`Full-size payment screenshot from ${inspectLead.fullName}`}
                  className="max-h-[55vh] w-auto object-contain rounded-lg"
                />
              </div>
            ) : (
              <div className="p-8 rounded-xl bg-[#F5F1EB] text-center text-xs text-[#6E625B]">
                No payment screenshot attached to this lead.
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <a
                href={formatWhatsappHref(inspectLead.whatsapp, inspectLead.fullName)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#166534] hover:bg-[#14532D] text-white text-xs font-semibold"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Chat on WhatsApp</span>
              </a>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleLeadStatusChange(inspectLead, 'rejected')}
                  className="px-4 py-2.5 rounded-lg border border-[#991B1B]/40 text-[#991B1B] hover:bg-[#991B1B]/10 text-xs font-semibold cursor-pointer"
                >
                  Reject Payment
                </button>
                <button
                  type="button"
                  onClick={() => handleLeadStatusChange(inspectLead, 'verified')}
                  className="px-5 py-2.5 rounded-lg bg-[#5C1D24] hover:bg-[#451319] text-[#FAF8F5] text-xs font-semibold cursor-pointer"
                >
                  Mark as Verified
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

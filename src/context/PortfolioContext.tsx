import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  DEFAULT_LEADS,
  DEFAULT_PRODUCTS,
  DEFAULT_REVIEWS,
  DEFAULT_SITE_CONFIG,
} from '../data/defaultPortfolio.ts';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import { isStaticHost, resolvePublicUrl } from '../lib/url.ts';
import type {
  ClientLead,
  ClientReview,
  MarketplaceProduct,
  PaymentStatus,
  SiteConfig,
} from '../types.ts';

function normalizeSiteConfigUrls(cfg: SiteConfig): SiteConfig {
  return {
    ...cfg,
    heroImageUrl: resolvePublicUrl(cfg.heroImageUrl),
    aboutImageUrl: resolvePublicUrl(cfg.aboutImageUrl),
    cvPdfUrl: resolvePublicUrl(cfg.cvPdfUrl),
    qrCodeUrl: resolvePublicUrl(cfg.qrCodeUrl),
  };
}

function normalizeProductsUrls(items: MarketplaceProduct[]): MarketplaceProduct[] {
  return items.map((p) => ({
    ...p,
    imageUrl: resolvePublicUrl(p.imageUrl),
  }));
}

function normalizeReviewsUrls(items: ClientReview[]): ClientReview[] {
  return items.map((r) => ({
    ...r,
    avatarUrl: resolvePublicUrl(r.avatarUrl),
  }));
}

function toTimestampMillis(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const ms = Date.parse(val);
    return Number.isFinite(ms) ? ms : 0;
  }
  if (typeof val === 'object' && val !== null) {
    const maybeTs = val as { toMillis?: () => number; seconds?: number };
    if (typeof maybeTs.toMillis === 'function') {
      return maybeTs.toMillis();
    }
    if (typeof maybeTs.seconds === 'number') {
      return maybeTs.seconds * 1000;
    }
  }
  return 0;
}

function toIsoString(val: unknown): string {
  const ms = toTimestampMillis(val);
  return ms > 0 ? new Date(ms).toISOString() : new Date().toISOString();
}

function clampString(val: unknown, maxLen: number): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

function safeFirestoreUrl(val: unknown, maxLen = 500): string {
  const s = clampString(val, maxLen);
  if (
    s === '' ||
    s.startsWith('/') ||
    s.startsWith('#') ||
    s.startsWith('https://') ||
    s.startsWith('http://')
  ) {
    return s;
  }
  return '';
}

function buildSiteConfigFirestorePayload(next: SiteConfig) {
  return {
    heroName: clampString(next.heroName, 100) || DEFAULT_SITE_CONFIG.heroName,
    heroSubtitle: clampString(next.heroSubtitle, 200),
    heroBio: clampString(next.heroBio, 600),
    heroImageUrl: safeFirestoreUrl(next.heroImageUrl, 500),
    cvPdfUrl: safeFirestoreUrl(next.cvPdfUrl, 500),
    aboutTag: clampString(next.aboutTag, 60),
    aboutHeading: clampString(next.aboutHeading, 140),
    aboutBio: clampString(next.aboutBio, 1500),
    aboutImageUrl: safeFirestoreUrl(next.aboutImageUrl, 500),
    statProjectsValue: clampString(next.statProjectsValue, 30),
    statProjectsLabel: clampString(next.statProjectsLabel, 60),
    statYearsValue: clampString(next.statYearsValue, 30),
    statYearsLabel: clampString(next.statYearsLabel, 60),
    statSatisfactionValue: clampString(next.statSatisfactionValue, 30),
    statSatisfactionLabel: clampString(next.statSatisfactionLabel, 60),
    educationItems: Array.isArray(next.educationItems) ? next.educationItems.slice(0, 10) : [],
    processSteps: Array.isArray(next.processSteps) ? next.processSteps.slice(0, 8) : [],
    skills: Array.isArray(next.skills) ? next.skills.slice(0, 24) : [],
    moreSkillsTitle: clampString(next.moreSkillsTitle, 80),
    moreSkillsSubtitle: clampString(next.moreSkillsSubtitle, 200),
    serviceOptions: Array.isArray(next.serviceOptions) ? next.serviceOptions.slice(0, 20) : [],
    sectionVisibility: {
      about: Boolean(next.sectionVisibility?.about ?? true),
      education: Boolean(next.sectionVisibility?.education ?? true),
      process: Boolean(next.sectionVisibility?.process ?? true),
      skills: Boolean(next.sectionVisibility?.skills ?? true),
      marketplace: Boolean(next.sectionVisibility?.marketplace ?? true),
      feedback: Boolean(next.sectionVisibility?.feedback ?? true),
      contact: Boolean(next.sectionVisibility?.contact ?? true),
    },
    upiId: clampString(next.upiId, 120),
    qrCodeUrl: safeFirestoreUrl(next.qrCodeUrl, 500),
    advanceAmountText: clampString(next.advanceAmountText, 240),
    showUpiApps: Boolean(next.showUpiApps),
    screenshotRequired: Boolean(next.screenshotRequired),
    contactEmail: clampString(next.contactEmail, 160),
    contactWhatsapp: clampString(next.contactWhatsapp, 40),
    locationText: clampString(next.locationText, 160),
    socialGithub: safeFirestoreUrl(next.socialGithub, 300),
    socialLinkedin: safeFirestoreUrl(next.socialLinkedin, 300),
    socialInstagram: safeFirestoreUrl(next.socialInstagram, 300),
    socialYoutube: safeFirestoreUrl(next.socialYoutube, 300),
    copyrightText: clampString(next.copyrightText, 160),
    updatedAt: serverTimestamp(),
  };
}

function buildProductFirestorePayload(product: Omit<MarketplaceProduct, 'id'>) {
  const price = Number.isFinite(Number(product.price))
    ? Math.min(1000000, Math.max(0, Number(product.price)))
    : 0;
  return {
    title: clampString(product.title, 120) || 'Digital Asset',
    subtitle: clampString(product.subtitle, 180),
    description: clampString(product.description, 1000),
    price,
    priceDisplay: clampString(product.priceDisplay, 40) || `$${price.toLocaleString('en-US')}`,
    category: clampString(product.category, 60) || 'Website Development',
    imageUrl: safeFirestoreUrl(product.imageUrl, 500),
    demoUrl: safeFirestoreUrl(product.demoUrl, 500),
    features: Array.isArray(product.features)
      ? product.features.slice(0, 10).map((f) => clampString(f, 120)).filter(Boolean)
      : [],
    enabled: product.enabled !== false,
    sortOrder: Number.isFinite(Number(product.sortOrder))
      ? Math.min(1000, Math.max(0, Number(product.sortOrder)))
      : 0,
    updatedAt: serverTimestamp(),
  };
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

async function prepareCloudMediaPayload(
  file: File
): Promise<{ mimeType: string; dataBase64: string } | null> {
  const allowedMimes = [
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/svg+xml',
    'application/pdf',
  ];
  const rawMime = file.type === 'image/jpg' ? 'image/jpeg' : file.type;
  if (!allowedMimes.includes(rawMime)) return null;

  const rawBase64 = await readFileAsBase64(file);
  if (rawBase64.length <= 820000) {
    return { mimeType: rawMime, dataBase64: rawBase64 };
  }

  // Compress large raster images cleanly so they fit under Firestore's 1MB document limit
  if (['image/png', 'image/jpeg', 'image/webp'].includes(rawMime)) {
    const dataUrl = `data:${rawMime};base64,${rawBase64}`;
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = dataUrl;
    });
    const maxDim = 1400;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    for (const quality of [0.85, 0.72, 0.58]) {
      const compressed = canvas.toDataURL('image/webp', quality);
      const commaIdx = compressed.indexOf(',');
      const b64 = commaIdx >= 0 ? compressed.slice(commaIdx + 1) : '';
      if (b64.length > 0 && b64.length <= 850000) {
        return { mimeType: 'image/webp', dataBase64: b64 };
      }
    }
  }

  return null;
}

async function safeFetchJson<T = Record<string, any>>(
  url: string,
  options?: RequestInit
): Promise<{ ok: boolean; status: number; data: T | null; isJson: boolean }> {
  try {
    const res = await fetch(url, options);
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { ok: false, status: res.status, data: null, isJson: false };
    }
    const data = (await res.json()) as T;
    return { ok: res.ok, status: res.status, data, isJson: true };
  } catch {
    return { ok: false, status: 0, data: null, isJson: false };
  }
}

const STATIC_STORE_KEY = 'mc_cms_static_store_v2';
const DEFAULT_SEED_TS = toTimestampMillis(DEFAULT_SITE_CONFIG.updatedAt);

interface PortfolioContextValue {
  siteConfig: SiteConfig;
  products: MarketplaceProduct[];
  allProducts: MarketplaceProduct[];
  reviews: ClientReview[];
  allReviews: ClientReview[];
  leads: ClientLead[];
  loading: boolean;
  // Admin Auth & Cloud Sync State
  isAdminAuthenticated: boolean;
  adminEmail: string;
  firebaseUser: User | null;
  authReady: boolean;
  isCloudSyncActive: boolean;
  cloudSyncBusy: boolean;
  cloudConnecting: boolean;
  cloudError: string;
  clearCloudError: () => void;
  lastCloudSavedAt: string;
  // Actions
  requestLoginOtp: (
    email: string,
    password: string
  ) => Promise<{
    ok: boolean;
    challengeId?: string;
    email?: string;
    emailed?: boolean;
    previewOtp?: string;
    message?: string;
    error?: string;
  }>;
  verifyLoginOtp: (
    challengeId: string,
    otp: string
  ) => Promise<{ ok: boolean; error?: string }>;
  loginWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => Promise<void>;
  changeAdminCredentials: (
    currentPassword: string,
    newEmail: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string; message?: string }>;
  refreshAdminData: () => Promise<void>;
  syncAllToCloud: () => Promise<{ ok: boolean; message: string }>;
  saveSiteConfig: (next: SiteConfig) => Promise<void>;
  createProduct: (product: Omit<MarketplaceProduct, 'id'>) => Promise<void>;
  updateProduct: (id: string, patch: Partial<MarketplaceProduct>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  updateReview: (id: string, patch: Partial<ClientReview>) => Promise<void>;
  deleteReview: (id: string) => Promise<void>;
  updateLead: (
    id: string,
    patch: { paymentStatus?: PaymentStatus; advanceAmount?: number; adminNotes?: string }
  ) => Promise<void>;
  deleteLead: (id: string) => Promise<void>;
  uploadAdminFile: (file: File) => Promise<string>;
  uploadPaymentScreenshot: (file: File) => Promise<{ url: string; filename: string }>;
  submitPublicReview: (payload: {
    clientName: string;
    clientRole?: string;
    rating: number;
    message: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  submitPublicLead: (payload: {
    fullName: string;
    whatsapp: string;
    email: string;
    serviceType: string;
    budget: string;
    description: string;
    selectedProduct: string;
    paymentScreenshotUrl: string;
    advanceAmount?: number;
  }) => Promise<{ ok: boolean; leadId?: string; error?: string }>;
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

const ALLOWED_ADMIN_EMAILS = ['work96619661@gmail.com', 'mandeepkumar63558@gmail.com'];
const BROADCAST_CHANNEL_NAME = 'mc_portfolio_live_sync_v1';

interface LocalBackupSnapshot {
  siteConfig?: SiteConfig;
  products?: MarketplaceProduct[];
  reviews?: ClientReview[];
  leads?: ClientLead[];
}

function readLocalBackup(): LocalBackupSnapshot | null {
  try {
    const raw = localStorage.getItem(STATIC_STORE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as LocalBackupSnapshot;
  } catch {
    return null;
  }
}

export function PortfolioProvider({ children }: { children: React.ReactNode }) {
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(() => {
    const local = readLocalBackup();
    const localTs = toTimestampMillis(local?.siteConfig?.updatedAt);
    if (local?.siteConfig && localTs > DEFAULT_SEED_TS) {
      return normalizeSiteConfigUrls(local.siteConfig);
    }
    return normalizeSiteConfigUrls(DEFAULT_SITE_CONFIG);
  });
  const [products, setProducts] = useState<MarketplaceProduct[]>(() => {
    const local = readLocalBackup();
    const list = Array.isArray(local?.products) ? local.products : DEFAULT_PRODUCTS;
    return normalizeProductsUrls(
      list.filter((p) => p.enabled).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    );
  });
  const [allProducts, setAllProducts] = useState<MarketplaceProduct[]>(() => {
    const local = readLocalBackup();
    return normalizeProductsUrls(Array.isArray(local?.products) ? local.products : DEFAULT_PRODUCTS);
  });
  const [reviews, setReviews] = useState<ClientReview[]>(() => {
    const local = readLocalBackup();
    const list = Array.isArray(local?.reviews) ? local.reviews : DEFAULT_REVIEWS;
    return normalizeReviewsUrls(list.filter((r) => r.approved));
  });
  const [allReviews, setAllReviews] = useState<ClientReview[]>(() => {
    const local = readLocalBackup();
    return normalizeReviewsUrls(Array.isArray(local?.reviews) ? local.reviews : DEFAULT_REVIEWS);
  });
  const [leads, setLeads] = useState<ClientLead[]>(() => {
    const local = readLocalBackup();
    return Array.isArray(local?.leads) ? local.leads : DEFAULT_LEADS;
  });
  const [loading, setLoading] = useState(true);

  const [passwordAuthed, setPasswordAuthed] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudSyncBusy, setCloudSyncBusy] = useState(false);
  const [cloudConnecting, setCloudConnecting] = useState(false);
  const [cloudError, setCloudError] = useState('');
  const [lastCloudSavedAt, setLastCloudSavedAt] = useState('');

  // In-memory session token (never persisted to localStorage)
  const memoryTokenRef = useRef<string | null>(null);
  const broadcastRef = useRef<BroadcastChannel | null>(null);
  const cloudReconciledRef = useRef(false);
  const popupInFlightRef = useRef(false);

  const isFirebaseAdmin =
    Boolean(firebaseUser?.emailVerified) &&
    ALLOWED_ADMIN_EMAILS.includes(firebaseUser?.email?.toLowerCase() || '');

  // Strict Gate: Only password + OTP verified session grants access to Admin Panel
  const isAdminAuthenticated = passwordAuthed;
  const isCloudSyncActive = isFirebaseAdmin;

  const authHeaders = useCallback((): Record<string, string> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    };
    if (memoryTokenRef.current) {
      headers.Authorization = `Bearer ${memoryTokenRef.current}`;
    }
    return headers;
  }, []);

  const saveLocalBackup = useCallback((patch: LocalBackupSnapshot) => {
    try {
      const existing = readLocalBackup() || {};
      const next: LocalBackupSnapshot = {
        siteConfig: patch.siteConfig ?? existing.siteConfig,
        products: patch.products ?? existing.products,
        reviews: patch.reviews ?? existing.reviews,
        leads: patch.leads ?? existing.leads,
      };
      localStorage.setItem(STATIC_STORE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const fetchPublicFromCloudFirestore = useCallback(async (): Promise<{
    siteConfig: SiteConfig | null;
    products: MarketplaceProduct[] | null;
    reviews: ClientReview[] | null;
  }> => {
    try {
      const [cfgSnap, prodSnap, revSnap] = await Promise.allSettled([
        getDoc(doc(db, 'site_config', 'main')),
        getDocs(query(collection(db, 'products'), where('enabled', '==', true), limit(50))),
        getDocs(query(collection(db, 'reviews'), where('approved', '==', true), limit(50))),
      ]);

      let cloudConfig: SiteConfig | null = null;
      if (cfgSnap.status === 'fulfilled' && cfgSnap.value.exists()) {
        const raw = cfgSnap.value.data() as Record<string, unknown>;
        cloudConfig = normalizeSiteConfigUrls({
          ...DEFAULT_SITE_CONFIG,
          ...(raw as Partial<SiteConfig>),
          updatedAt: toIsoString(raw.updatedAt),
        });
      }

      let cloudProducts: MarketplaceProduct[] | null = null;
      if (prodSnap.status === 'fulfilled' && !prodSnap.value.empty) {
        cloudProducts = normalizeProductsUrls(
          prodSnap.value.docs
            .map((d) => {
              const raw = d.data() as Record<string, unknown>;
              return {
                id: d.id,
                title: String(raw.title || ''),
                subtitle: String(raw.subtitle || ''),
                description: String(raw.description || ''),
                price: Number(raw.price || 0),
                priceDisplay: String(raw.priceDisplay || ''),
                category: String(raw.category || 'Website Development'),
                imageUrl: String(raw.imageUrl || ''),
                demoUrl: String(raw.demoUrl || ''),
                features: Array.isArray(raw.features) ? raw.features.map(String) : [],
                enabled: Boolean(raw.enabled),
                sortOrder: Number(raw.sortOrder || 0),
                updatedAt: toIsoString(raw.updatedAt),
              };
            })
            .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        );
      }

      let cloudReviews: ClientReview[] | null = null;
      if (revSnap.status === 'fulfilled' && !revSnap.value.empty) {
        cloudReviews = normalizeReviewsUrls(
          revSnap.value.docs.map((d) => {
            const raw = d.data() as Record<string, unknown>;
            return {
              id: d.id,
              clientName: String(raw.clientName || ''),
              clientRole: String(raw.clientRole || ''),
              avatarUrl: String(raw.avatarUrl || ''),
              rating: Number(raw.rating || 5),
              message: String(raw.message || ''),
              approved: Boolean(raw.approved),
              verified: Boolean(raw.verified),
              createdAt: toIsoString(raw.createdAt),
            };
          })
        );
      }

      return { siteConfig: cloudConfig, products: cloudProducts, reviews: cloudReviews };
    } catch {
      return { siteConfig: null, products: null, reviews: null };
    }
  }, []);

  const fetchPublicPortfolio = useCallback(async () => {
    const local = readLocalBackup();
    const [serverRes, cloudRes] = await Promise.all([
      isStaticHost()
        ? Promise.resolve({ ok: false, status: 0, data: null, isJson: false })
        : safeFetchJson(`/api/public/portfolio?t=${Date.now()}`, {
            credentials: 'include',
            cache: 'no-store',
          }),
      fetchPublicFromCloudFirestore(),
    ]);

    const serverConfig =
      serverRes.ok && serverRes.data?.siteConfig
        ? normalizeSiteConfigUrls(serverRes.data.siteConfig as SiteConfig)
        : null;
    const cloudConfig = cloudRes.siteConfig;
    const localConfig = local?.siteConfig ? normalizeSiteConfigUrls(local.siteConfig) : null;

    // Always choose the most recently saved configuration (Cloud Firestore survives server resets!)
    const candidates = [cloudConfig, serverConfig, localConfig].filter(Boolean) as SiteConfig[];
    if (candidates.length > 0) {
      candidates.sort((a, b) => toTimestampMillis(b.updatedAt) - toTimestampMillis(a.updatedAt));
      const winner = candidates[0];
      setSiteConfig((prev) => {
        const winnerTs = toTimestampMillis(winner.updatedAt);
        const prevTs = toTimestampMillis(prev.updatedAt);
        if (winnerTs < prevTs) return prev;
        if (
          winnerTs === prevTs &&
          winner.contactEmail === prev.contactEmail &&
          winner.contactWhatsapp === prev.contactWhatsapp &&
          winner.locationText === prev.locationText &&
          winner.heroName === prev.heroName &&
          winner.copyrightText === prev.copyrightText
        ) {
          return prev;
        }
        return winner;
      });
      saveLocalBackup({ siteConfig: winner });
      if (cloudConfig && toTimestampMillis(cloudConfig.updatedAt) > 0) {
        setLastCloudSavedAt(cloudConfig.updatedAt || '');
      }
    }

    // Products: prefer Cloud Firestore if it has newer items than a reset server
    const serverProducts =
      serverRes.ok && Array.isArray(serverRes.data?.products)
        ? normalizeProductsUrls(serverRes.data.products as MarketplaceProduct[])
        : null;
    const cloudProducts = cloudRes.products;
    const serverProdMaxTs = serverProducts
      ? Math.max(0, ...serverProducts.map((p) => toTimestampMillis(p.updatedAt)))
      : 0;
    const cloudProdMaxTs = cloudProducts
      ? Math.max(0, ...cloudProducts.map((p) => toTimestampMillis(p.updatedAt)))
      : 0;

    if (cloudProducts && cloudProducts.length > 0 && cloudProdMaxTs >= serverProdMaxTs) {
      setProducts(cloudProducts);
    } else if (serverProducts) {
      setProducts(serverProducts);
    } else if (Array.isArray(local?.products)) {
      setProducts(
        normalizeProductsUrls(local.products)
          .filter((p) => p.enabled)
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      );
    }

    // Reviews: prefer Cloud Firestore / server union so approved reviews never vanish after reset
    const serverReviews =
      serverRes.ok && Array.isArray(serverRes.data?.reviews)
        ? normalizeReviewsUrls(serverRes.data.reviews as ClientReview[])
        : null;
    const cloudReviews = cloudRes.reviews;
    if (cloudReviews && cloudReviews.length > 0 && (!serverReviews || serverProdMaxTs <= DEFAULT_SEED_TS)) {
      setReviews(cloudReviews);
    } else if (serverReviews) {
      if (cloudReviews && cloudReviews.length > 0) {
        const merged = new Map<string, ClientReview>();
        serverReviews.forEach((r) => merged.set(r.id, r));
        cloudReviews.forEach((r) => merged.set(r.id, r));
        setReviews(Array.from(merged.values()));
      } else {
        setReviews(serverReviews);
      }
    } else if (Array.isArray(local?.reviews)) {
      setReviews(normalizeReviewsUrls(local.reviews).filter((r) => r.approved));
    }
  }, [fetchPublicFromCloudFirestore, saveLocalBackup]);

  const notifyCrossTabSync = useCallback(() => {
    try {
      broadcastRef.current?.postMessage({ type: 'PORTFOLIO_UPDATED', ts: Date.now() });
    } catch {
      // Ignore BroadcastChannel errors
    }
  }, []);

  // 1. Initial load, live SSE subscription & cross-tab BroadcastChannel sync
  useEffect(() => {
    let active = true;

    async function initPublic() {
      await fetchPublicPortfolio();
      if (active) setLoading(false);
    }

    async function checkSession() {
      if (isStaticHost()) return;
      const { ok, data } = await safeFetchJson('/api/admin/me', {
        credentials: 'include',
        cache: 'no-store',
      });
      if (ok && data && active && data.authenticated) {
        setPasswordAuthed(true);
        setAdminEmail(data.email || '');
      }
    }

    void initPublic();
    void checkSession();

    let eventSource: EventSource | null = null;
    if (!isStaticHost()) {
      eventSource = new EventSource('/api/events');
      eventSource.onmessage = (evt) => {
        try {
          const data = JSON.parse(evt.data);
          if (data.siteConfig) {
            const incoming = normalizeSiteConfigUrls(data.siteConfig as SiteConfig);
            setSiteConfig((prev) =>
              toTimestampMillis(incoming.updatedAt) >= toTimestampMillis(prev.updatedAt)
                ? incoming
                : prev
            );
          }
          if (Array.isArray(data.products)) {
            setProducts(normalizeProductsUrls(data.products as MarketplaceProduct[]));
          }
          if (Array.isArray(data.reviews)) {
            setReviews(normalizeReviewsUrls(data.reviews as ClientReview[]));
          }
        } catch {
          // Ignore parse error
        }
      };
      eventSource.onerror = () => {
        eventSource?.close();
      };
    }

    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      broadcastRef.current = channel;
      channel.onmessage = () => {
        void fetchPublicPortfolio();
      };
    }

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void fetchPublicPortfolio();
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      active = false;
      eventSource?.close();
      broadcastRef.current?.close();
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [fetchPublicPortfolio]);

  // 2. Firebase Auth state listener & live public Cloud Firestore site_config listener
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user && ALLOWED_ADMIN_EMAILS.includes(user.email?.toLowerCase() || '')) {
        setCloudError('');
      }
    });

    const unsubscribeSiteConfig = onSnapshot(
      doc(db, 'site_config', 'main'),
      (snap) => {
        if (!snap.exists()) return;
        const raw = snap.data() as Record<string, unknown>;
        const incoming = normalizeSiteConfigUrls({
          ...DEFAULT_SITE_CONFIG,
          ...(raw as Partial<SiteConfig>),
          updatedAt: toIsoString(raw.updatedAt),
        });
        setSiteConfig((prev) =>
          toTimestampMillis(incoming.updatedAt) > toTimestampMillis(prev.updatedAt)
            ? incoming
            : prev
        );
        saveLocalBackup({ siteConfig: incoming });
        setLastCloudSavedAt(incoming.updatedAt || '');
      },
      () => {
        // Ignore transient offline listener errors; Express & local backup continue serving
      }
    );

    return () => {
      unsubscribeAuth();
      unsubscribeSiteConfig();
    };
  }, [saveLocalBackup]);

  // Helper to hydrate a freshly reset Express server from permanent Cloud Firestore / local snapshot
  const hydrateExpressServer = useCallback(
    async (snapshot: LocalBackupSnapshot) => {
      if (!passwordAuthed || isStaticHost()) return;
      try {
        await fetch('/api/admin/hydrate', {
          method: 'POST',
          credentials: 'include',
          headers: authHeaders(),
          body: JSON.stringify(snapshot),
        });
      } catch {
        // Non-fatal
      }
    },
    [passwordAuthed, authHeaders]
  );

  // 3. Refresh Admin Data (Server + Cloud Firestore + Local Backup Recovery on Server Reset)
  const refreshAdminData = useCallback(async () => {
    if (!passwordAuthed) return;
    const local = readLocalBackup();

    if (isStaticHost()) {
      if (local?.siteConfig) setSiteConfig(normalizeSiteConfigUrls(local.siteConfig));
      if (Array.isArray(local?.products)) {
        const norm = normalizeProductsUrls(local.products);
        setAllProducts(norm);
        setProducts(
          norm.filter((p) => p.enabled).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        );
      }
      if (Array.isArray(local?.reviews)) {
        const norm = normalizeReviewsUrls(local.reviews);
        setAllReviews(norm);
        setReviews(norm.filter((r) => r.approved));
      }
      if (Array.isArray(local?.leads)) setLeads(local.leads);
      return;
    }

    const { ok, data } = await safeFetchJson(`/api/admin/data?t=${Date.now()}`, {
      credentials: 'include',
      cache: 'no-store',
      headers: authHeaders(),
    });

    if (ok && data) {
      const serverConfig = data.siteConfig
        ? normalizeSiteConfigUrls(data.siteConfig as SiteConfig)
        : null;
      const serverTs = toTimestampMillis(serverConfig?.updatedAt);
      const localTs = toTimestampMillis(local?.siteConfig?.updatedAt);

      // If Express just reset to default seed timestamp while browser backup has newer admin edits, restore automatically!
      if (
        serverConfig &&
        serverTs <= DEFAULT_SEED_TS &&
        local?.siteConfig &&
        localTs > serverTs
      ) {
        const restoredConfig = normalizeSiteConfigUrls(local.siteConfig);
        const restoredProducts = Array.isArray(local.products)
          ? normalizeProductsUrls(local.products)
          : normalizeProductsUrls((data.products as MarketplaceProduct[]) || []);
        const restoredReviews = Array.isArray(local.reviews)
          ? normalizeReviewsUrls(local.reviews)
          : normalizeReviewsUrls((data.reviews as ClientReview[]) || []);
        const restoredLeads = Array.isArray(local.leads)
          ? local.leads
          : (data.leads as ClientLead[]) || [];

        setSiteConfig(restoredConfig);
        setAllProducts(restoredProducts);
        setProducts(
          restoredProducts
            .filter((p) => p.enabled)
            .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        );
        setAllReviews(restoredReviews);
        setReviews(restoredReviews.filter((r) => r.approved));
        setLeads(restoredLeads);
        await hydrateExpressServer({
          siteConfig: restoredConfig,
          products: restoredProducts,
          reviews: restoredReviews,
          leads: restoredLeads,
        });
      } else {
        if (serverConfig) {
          setSiteConfig(serverConfig);
          saveLocalBackup({ siteConfig: serverConfig });
        }
        if (Array.isArray(data.products)) {
          const norm = normalizeProductsUrls(data.products as MarketplaceProduct[]);
          setAllProducts(norm);
          setProducts(
            norm
              .filter((p) => p.enabled)
              .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
          );
          saveLocalBackup({ products: norm });
        }
        if (Array.isArray(data.reviews)) {
          const norm = normalizeReviewsUrls(data.reviews as ClientReview[]);
          setAllReviews(norm);
          setReviews(norm.filter((r) => r.approved));
          saveLocalBackup({ reviews: norm });
        }
        if (Array.isArray(data.leads)) {
          setLeads(data.leads as ClientLead[]);
          saveLocalBackup({ leads: data.leads as ClientLead[] });
        }
      }

      if (data.adminEmail) {
        setAdminEmail(data.adminEmail);
      }
    }
  }, [passwordAuthed, authHeaders, hydrateExpressServer, saveLocalBackup]);

  useEffect(() => {
    if (passwordAuthed) {
      void refreshAdminData();
    }
  }, [passwordAuthed, refreshAdminData]);

  // Push complete current Admin state to Cloud Firestore (Permanent Backup)
  const syncAllToCloud = useCallback(async (): Promise<{ ok: boolean; message: string }> => {
    if (!isFirebaseAdmin) {
      return {
        ok: false,
        message: 'Pehle "Connect Permanent Cloud Save" button par click karke Google verify karein.',
      };
    }
    setCloudSyncBusy(true);
    try {
      await setDoc(doc(db, 'site_config', 'main'), buildSiteConfigFirestorePayload(siteConfig));

      await Promise.all(
        allProducts.map((p) =>
          setDoc(doc(db, 'products', p.id), buildProductFirestorePayload(p))
        )
      );

      await Promise.all(
        allReviews.map(async (r) => {
          const revRef = doc(db, 'reviews', r.id);
          const snap = await getDoc(revRef);
          if (snap.exists()) {
            await updateDoc(revRef, {
              clientName: clampString(r.clientName, 100) || 'Client',
              clientRole: clampString(r.clientRole, 120),
              avatarUrl: safeFirestoreUrl(r.avatarUrl, 500),
              rating: Math.min(5, Math.max(1, Math.round(Number(r.rating) || 5))),
              message: clampString(r.message, 1000) || 'Great work!',
              approved: Boolean(r.approved),
              verified: Boolean(r.verified),
            });
          } else {
            await setDoc(revRef, {
              clientName: clampString(r.clientName, 100) || 'Client',
              clientRole: clampString(r.clientRole, 120),
              avatarUrl: safeFirestoreUrl(r.avatarUrl, 500),
              rating: Math.min(5, Math.max(1, Math.round(Number(r.rating) || 5))),
              message: clampString(r.message, 1000) || 'Great work!',
              approved: Boolean(r.approved),
              verified: Boolean(r.verified),
              createdAt: serverTimestamp(),
            });
          }
        })
      );

      const nowIso = new Date().toISOString();
      setLastCloudSavedAt(nowIso);
      return {
        ok: true,
        message: 'Sabhi Admin changes permanently Cloud Firestore me save ho gaye hain!',
      };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Cloud sync failed.',
      };
    } finally {
      setCloudSyncBusy(false);
    }
  }, [isFirebaseAdmin, siteConfig, allProducts, allReviews]);

  // Reconcile Cloud Firestore <-> Express when Admin has Firebase Cloud Sync connected
  useEffect(() => {
    if (!authReady || !isFirebaseAdmin || !passwordAuthed) {
      cloudReconciledRef.current = false;
      return;
    }
    if (cloudReconciledRef.current) return;
    cloudReconciledRef.current = true;

    async function reconcileCloudAndServer() {
      setCloudSyncBusy(true);
      try {
        const [cfgSnap, prodSnap, revSnap] = await Promise.all([
          getDoc(doc(db, 'site_config', 'main')),
          getDocs(query(collection(db, 'products'), limit(100))),
          getDocs(query(collection(db, 'reviews'), limit(100))),
        ]);

        const cloudCfg = cfgSnap.exists()
          ? normalizeSiteConfigUrls({
              ...DEFAULT_SITE_CONFIG,
              ...(cfgSnap.data() as Partial<SiteConfig>),
              updatedAt: toIsoString(cfgSnap.data().updatedAt),
            })
          : null;

        const cloudTs = toTimestampMillis(cloudCfg?.updatedAt);
        const currentTs = toTimestampMillis(siteConfig.updatedAt);

        if (cloudCfg && cloudTs >= currentTs) {
          // Cloud Firestore is newer (e.g., server just reset) -> restore into Admin + Express!
          const cloudProducts: MarketplaceProduct[] = !prodSnap.empty
            ? normalizeProductsUrls(
                prodSnap.docs
                  .map((d) => {
                    const raw = d.data() as Record<string, unknown>;
                    return {
                      id: d.id,
                      title: String(raw.title || ''),
                      subtitle: String(raw.subtitle || ''),
                      description: String(raw.description || ''),
                      price: Number(raw.price || 0),
                      priceDisplay: String(raw.priceDisplay || ''),
                      category: String(raw.category || 'Website Development'),
                      imageUrl: String(raw.imageUrl || ''),
                      demoUrl: String(raw.demoUrl || ''),
                      features: Array.isArray(raw.features) ? raw.features.map(String) : [],
                      enabled: Boolean(raw.enabled),
                      sortOrder: Number(raw.sortOrder || 0),
                      updatedAt: toIsoString(raw.updatedAt),
                    };
                  })
                  .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
              )
            : allProducts;

          const cloudReviews: ClientReview[] = !revSnap.empty
            ? normalizeReviewsUrls(
                revSnap.docs.map((d) => {
                  const raw = d.data() as Record<string, unknown>;
                  return {
                    id: d.id,
                    clientName: String(raw.clientName || ''),
                    clientRole: String(raw.clientRole || ''),
                    avatarUrl: String(raw.avatarUrl || ''),
                    rating: Number(raw.rating || 5),
                    message: String(raw.message || ''),
                    approved: Boolean(raw.approved),
                    verified: Boolean(raw.verified),
                    createdAt: toIsoString(raw.createdAt),
                  };
                })
              )
            : allReviews;

          setSiteConfig(cloudCfg);
          setAllProducts(cloudProducts);
          setProducts(cloudProducts.filter((p) => p.enabled));
          setAllReviews(cloudReviews);
          setReviews(cloudReviews.filter((r) => r.approved));
          setLastCloudSavedAt(cloudCfg.updatedAt || '');
          saveLocalBackup({
            siteConfig: cloudCfg,
            products: cloudProducts,
            reviews: cloudReviews,
          });
          await hydrateExpressServer({
            siteConfig: cloudCfg,
            products: cloudProducts,
            reviews: cloudReviews,
          });
        } else {
          // Local/Express has newer unsynced edits -> push them permanently to Cloud Firestore!
          await syncAllToCloud();
        }
      } catch {
        // Ignore transient reconcile errors
      } finally {
        setCloudSyncBusy(false);
      }
    }

    void reconcileCloudAndServer();
  }, [
    authReady,
    isFirebaseAdmin,
    passwordAuthed,
    siteConfig,
    allProducts,
    allReviews,
    hydrateExpressServer,
    saveLocalBackup,
    syncAllToCloud,
  ]);

  // Firestore real-time Admin Listeners when signed in via Firebase Auth
  useEffect(() => {
    if (!authReady || !isFirebaseAdmin) return;

    const unsubLeads = onSnapshot(
      query(collection(db, 'leads'), limit(100)),
      (snap) => {
        if (!snap.empty) {
          const list: ClientLead[] = snap.docs.map((d) => {
            const raw = d.data() as Record<string, unknown>;
            return {
              id: d.id,
              fullName: String(raw.fullName || ''),
              whatsapp: String(raw.whatsapp || ''),
              email: String(raw.email || ''),
              serviceType: String(raw.serviceType || ''),
              budget: String(raw.budget || ''),
              description: String(raw.description || ''),
              selectedProduct: String(raw.selectedProduct || ''),
              paymentScreenshotUrl: String(raw.paymentScreenshotUrl || ''),
              paymentStatus: (raw.paymentStatus as PaymentStatus) || 'pending',
              advanceAmount: Number(raw.advanceAmount || 0),
              adminNotes: String(raw.adminNotes || ''),
              createdAt: toIsoString(raw.createdAt),
            };
          });
          setLeads((prev) => {
            const merged = new Map<string, ClientLead>();
            prev.forEach((item) => merged.set(item.id, item));
            list.forEach((item) => merged.set(item.id, item));
            return Array.from(merged.values());
          });
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'leads')
    );

    return () => {
      unsubLeads();
    };
  }, [authReady, isFirebaseAdmin]);

  // --- Auth Methods (2-Step Email & Password -> 6-Digit Email OTP) ---
  const requestLoginOtp = async (email: string, password: string) => {
    const { ok, data, isJson } = await safeFetchJson('/api/admin/login', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({ email, password }),
    });
    if (!isJson) {
      return { ok: false, error: 'Unable to reach authentication server.' };
    }
    if (!ok || !data) {
      return { ok: false, error: data?.error || 'Invalid credentials.' };
    }
    return {
      ok: true,
      challengeId: data.challengeId as string,
      email: data.email as string,
      emailed: Boolean(data.emailed),
      previewOtp: data.previewOtp as string | undefined,
      message: data.message as string | undefined,
    };
  };

  const verifyLoginOtp = async (challengeId: string, otp: string) => {
    const { ok, data, isJson } = await safeFetchJson('/api/admin/verify-otp', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({ challengeId, otp }),
    });
    if (!isJson) {
      return { ok: false, error: 'Unable to verify OTP right now.' };
    }
    if (!ok || !data) {
      return { ok: false, error: data?.error || 'Invalid OTP code.' };
    }
    memoryTokenRef.current = data.token || null;
    setPasswordAuthed(true);
    setAdminEmail(data.email || '');
    return { ok: true };
  };

  const loginWithGoogle = async () => {
    if (popupInFlightRef.current) {
      return { ok: false, error: 'Google verification popup pehle se khula hua hai.' };
    }
    popupInFlightRef.current = true;
    setCloudConnecting(true);
    setCloudError('');

    try {
      const result = await signInWithPopup(auth, googleProvider);
      const signedEmail = result.user.email?.toLowerCase() || '';
      if (!result.user.emailVerified || !ALLOWED_ADMIN_EMAILS.includes(signedEmail)) {
        await signOut(auth);
        const msg = `Google account "${result.user.email || 'unknown'}" authorized Admin nahi hai. Please ${ALLOWED_ADMIN_EMAILS.join(' ya ')} se sign-in karein.`;
        setCloudError(msg);
        return { ok: false, error: msg };
      }

      // Immediately activate cloud admin state and verify/sync to Firestore right away
      setFirebaseUser(result.user);
      cloudReconciledRef.current = false;

      try {
        const cfgRef = doc(db, 'site_config', 'main');
        const snap = await getDoc(cfgRef);
        const cloudTs = snap.exists() ? toTimestampMillis(snap.data()?.updatedAt) : 0;
        const localTs = toTimestampMillis(siteConfig.updatedAt);

        if (!snap.exists() || localTs >= cloudTs) {
          await setDoc(cfgRef, buildSiteConfigFirestorePayload(siteConfig));
          setLastCloudSavedAt(new Date().toISOString());
        } else {
          const raw = snap.data() as Record<string, unknown>;
          const cloudCfg = normalizeSiteConfigUrls({
            ...DEFAULT_SITE_CONFIG,
            ...(raw as Partial<SiteConfig>),
            updatedAt: toIsoString(raw.updatedAt),
          });
          setSiteConfig(cloudCfg);
          saveLocalBackup({ siteConfig: cloudCfg });
          setLastCloudSavedAt(cloudCfg.updatedAt || '');
        }
      } catch (syncErr) {
        const syncMsg =
          syncErr instanceof Error
            ? `Google login ho gaya, par Firestore sync error: ${syncErr.message}`
            : 'Google login ho gaya, par Firestore sync nahi ho paya.';
        setCloudError(syncMsg);
        return { ok: true, error: syncMsg };
      }

      setCloudError('');
      return { ok: true };
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      let friendlyMsg =
        err instanceof Error ? err.message : 'Google sign-in complete nahi ho paya.';

      if (code === 'auth/popup-blocked') {
        friendlyMsg =
          'Browser ne Google login popup block kar diya hai. Please browser popup allow karein ya site ko New Tab mein open karke "Connect Permanent Cloud Save" click karein.';
      } else if (code === 'auth/popup-closed-by-user') {
        friendlyMsg =
          'Google sign-in popup band ho gaya. Please dobara click karein aur apna authorized Gmail (mandeepkumar63558@gmail.com ya work96619661@gmail.com) select karein. Agar preview frame popup band kar raha hai to "Open in New Tab" mein try karein.';
      } else if (code === 'auth/cancelled-popup-request') {
        friendlyMsg = 'Previous popup cancel ho gaya — please ek baar dobara click karein.';
      } else if (code === 'auth/unauthorized-domain') {
        friendlyMsg = `Yeh domain (${window.location.hostname}) Firebase Auth authorized domains mein allowlisted nahi hai. Please AI Studio live URL par connect karein.`;
      } else if (code === 'auth/network-request-failed') {
        friendlyMsg = 'Internet ya Firebase server se connection nahi ban paya. Please dobara try karein.';
      }

      setCloudError(friendlyMsg);
      return { ok: false, error: friendlyMsg };
    } finally {
      popupInFlightRef.current = false;
      setCloudConnecting(false);
    }
  };

  const logoutAdmin = async () => {
    memoryTokenRef.current = null;
    setPasswordAuthed(false);
    cloudReconciledRef.current = false;
    try {
      await fetch('/api/admin/logout', {
        method: 'POST',
        credentials: 'include',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
      });
    } catch {
      // Ignore
    }
    if (auth.currentUser) {
      await signOut(auth);
    }
  };

  const changeAdminCredentials = async (
    currentPassword: string,
    newEmail: string,
    newPassword: string
  ) => {
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({ currentPassword, newEmail, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Failed to update security credentials.' };
      }
      if (data.token) memoryTokenRef.current = data.token;
      if (data.email) setAdminEmail(data.email);
      return { ok: true, message: data.message };
    } catch {
      return { ok: false, error: 'Network error while updating credentials.' };
    }
  };

  // --- CMS Mutations (Persisted to Express + Cloud Firestore Permanent DB + Local Backup) ---
  const saveSiteConfig = async (next: SiteConfig) => {
    const stamped: SiteConfig = {
      ...next,
      updatedAt: new Date().toISOString(),
    };
    const normalizedStamped = normalizeSiteConfigUrls(stamped);
    setSiteConfig(normalizedStamped);
    saveLocalBackup({ siteConfig: normalizedStamped });

    let serverSaved = false;
    if (passwordAuthed && !isStaticHost()) {
      const res = await fetch('/api/admin/config', {
        method: 'PUT',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify(stamped),
      });
      if (res.status === 401) {
        setPasswordAuthed(false);
        throw new Error('Admin session expire ho gaya hai. Please dobara Admin login karein.');
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to save portfolio configuration.');
      }
      const saved = await res.json();
      if (saved.siteConfig) {
        const normalized = normalizeSiteConfigUrls(saved.siteConfig as SiteConfig);
        setSiteConfig(normalized);
        saveLocalBackup({ siteConfig: normalized });
      }
      serverSaved = true;
      notifyCrossTabSync();
    }

    if (isFirebaseAdmin) {
      try {
        await setDoc(doc(db, 'site_config', 'main'), buildSiteConfigFirestorePayload(stamped));
        setLastCloudSavedAt(stamped.updatedAt || new Date().toISOString());
        setCloudError('');
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Cloud Firestore write failed.';
        setCloudError(`Cloud save error: ${msg}`);
        if (!serverSaved) {
          handleFirestoreError(err, OperationType.WRITE, 'site_config/main');
        }
      }
    }
  };

  const createProduct = async (product: Omit<MarketplaceProduct, 'id'>) => {
    let createdId = `prod-${Date.now()}`;
    let createdItem: MarketplaceProduct = {
      ...product,
      id: createdId,
      updatedAt: new Date().toISOString(),
    };

    if (passwordAuthed && !isStaticHost()) {
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify(product),
      });
      if (!res.ok) throw new Error('Failed to create product');
      const data = await res.json();
      if (data.product) {
        createdItem = data.product as MarketplaceProduct;
        createdId = createdItem.id;
      }
      await refreshAdminData();
      notifyCrossTabSync();
    } else {
      const nextList = [...allProducts, createdItem];
      setAllProducts(nextList);
      setProducts(nextList.filter((p) => p.enabled));
      saveLocalBackup({ products: nextList });
    }

    if (isFirebaseAdmin) {
      try {
        await setDoc(doc(db, 'products', createdId), buildProductFirestorePayload(createdItem));
        setLastCloudSavedAt(new Date().toISOString());
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `products/${createdId}`);
      }
    }
  };

  const updateProduct = async (id: string, patch: Partial<MarketplaceProduct>) => {
    const existing = allProducts.find((p) => p.id === id);
    const merged: MarketplaceProduct | null = existing
      ? { ...existing, ...patch, updatedAt: new Date().toISOString() }
      : null;

    if (passwordAuthed && !isStaticHost()) {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
        method: 'PUT',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error('Failed to update product');
      await refreshAdminData();
      notifyCrossTabSync();
    } else if (merged) {
      const nextList = allProducts.map((p) => (p.id === id ? merged : p));
      setAllProducts(nextList);
      setProducts(nextList.filter((p) => p.enabled));
      saveLocalBackup({ products: nextList });
    }

    if (isFirebaseAdmin && merged) {
      try {
        await setDoc(doc(db, 'products', id), buildProductFirestorePayload(merged));
        setLastCloudSavedAt(new Date().toISOString());
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `products/${id}`);
      }
    }
  };

  const deleteProduct = async (id: string) => {
    if (passwordAuthed && !isStaticHost()) {
      await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authHeaders(),
      });
      await refreshAdminData();
      notifyCrossTabSync();
    } else {
      const nextList = allProducts.filter((p) => p.id !== id);
      setAllProducts(nextList);
      setProducts(nextList.filter((p) => p.enabled));
      saveLocalBackup({ products: nextList });
    }

    if (isFirebaseAdmin) {
      try {
        await deleteDoc(doc(db, 'products', id));
        setLastCloudSavedAt(new Date().toISOString());
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `products/${id}`);
      }
    }
  };

  const updateReview = async (id: string, patch: Partial<ClientReview>) => {
    const existing = allReviews.find((r) => r.id === id);
    if (passwordAuthed && !isStaticHost()) {
      await fetch(`/api/admin/reviews/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify(patch),
      });
      await refreshAdminData();
      notifyCrossTabSync();
    }

    if (isFirebaseAdmin && existing) {
      try {
        const revRef = doc(db, 'reviews', id);
        const snap = await getDoc(revRef);
        const merged = { ...existing, ...patch };
        if (snap.exists()) {
          await updateDoc(revRef, {
            clientName: clampString(merged.clientName, 100) || 'Client',
            clientRole: clampString(merged.clientRole, 120),
            avatarUrl: safeFirestoreUrl(merged.avatarUrl, 500),
            rating: Math.min(5, Math.max(1, Math.round(Number(merged.rating) || 5))),
            message: clampString(merged.message, 1000) || 'Great work!',
            approved: Boolean(merged.approved),
            verified: Boolean(merged.verified),
          });
        } else {
          await setDoc(revRef, {
            clientName: clampString(merged.clientName, 100) || 'Client',
            clientRole: clampString(merged.clientRole, 120),
            avatarUrl: safeFirestoreUrl(merged.avatarUrl, 500),
            rating: Math.min(5, Math.max(1, Math.round(Number(merged.rating) || 5))),
            message: clampString(merged.message, 1000) || 'Great work!',
            approved: Boolean(merged.approved),
            verified: Boolean(merged.verified),
            createdAt: serverTimestamp(),
          });
        }
        setLastCloudSavedAt(new Date().toISOString());
      } catch {
        // Non-fatal if doc rules reject legacy record
      }
    }
  };

  const deleteReview = async (id: string) => {
    if (passwordAuthed && !isStaticHost()) {
      await fetch(`/api/admin/reviews/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authHeaders(),
      });
      await refreshAdminData();
      notifyCrossTabSync();
    }
    if (isFirebaseAdmin) {
      try {
        await deleteDoc(doc(db, 'reviews', id));
        setLastCloudSavedAt(new Date().toISOString());
      } catch {
        // Ignore if not present in Firestore
      }
    }
  };

  const updateLead = async (
    id: string,
    patch: { paymentStatus?: PaymentStatus; advanceAmount?: number; adminNotes?: string }
  ) => {
    if (passwordAuthed && !isStaticHost()) {
      await fetch(`/api/admin/leads/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify(patch),
      });
      await refreshAdminData();
      notifyCrossTabSync();
    }
    if (isFirebaseAdmin) {
      try {
        await updateDoc(doc(db, 'leads', id), patch);
      } catch {
        // May only exist in local store
      }
    }
  };

  const deleteLead = async (id: string) => {
    if (passwordAuthed && !isStaticHost()) {
      await fetch(`/api/admin/leads/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authHeaders(),
      });
      await refreshAdminData();
      notifyCrossTabSync();
    }
    if (isFirebaseAdmin) {
      try {
        await deleteDoc(doc(db, 'leads', id));
      } catch {
        // Ignore
      }
    }
  };

  // --- File Uploads (Permanently backed to Cloud Firestore media_assets when Cloud Sync is active!) ---
  const uploadAdminFile = async (file: File): Promise<string> => {
    // 1. If Permanent Cloud Sync (Firestore) is active, save asset permanently to Cloud Firestore
    if (isFirebaseAdmin) {
      try {
        const prepared = await prepareCloudMediaPayload(file);
        if (prepared) {
          const assetId = `asset-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
          await setDoc(doc(db, 'media_assets', assetId), {
            mimeType: prepared.mimeType,
            filename: clampString(file.name, 180) || `${assetId}.bin`,
            dataBase64: prepared.dataBase64,
            updatedAt: serverTimestamp(),
          });
          setLastCloudSavedAt(new Date().toISOString());
          return `/api/media/${assetId}`;
        }
      } catch (err) {
        console.warn('Cloud media upload fell back to Express disk:', err);
      }
    }

    // 2. Standard Express upload
    const formData = new FormData();
    formData.append('file', file);
    const headers: Record<string, string> = { 'X-Requested-With': 'XMLHttpRequest' };
    if (memoryTokenRef.current) {
      headers.Authorization = `Bearer ${memoryTokenRef.current}`;
    }
    const res = await fetch('/api/admin/uploads', {
      method: 'POST',
      credentials: 'include',
      headers,
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'File upload failed.');
    return data.url as string;
  };

  const uploadPaymentScreenshot = async (file: File): Promise<{ url: string; filename: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch('/api/uploads/payment', {
      method: 'POST',
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Screenshot upload failed.');
    return { url: data.url as string, filename: data.filename as string };
  };

  // --- Public Submissions (Express + Firestore) ---
  const submitPublicReview = async (payload: {
    clientName: string;
    clientRole?: string;
    rating: number;
    message: string;
  }) => {
    try {
      const res = await fetch('/api/public/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error || 'Failed to submit review.' };

      if (passwordAuthed) {
        await refreshAdminData();
      }
      notifyCrossTabSync();

      void addDoc(collection(db, 'reviews'), {
        clientName: payload.clientName.trim().slice(0, 100),
        clientRole: (payload.clientRole || 'Client').trim().slice(0, 120),
        avatarUrl: '',
        rating: Math.min(5, Math.max(1, Math.round(payload.rating))),
        message: payload.message.trim().slice(0, 1000),
        approved: false,
        verified: false,
        createdAt: serverTimestamp(),
      }).catch(() => {
        // Ignore background mirror error
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to submit review right now.' };
    }
  };

  const submitPublicLead = async (payload: {
    fullName: string;
    whatsapp: string;
    email: string;
    serviceType: string;
    budget: string;
    description: string;
    selectedProduct: string;
    paymentScreenshotUrl: string;
    advanceAmount?: number;
  }) => {
    try {
      const res = await fetch('/api/public/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error || 'Failed to submit project inquiry.' };

      if (passwordAuthed) {
        await refreshAdminData();
      }
      notifyCrossTabSync();

      void addDoc(collection(db, 'leads'), {
        fullName: payload.fullName.trim().slice(0, 120),
        whatsapp: payload.whatsapp.trim().slice(0, 40),
        email: payload.email.trim().slice(0, 160),
        serviceType: payload.serviceType.trim().slice(0, 120),
        budget: payload.budget.trim().slice(0, 100),
        description: payload.description.trim().slice(0, 3000),
        selectedProduct: payload.selectedProduct.trim().slice(0, 160),
        paymentScreenshotUrl: payload.paymentScreenshotUrl.trim().slice(0, 500),
        paymentStatus: 'pending',
        advanceAmount: Number(payload.advanceAmount || 0),
        adminNotes: '',
        createdAt: serverTimestamp(),
      }).catch(() => {
        // Ignore background mirror error
      });

      return { ok: true, leadId: data.leadId as string };
    } catch {
      return { ok: false, error: 'Unable to submit inquiry right now.' };
    }
  };

  return (
    <PortfolioContext.Provider
      value={{
        siteConfig,
        products,
        allProducts,
        reviews,
        allReviews,
        leads,
        loading,
        isAdminAuthenticated,
        adminEmail,
        firebaseUser,
        authReady,
        isCloudSyncActive,
        cloudSyncBusy,
        cloudConnecting,
        cloudError,
        clearCloudError: () => setCloudError(''),
        lastCloudSavedAt,
        requestLoginOtp,
        verifyLoginOtp,
        loginWithGoogle,
        logoutAdmin,
        changeAdminCredentials,
        refreshAdminData,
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
        uploadPaymentScreenshot,
        submitPublicReview,
        submitPublicLead,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be used inside PortfolioProvider');
  return ctx;
}

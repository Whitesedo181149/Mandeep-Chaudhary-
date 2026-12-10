import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  DEFAULT_PRODUCTS,
  DEFAULT_REVIEWS,
  DEFAULT_SITE_CONFIG,
} from '../data/defaultPortfolio.ts';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import type {
  ClientLead,
  ClientReview,
  MarketplaceProduct,
  PaymentStatus,
  SiteConfig,
} from '../types.ts';

interface PortfolioContextValue {
  siteConfig: SiteConfig;
  products: MarketplaceProduct[];
  allProducts: MarketplaceProduct[];
  reviews: ClientReview[];
  allReviews: ClientReview[];
  leads: ClientLead[];
  loading: boolean;
  // Admin Auth State
  isAdminAuthenticated: boolean;
  adminEmail: string;
  firebaseUser: User | null;
  authReady: boolean;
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

export function PortfolioProvider({ children }: { children: React.ReactNode }) {
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [products, setProducts] = useState<MarketplaceProduct[]>(DEFAULT_PRODUCTS);
  const [allProducts, setAllProducts] = useState<MarketplaceProduct[]>(DEFAULT_PRODUCTS);
  const [reviews, setReviews] = useState<ClientReview[]>(DEFAULT_REVIEWS);
  const [allReviews, setAllReviews] = useState<ClientReview[]>(DEFAULT_REVIEWS);
  const [leads, setLeads] = useState<ClientLead[]>([]);
  const [loading, setLoading] = useState(true);

  const [passwordAuthed, setPasswordAuthed] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // In-memory session token (never persisted to localStorage)
  const memoryTokenRef = useRef<string | null>(null);
  const broadcastRef = useRef<BroadcastChannel | null>(null);

  const isFirebaseAdmin =
    Boolean(firebaseUser?.emailVerified) &&
    ALLOWED_ADMIN_EMAILS.includes(firebaseUser?.email?.toLowerCase() || '');

  // Strict Gate: Only password + OTP verified session grants access to Admin Panel
  const isAdminAuthenticated = passwordAuthed;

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

  const fetchPublicPortfolio = useCallback(async () => {
    try {
      const res = await fetch(`/api/public/portfolio?t=${Date.now()}`, {
        credentials: 'include',
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        if (data.siteConfig) setSiteConfig(data.siteConfig);
        if (Array.isArray(data.products)) setProducts(data.products);
        if (Array.isArray(data.reviews)) setReviews(data.reviews);
      }
    } catch (err) {
      console.error('Failed portfolio fetch:', err);
    }
  }, []);

  const notifyCrossTabSync = useCallback(() => {
    try {
      broadcastRef.current?.postMessage({ type: 'PORTFOLIO_UPDATED', ts: Date.now() });
    } catch {
      // Ignore BroadcastChannel errors
    }
  }, []);

  // 1. Initial load, live SSE subscription & cross-tab BroadcastChannel sync from Express server
  useEffect(() => {
    let active = true;

    async function initPublic() {
      await fetchPublicPortfolio();
      if (active) setLoading(false);
    }

    async function checkSession() {
      try {
        const res = await fetch('/api/admin/me', {
          credentials: 'include',
          cache: 'no-store',
        });
        if (res.ok && active) {
          const data = await res.json();
          if (data.authenticated) {
            setPasswordAuthed(true);
            setAdminEmail(data.email || '');
          }
        }
      } catch {
        // Ignore session check error
      }
    }

    void initPublic();
    void checkSession();

    const eventSource = new EventSource('/api/events');
    eventSource.onmessage = (evt) => {
      try {
        const data = JSON.parse(evt.data);
        if (data.siteConfig) setSiteConfig(data.siteConfig);
        if (Array.isArray(data.products)) setProducts(data.products);
        if (Array.isArray(data.reviews)) setReviews(data.reviews);
      } catch {
        // Ignore parse error
      }
    };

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
      eventSource.close();
      broadcastRef.current?.close();
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [fetchPublicPortfolio]);

  // 2. Firebase Auth state listener (for optional Firestore cloud backup inside Admin Panel)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // 3. Refresh Admin Data (Server + Firestore Admin Listeners when signed in)
  const refreshAdminData = useCallback(async () => {
    if (!passwordAuthed) return;
    try {
      const res = await fetch(`/api/admin/data?t=${Date.now()}`, {
        credentials: 'include',
        cache: 'no-store',
        headers: authHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.siteConfig) {
          setSiteConfig(data.siteConfig);
        }
        if (Array.isArray(data.products)) {
          setAllProducts(data.products);
          setProducts(
            data.products
              .filter((p: MarketplaceProduct) => p.enabled)
              .sort(
                (a: MarketplaceProduct, b: MarketplaceProduct) =>
                  (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
              )
          );
        }
        if (Array.isArray(data.reviews)) {
          setAllReviews(data.reviews);
          setReviews(data.reviews.filter((r: ClientReview) => r.approved));
        }
        if (Array.isArray(data.leads)) {
          setLeads(data.leads);
        }
        if (data.adminEmail) {
          setAdminEmail(data.adminEmail);
        }
      }
    } catch (err) {
      console.error('Failed to fetch admin data:', err);
    }
  }, [passwordAuthed, authHeaders]);

  useEffect(() => {
    if (passwordAuthed) {
      void refreshAdminData();
    }
  }, [passwordAuthed, refreshAdminData]);

  // Firestore real-time Admin Listeners when signed in via Firebase Auth
  useEffect(() => {
    if (!authReady || !isFirebaseAdmin) return;

    const unsubLeads = onSnapshot(
      query(collection(db, 'leads'), limit(100)),
      (snap) => {
        if (!snap.empty) {
          const list: ClientLead[] = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ClientLead, 'id'>),
          }));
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
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Invalid credentials.' };
      }
      return {
        ok: true,
        challengeId: data.challengeId as string,
        email: data.email as string,
        emailed: Boolean(data.emailed),
        previewOtp: data.previewOtp as string | undefined,
        message: data.message as string | undefined,
      };
    } catch {
      return { ok: false, error: 'Unable to reach authentication server.' };
    }
  };

  const verifyLoginOtp = async (challengeId: string, otp: string) => {
    try {
      const res = await fetch('/api/admin/verify-otp', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ challengeId, otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Invalid OTP code.' };
      }
      memoryTokenRef.current = data.token || null;
      setPasswordAuthed(true);
      setAdminEmail(data.email || '');
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to verify OTP right now.' };
    }
  };

  const loginWithGoogle = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (
        !result.user.emailVerified ||
        !ALLOWED_ADMIN_EMAILS.includes(result.user.email?.toLowerCase() || '')
      ) {
        await signOut(auth);
        return {
          ok: false,
          error: `Google account ${result.user.email} is not authorized as Admin.`,
        };
      }
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Google sign-in cancelled.',
      };
    }
  };

  const logoutAdmin = async () => {
    memoryTokenRef.current = null;
    setPasswordAuthed(false);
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

  // --- CMS Mutations (Persisted to Express + Mirrored to Firestore when connected) ---
  const saveSiteConfig = async (next: SiteConfig) => {
    setSiteConfig(next);
    if (passwordAuthed) {
      const res = await fetch('/api/admin/config', {
        method: 'PUT',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify(next),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to save portfolio configuration.');
      }
      const saved = await res.json();
      if (saved.siteConfig) {
        setSiteConfig(saved.siteConfig);
      }
      await fetchPublicPortfolio();
      notifyCrossTabSync();
    }
    if (isFirebaseAdmin) {
      try {
        await setDoc(doc(db, 'site_config', 'main'), {
          heroName: next.heroName,
          heroSubtitle: next.heroSubtitle,
          heroBio: next.heroBio,
          heroImageUrl: next.heroImageUrl,
          cvPdfUrl: next.cvPdfUrl,
          aboutTag: next.aboutTag,
          aboutHeading: next.aboutHeading,
          aboutBio: next.aboutBio,
          aboutImageUrl: next.aboutImageUrl,
          statProjectsValue: next.statProjectsValue,
          statProjectsLabel: next.statProjectsLabel,
          statYearsValue: next.statYearsValue,
          statYearsLabel: next.statYearsLabel,
          statSatisfactionValue: next.statSatisfactionValue,
          statSatisfactionLabel: next.statSatisfactionLabel,
          educationItems: next.educationItems.slice(0, 10),
          processSteps: next.processSteps.slice(0, 8),
          skills: next.skills.slice(0, 24),
          moreSkillsTitle: next.moreSkillsTitle,
          moreSkillsSubtitle: next.moreSkillsSubtitle,
          serviceOptions: next.serviceOptions.slice(0, 20),
          sectionVisibility: next.sectionVisibility,
          upiId: next.upiId,
          qrCodeUrl: next.qrCodeUrl,
          advanceAmountText: next.advanceAmountText,
          showUpiApps: next.showUpiApps,
          screenshotRequired: next.screenshotRequired,
          contactEmail: next.contactEmail,
          contactWhatsapp: next.contactWhatsapp,
          locationText: next.locationText,
          socialGithub: next.socialGithub,
          socialLinkedin: next.socialLinkedin,
          socialInstagram: next.socialInstagram,
          socialYoutube: next.socialYoutube,
          copyrightText: next.copyrightText,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'site_config/main');
      }
    }
  };

  const createProduct = async (product: Omit<MarketplaceProduct, 'id'>) => {
    let createdId = `prod-${Date.now()}`;
    if (passwordAuthed) {
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify(product),
      });
      if (!res.ok) throw new Error('Failed to create product');
      const data = await res.json();
      createdId = data.product?.id || createdId;
      await refreshAdminData();
      await fetchPublicPortfolio();
      notifyCrossTabSync();
    }
    if (isFirebaseAdmin) {
      try {
        await setDoc(doc(db, 'products', createdId), {
          ...product,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `products/${createdId}`);
      }
    }
  };

  const updateProduct = async (id: string, patch: Partial<MarketplaceProduct>) => {
    if (passwordAuthed) {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
        method: 'PUT',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error('Failed to update product');
      await refreshAdminData();
      await fetchPublicPortfolio();
      notifyCrossTabSync();
    }
    if (isFirebaseAdmin) {
      try {
        const existing = allProducts.find((p) => p.id === id);
        if (existing) {
          const merged = { ...existing, ...patch };
          await setDoc(doc(db, 'products', id), {
            title: merged.title,
            subtitle: merged.subtitle,
            description: merged.description,
            price: merged.price,
            priceDisplay: merged.priceDisplay,
            category: merged.category,
            imageUrl: merged.imageUrl,
            demoUrl: merged.demoUrl,
            features: merged.features,
            enabled: merged.enabled,
            sortOrder: merged.sortOrder,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `products/${id}`);
      }
    }
  };

  const deleteProduct = async (id: string) => {
    if (passwordAuthed) {
      await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authHeaders(),
      });
      await refreshAdminData();
      await fetchPublicPortfolio();
      notifyCrossTabSync();
    }
    if (isFirebaseAdmin) {
      try {
        await deleteDoc(doc(db, 'products', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `products/${id}`);
      }
    }
  };

  const updateReview = async (id: string, patch: Partial<ClientReview>) => {
    if (passwordAuthed) {
      await fetch(`/api/admin/reviews/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify(patch),
      });
      await refreshAdminData();
      await fetchPublicPortfolio();
      notifyCrossTabSync();
    }
    if (isFirebaseAdmin) {
      try {
        await updateDoc(doc(db, 'reviews', id), patch);
      } catch {
        // May only exist in local store if created offline
      }
    }
  };

  const deleteReview = async (id: string) => {
    if (passwordAuthed) {
      await fetch(`/api/admin/reviews/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authHeaders(),
      });
      await refreshAdminData();
      await fetchPublicPortfolio();
      notifyCrossTabSync();
    }
    if (isFirebaseAdmin) {
      try {
        await deleteDoc(doc(db, 'reviews', id));
      } catch {
        // Ignore if not present in Firestore
      }
    }
  };

  const updateLead = async (
    id: string,
    patch: { paymentStatus?: PaymentStatus; advanceAmount?: number; adminNotes?: string }
  ) => {
    if (passwordAuthed) {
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
    if (passwordAuthed) {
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

  // --- File Uploads ---
  const uploadAdminFile = async (file: File): Promise<string> => {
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

      try {
        await addDoc(collection(db, 'reviews'), {
          clientName: payload.clientName.trim().slice(0, 100),
          clientRole: (payload.clientRole || 'Client').trim().slice(0, 120),
          avatarUrl: '',
          rating: Math.min(5, Math.max(1, Math.round(payload.rating))),
          message: payload.message.trim().slice(0, 1000),
          approved: false,
          verified: false,
          createdAt: serverTimestamp(),
        });
      } catch (fsErr) {
        console.warn('Firestore review mirror skipped:', fsErr);
      }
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

      try {
        await addDoc(collection(db, 'leads'), {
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
        });
      } catch (fsErr) {
        console.warn('Firestore lead mirror skipped:', fsErr);
      }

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
        requestLoginOtp,
        verifyLoginOtp,
        loginWithGoogle,
        logoutAdmin,
        changeAdminCredentials,
        refreshAdminData,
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

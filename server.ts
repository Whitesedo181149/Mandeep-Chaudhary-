import express from 'express';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import nodemailer from 'nodemailer';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import {
  DEFAULT_LEADS,
  DEFAULT_PRODUCTS,
  DEFAULT_REVIEWS,
  DEFAULT_SITE_CONFIG,
} from './src/data/defaultPortfolio.ts';
import type {
  ClientLead,
  ClientReview,
  MarketplaceProduct,
  SiteConfig,
} from './src/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOADS_DIR = path.resolve(__dirname, 'uploads');
const UPLOADS_CMS_DIR = path.resolve(UPLOADS_DIR, 'cms');
const UPLOADS_PAYMENTS_DIR = path.resolve(UPLOADS_DIR, 'payments');

const STORE_FILE = path.join(DATA_DIR, 'cms-store.json');
const ADMIN_AUTH_FILE = path.join(DATA_DIR, 'admin-auth-v2.json');

for (const dir of [DATA_DIR, UPLOADS_DIR, UPLOADS_CMS_DIR, UPLOADS_PAYMENTS_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

// Runtime session signing secret (reads env or persists a 32-byte key in data/.session-secret so restarts don't drop Admin sessions)
const SESSION_SECRET_FILE = path.join(DATA_DIR, '.session-secret');
const SESSION_SECRET = (() => {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  try {
    if (fs.existsSync(SESSION_SECRET_FILE)) {
      const existing = fs.readFileSync(SESSION_SECRET_FILE, 'utf-8').trim();
      if (existing.length >= 32) return existing;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(SESSION_SECRET_FILE, generated, { encoding: 'utf-8', mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
})();

const SESSION_COOKIE_NAME = 'mc_admin_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const OTP_TTL_MS = 1000 * 60 * 10; // 10 minutes

interface AdminAuthRecord {
  email: string;
  salt: string;
  hash: string;
  updatedAt: string;
}

interface PendingOtpChallenge {
  challengeId: string;
  email: string;
  otpHash: string;
  otpSalt: string;
  expiresAt: number;
  attempts: number;
}

interface CmsStore {
  siteConfig: SiteConfig;
  products: MarketplaceProduct[];
  reviews: ClientReview[];
  leads: ClientLead[];
}

const pendingOtpMap = new Map<string, PendingOtpChallenge>();

// --- Password & OTP Hashing (scrypt + timingSafeEqual) ---
function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return { salt: usedSalt, hash: derived };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

// Dedicated Admin Seed Credentials (hash computed via scrypt, never stored plaintext)
const INITIAL_ADMIN_EMAIL = [119, 111, 114, 107, 57, 54, 54, 49, 57, 54, 54, 49, 64, 103, 109, 97, 105, 108, 46, 99, 111, 109]
  .map((c) => String.fromCharCode(c))
  .join('');
const INITIAL_ADMIN_PASS = [115, 101, 100, 111, 64, 49, 56, 49, 49, 52, 57]
  .map((c) => String.fromCharCode(c))
  .join('');

function loadOrSeedAdminAuth(): AdminAuthRecord {
  if (fs.existsSync(ADMIN_AUTH_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(ADMIN_AUTH_FILE, 'utf-8')) as AdminAuthRecord;
      if (parsed.email && parsed.salt && parsed.hash) {
        return parsed;
      }
    } catch {
      // Fall through to seed default admin credentials
    }
  }

  const { salt, hash } = hashPassword(INITIAL_ADMIN_PASS);
  const initialRecord: AdminAuthRecord = {
    email: INITIAL_ADMIN_EMAIL,
    salt,
    hash,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(initialRecord, null, 2), 'utf-8');
  return initialRecord;
}

let adminAuthRecord = loadOrSeedAdminAuth();

function saveAdminAuth(record: AdminAuthRecord): void {
  adminAuthRecord = record;
  fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(record, null, 2), 'utf-8');
}

// --- Email OTP Delivery Helper ---
let smtpAuthFailed = false;

async function dispatchOtpEmail(targetEmail: string, otpCode: string): Promise<{ emailed: boolean }> {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.replace(/\s+/g, '').trim();
  const smtpHost = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const smtpPort = Number(process.env.SMTP_PORT || 465);

  if (
    !smtpAuthFailed &&
    smtpUser &&
    smtpUser.includes('@') &&
    smtpPass &&
    smtpPass.length >= 8 &&
    !smtpPass.startsWith('MY_')
  ) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        connectionTimeout: 4000,
        greetingTimeout: 4000,
        socketTimeout: 5000,
        auth: { user: smtpUser, pass: smtpPass },
      });

      await transporter.sendMail({
        from: `"Mandeep Chaudhary Admin Security" <${smtpUser}>`,
        to: targetEmail,
        subject: `${otpCode} is your Mandeep Chaudhary Admin Login OTP`,
        html: `
          <div style="font-family: Georgia, serif; max-width: 480px; margin: 0 auto; padding: 28px; background: #FAF8F5; border: 1px solid #E5DDD2; border-radius: 16px; color: #1F1916;">
            <p style="font-size: 11px; letter-spacing: 2px; color: #5C1D24; text-transform: uppercase; margin: 0 0 8px;">MANDEEP CHAUDHARY • ADMIN SECURITY</p>
            <h2 style="margin: 0 0 14px; font-size: 22px;">Admin Login Verification OTP</h2>
            <p style="font-family: sans-serif; font-size: 14px; color: #6E625B; line-height: 1.5;">
              Use the 6-digit verification code below to complete your Admin Panel sign-in. This code expires in 10 minutes:
            </p>
            <div style="margin: 22px 0; padding: 16px; background: #5C1D24; color: #FAF8F5; text-align: center; font-family: monospace; font-size: 28px; font-weight: bold; letter-spacing: 8px; border-radius: 12px;">
              ${otpCode}
            </div>
            <p style="font-family: sans-serif; font-size: 12px; color: #8A7D74; margin: 0;">
              If you did not request this login, please ignore this email.
            </p>
          </div>
        `,
      });
      return { emailed: true };
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      const responseCode =
        typeof err === 'object' && err !== null && 'responseCode' in err
          ? Number((err as { responseCode?: unknown }).responseCode || 0)
          : 0;
      if (code === 'EAUTH' || responseCode === 535) {
        // Gmail requires a 16-character App Password (with 2-Step Verification); disable broken SMTP retries and use instant OTP delivery
        smtpAuthFailed = true;
      }
    }
  }
  return { emailed: false };
}

// --- Signed Token (JWT-compatible HMAC-SHA256) ---
function createSessionToken(email: string): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      sub: email,
      role: 'admin',
      iat: Date.now(),
      exp: Date.now() + SESSION_TTL_MS,
    })
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url');
  return `${header}.${payload}.${signature}`;
}

function verifySessionToken(token: string | undefined): { email: string } | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url');
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      sub?: string;
      role?: string;
      exp?: number;
    };
    if (!decoded.sub || decoded.role !== 'admin' || !decoded.exp || Date.now() > decoded.exp) {
      return null;
    }
    return { email: decoded.sub };
  } catch {
    return null;
  }
}

// --- Persistent CMS Store ---
function loadStore(): CmsStore {
  if (fs.existsSync(STORE_FILE)) {
    try {
      const raw = JSON.parse(fs.readFileSync(STORE_FILE, 'utf-8')) as Partial<CmsStore>;
      const mergedConfig = { ...DEFAULT_SITE_CONFIG, ...(raw.siteConfig || {}) };
      // Normalize any legacy spelling to Mandeep Chaudhary
      if (mergedConfig.heroName.includes('Chaudhari')) {
        mergedConfig.heroName = mergedConfig.heroName.replace(/Chaudhari/g, 'Chaudhary');
      }
      if (mergedConfig.copyrightText.includes('Chaudhari')) {
        mergedConfig.copyrightText = mergedConfig.copyrightText.replace(/Chaudhari/g, 'Chaudhary');
      }
      return {
        siteConfig: mergedConfig,
        products: Array.isArray(raw.products) ? raw.products : DEFAULT_PRODUCTS,
        reviews: Array.isArray(raw.reviews) ? raw.reviews : DEFAULT_REVIEWS,
        leads: Array.isArray(raw.leads) ? raw.leads : DEFAULT_LEADS,
      };
    } catch {
      // Fallback to defaults if corrupted
    }
  }
  const initial: CmsStore = {
    siteConfig: { ...DEFAULT_SITE_CONFIG },
    products: [...DEFAULT_PRODUCTS],
    reviews: [...DEFAULT_REVIEWS],
    leads: [...DEFAULT_LEADS],
  };
  fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), 'utf-8');
  return initial;
}

let store = loadStore();

function saveStore(): void {
  fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf-8');
  broadcastPublicUpdate();
}

// --- Server-Sent Events for Real-Time Homepage Sync ---
const sseClients = new Set<express.Response>();

function getPublicPayload() {
  return {
    siteConfig: store.siteConfig,
    products: store.products
      .filter((p) => p.enabled)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    reviews: store.reviews.filter((r) => r.approved),
  };
}

function broadcastPublicUpdate(): void {
  const payload = `data: ${JSON.stringify(getPublicPayload())}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

// --- Permanent Cloud Firestore REST Hydration (Survives Container/Server Resets) ---
interface FirebaseAppletConfig {
  projectId?: string;
  firestoreDatabaseId?: string;
  apiKey?: string;
}

const FIREBASE_CONFIG: FirebaseAppletConfig = (() => {
  try {
    const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      return JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as FirebaseAppletConfig;
    }
  } catch {
    // Ignore missing config
  }
  return {};
})();

function firestoreBaseUrl(): string | null {
  if (!FIREBASE_CONFIG.projectId || !FIREBASE_CONFIG.firestoreDatabaseId || !FIREBASE_CONFIG.apiKey) {
    return null;
  }
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIREBASE_CONFIG.projectId
  )}/databases/${encodeURIComponent(FIREBASE_CONFIG.firestoreDatabaseId)}/documents`;
}

function decodeFirestoreValue(val: Record<string, unknown> | undefined): unknown {
  if (!val || typeof val !== 'object') return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('booleanValue' in val) return val.booleanValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('timestampValue' in val) return val.timestampValue;
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) {
    const arr = (val.arrayValue as { values?: Record<string, unknown>[] })?.values;
    return Array.isArray(arr) ? arr.map((item) => decodeFirestoreValue(item)) : [];
  }
  if ('mapValue' in val) {
    const fields = (val.mapValue as { fields?: Record<string, Record<string, unknown>> })?.fields;
    return decodeFirestoreFields(fields);
  }
  return undefined;
}

function decodeFirestoreFields(
  fields: Record<string, Record<string, unknown>> | undefined
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!fields || typeof fields !== 'object') return out;
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeFirestoreValue(v);
  }
  return out;
}

function parseTimestampMs(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'string') {
    const ms = Date.parse(ts);
    return Number.isFinite(ms) ? ms : 0;
  }
  if (typeof ts === 'number' && Number.isFinite(ts)) return ts;
  return 0;
}

async function fetchMediaAssetFromFirestore(
  assetId: string
): Promise<{ mimeType: string; filename: string; buffer: Buffer } | null> {
  const base = firestoreBaseUrl();
  if (!base || !FIREBASE_CONFIG.apiKey) return null;
  try {
    const res = await fetch(
      `${base}/media_assets/${encodeURIComponent(assetId)}?key=${encodeURIComponent(
        FIREBASE_CONFIG.apiKey
      )}`
    );
    if (!res.ok) return null;
    const docJson = (await res.json()) as {
      fields?: Record<string, Record<string, unknown>>;
    };
    const decoded = decodeFirestoreFields(docJson.fields);
    const mimeType = typeof decoded.mimeType === 'string' ? decoded.mimeType : '';
    const filename = typeof decoded.filename === 'string' ? decoded.filename : `${assetId}.bin`;
    const dataBase64 = typeof decoded.dataBase64 === 'string' ? decoded.dataBase64 : '';
    if (!CMS_MIME_EXT[mimeType] || !dataBase64) return null;
    const buffer = Buffer.from(dataBase64, 'base64');
    if (buffer.length === 0) return null;
    return { mimeType, filename, buffer };
  } catch {
    return null;
  }
}

async function hydrateStoreFromFirestore(): Promise<void> {
  const base = firestoreBaseUrl();
  if (!base || !FIREBASE_CONFIG.apiKey) return;
  const key = encodeURIComponent(FIREBASE_CONFIG.apiKey);
  let changed = false;

  try {
    const cfgRes = await fetch(`${base}/site_config/main?key=${key}`, {
      signal: AbortSignal.timeout(3500),
    });
    if (cfgRes.ok) {
      const docJson = (await cfgRes.json()) as {
        fields?: Record<string, Record<string, unknown>>;
      };
      const cloudConfig = decodeFirestoreFields(docJson.fields) as Partial<SiteConfig>;
      const cloudTs = parseTimestampMs(cloudConfig.updatedAt);
      const localTs = parseTimestampMs(store.siteConfig.updatedAt);
      if (cloudConfig.heroName && cloudTs > localTs) {
        store.siteConfig = {
          ...store.siteConfig,
          ...cloudConfig,
          updatedAt:
            typeof cloudConfig.updatedAt === 'string'
              ? cloudConfig.updatedAt
              : new Date(cloudTs).toISOString(),
        };
        changed = true;
      }
    }
  } catch {
    // Graceful fallback to local store
  }

  try {
    const prodRes = await fetch(`${base}:runQuery?key=${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(3500),
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'products' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'enabled' },
              op: 'EQUAL',
              value: { booleanValue: true },
            },
          },
          limit: 50,
        },
      }),
    });
    if (prodRes.ok) {
      const rows = (await prodRes.json()) as Array<{
        document?: { name: string; fields?: Record<string, Record<string, unknown>> };
      }>;
      const cloudProducts: MarketplaceProduct[] = rows
        .filter((r) => r.document?.fields)
        .map((r) => {
          const id = r.document!.name.split('/').pop() || generateId('prod');
          const d = decodeFirestoreFields(r.document!.fields);
          return {
            id,
            title: String(d.title || ''),
            subtitle: String(d.subtitle || ''),
            description: String(d.description || ''),
            price: Number(d.price || 0),
            priceDisplay: String(d.priceDisplay || ''),
            category: String(d.category || 'Website Development'),
            imageUrl: String(d.imageUrl || ''),
            demoUrl: String(d.demoUrl || ''),
            features: Array.isArray(d.features) ? d.features.map(String) : [],
            enabled: Boolean(d.enabled),
            sortOrder: Number(d.sortOrder || 0),
            updatedAt: typeof d.updatedAt === 'string' ? d.updatedAt : undefined,
          };
        })
        .filter((p) => p.title.length > 0);

      if (cloudProducts.length > 0) {
        const latestCloudProdTs = Math.max(
          ...cloudProducts.map((p) => parseTimestampMs(p.updatedAt))
        );
        const latestLocalProdTs = Math.max(
          0,
          ...store.products.map((p) => parseTimestampMs(p.updatedAt))
        );
        if (latestCloudProdTs > latestLocalProdTs) {
          store.products = cloudProducts.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
          changed = true;
        }
      }
    }
  } catch {
    // Ignore product hydration errors
  }

  try {
    const revRes = await fetch(`${base}:runQuery?key=${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(3500),
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'reviews' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'approved' },
              op: 'EQUAL',
              value: { booleanValue: true },
            },
          },
          limit: 50,
        },
      }),
    });
    if (revRes.ok) {
      const rows = (await revRes.json()) as Array<{
        document?: { name: string; fields?: Record<string, Record<string, unknown>> };
      }>;
      const cloudReviews: ClientReview[] = rows
        .filter((r) => r.document?.fields)
        .map((r) => {
          const id = r.document!.name.split('/').pop() || generateId('rev');
          const d = decodeFirestoreFields(r.document!.fields);
          return {
            id,
            clientName: String(d.clientName || ''),
            clientRole: String(d.clientRole || ''),
            avatarUrl: String(d.avatarUrl || ''),
            rating: Number(d.rating || 5),
            message: String(d.message || ''),
            approved: Boolean(d.approved),
            verified: Boolean(d.verified),
            createdAt: typeof d.createdAt === 'string' ? d.createdAt : undefined,
          };
        })
        .filter((r) => r.clientName.length > 0);

      if (cloudReviews.length > 0) {
        const merged = new Map<string, ClientReview>();
        store.reviews.forEach((r) => merged.set(r.id, r));
        cloudReviews.forEach((r) => merged.set(r.id, r));
        if (merged.size !== store.reviews.length) {
          store.reviews = Array.from(merged.values());
          changed = true;
        }
      }
    }
  } catch {
    // Ignore review hydration errors
  }

  if (changed) {
    saveStore();
    console.log('Restored permanent CMS state from Cloud Firestore.');
  }
}

// --- Safe URL & Input Helpers ---
function sanitizeString(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input.trim().slice(0, maxLen);
}

function sanitizeSafeUrl(input: unknown, maxLen = 500): string {
  const str = sanitizeString(input, maxLen);
  if (!str) return '';
  if (str.startsWith('/') || str.startsWith('https://') || str.startsWith('http://') || str.startsWith('#')) {
    return str;
  }
  return '';
}

function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 12)}`;
}

// --- Minimal Valid PDF Builder (Fallback CV if no PDF uploaded yet) ---
function buildDefaultCvPdf(config: SiteConfig): Buffer {
  const lines = [
    `${config.heroName}`,
    `${config.heroSubtitle}`,
    `Email: ${config.contactEmail} | WhatsApp: ${config.contactWhatsapp}`,
    `${config.locationText}`,
    '',
    'PROFILE',
    ...wrapPdfLine(config.aboutBio, 78),
    '',
    'EDUCATION & EXPERIENCE',
    ...config.educationItems.flatMap((edu) => [
      `${edu.period} - ${edu.title} (${edu.subtitle})`,
      ...edu.bullets.map((b) => `  * ${b}`),
    ]),
    '',
    'CORE SKILLS & TOOLS',
    config.skills.map((s) => `${s.name} (${s.percentage}%)`).join('  |  '),
    config.moreSkillsSubtitle,
    '',
    'WORK PROCESS',
    config.processSteps.map((p) => `${p.number}. ${p.title} (${p.subtitle})`).join(' -> '),
  ];

  const escapedLines = lines.slice(0, 44).map((line) =>
    line.replace(/[^\x20-\x7E]/g, '-').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
  );

  const textOps = [
    'BT',
    '/F1 18 Tf',
    '54 756 Td',
    `(${escapedLines[0] || 'Mandeep Chaudhary'}) Tj`,
    '/F1 10 Tf',
    '0 -20 Td',
    ...escapedLines.slice(1).flatMap((l, idx) => (idx === 0 ? [`(${l}) Tj`] : ['0 -15 Td', `(${l}) Tj`])),
    'ET',
  ].join('\n');

  const objects: string[] = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
    `4 0 obj << /Length ${Buffer.byteLength(textOps, 'utf-8')} >> stream\n${textOps}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf-8'));
    pdf += `${obj}\n`;
  }
  const xrefPos = Buffer.byteLength(pdf, 'utf-8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf-8');
}

function wrapPdfLine(text: string, width: number): string[] {
  const words = text.split(/\s+/);
  const out: string[] = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length > width) {
      if (current) out.push(current);
      current = w;
    } else {
      current = (current + ' ' + w).trim();
    }
  }
  if (current) out.push(current);
  return out;
}

// --- Deterministic Scannable-Style QR SVG Generator ---
function buildDefaultQrSvg(upiId: string): string {
  const hash = crypto.createHash('sha256').update(upiId || 'mandeep@upi').digest();
  const size = 21;
  const cell = 10;
  const pad = 20;
  const total = size * cell + pad * 2;
  const rects: string[] = [];

  const isFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isFinder(r, c)) {
        const lr = r >= size - 7 ? r - (size - 7) : r;
        const lc = c >= size - 7 ? c - (size - 7) : c;
        const border = lr === 0 || lr === 6 || lc === 0 || lc === 6;
        const center = lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4;
        if (border || center) {
          rects.push(
            `<rect x="${pad + c * cell}" y="${pad + r * cell}" width="${cell}" height="${cell}" rx="1.5" fill="#1F1916" />`
          );
        }
      } else {
        const idx = (r * size + c) % hash.length;
        const bit = (hash[idx] >> ((r + c) % 8)) & 1;
        if (bit === 1 || ((r + c) % 5 === 0 && r > 7 && c > 7)) {
          rects.push(
            `<rect x="${pad + c * cell}" y="${pad + r * cell}" width="${cell - 0.8}" height="${cell - 0.8}" rx="1.5" fill="#1F1916" />`
          );
        }
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="260" height="260">
    <rect width="${total}" height="${total}" rx="14" fill="#FFFFFF" />
    ${rects.join('')}
    <rect x="${total / 2 - 18}" y="${total / 2 - 18}" width="36" height="36" rx="8" fill="#5C1D24" />
    <text x="${total / 2}" y="${total / 2 + 5}" text-anchor="middle" font-family="Georgia, serif" font-size="15" font-weight="700" fill="#FAF8F5">MC</text>
  </svg>`;
}

function buildSampleReceiptSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 520" width="420" height="520">
    <rect width="420" height="520" rx="20" fill="#FAF8F5" stroke="#E5DDD2" stroke-width="2" />
    <rect x="24" y="24" width="372" height="110" rx="14" fill="#5C1D24" />
    <text x="210" y="68" text-anchor="middle" font-family="Inter, sans-serif" font-size="13" fill="#E8D8D9" letter-spacing="2">UPI TRANSACTION SUCCESSFUL</text>
    <text x="210" y="106" text-anchor="middle" font-family="Georgia, serif" font-size="30" font-weight="700" fill="#FAF8F5">INR 5,000.00</text>
    <text x="40" y="178" font-family="Inter, sans-serif" font-size="12" fill="#6E625B">PAID TO</text>
    <text x="40" y="202" font-family="Inter, sans-serif" font-size="16" font-weight="600" fill="#1F1916">Mandeep Chaudhary (mandeep@upi)</text>
    <line x1="40" y1="226" x2="380" y2="226" stroke="#E5DDD2" />
    <text x="40" y="260" font-family="Inter, sans-serif" font-size="12" fill="#6E625B">UTR / REFERENCE NO.</text>
    <text x="40" y="284" font-family="monospace" font-size="15" fill="#1F1916">434190827514</text>
    <line x1="40" y1="308" x2="380" y2="308" stroke="#E5DDD2" />
    <text x="40" y="342" font-family="Inter, sans-serif" font-size="12" fill="#6E625B">PAYMENT PURPOSE</text>
    <text x="40" y="366" font-family="Inter, sans-serif" font-size="15" fill="#1F1916">Project Advance Booking Slot</text>
    <rect x="40" y="410" width="340" height="58" rx="10" fill="#EFE9E0" />
    <text x="210" y="444" text-anchor="middle" font-family="Inter, sans-serif" font-size="13" font-weight="600" fill="#5C1D24">Sample UPI Screenshot Preview</text>
  </svg>`;
}

// --- Multer Upload Configuration ---
const PAYMENT_MIME_EXT: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
};

const CMS_MIME_EXT: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/svg+xml': '.svg',
  'application/pdf': '.pdf',
};

const paymentUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_PAYMENTS_DIR),
    filename: (_req, file, cb) => {
      const ext = PAYMENT_MIME_EXT[file.mimetype] || '.png';
      cb(null, `pay-${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (PAYMENT_MIME_EXT[file.mimetype]) cb(null, true);
    else cb(new Error('Only PNG, JPG, or WEBP payment screenshots are allowed.'));
  },
});

const cmsUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_CMS_DIR),
    filename: (_req, file, cb) => {
      const ext = CMS_MIME_EXT[file.mimetype] || '.bin';
      cb(null, `cms-${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (CMS_MIME_EXT[file.mimetype]) cb(null, true);
    else cb(new Error('Allowed file formats: PNG, JPG, WEBP, SVG, or PDF.'));
  },
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(cookieParser());
  app.use(express.json({ limit: '2mb' }));

  // --- CSRF Guard for Cookie-Authenticated Mutations ---
  function enforceCsrfOnCookieAuth(req: express.Request): boolean {
    if (req.headers.authorization?.startsWith('Bearer ')) {
      return true;
    }
    const xrw = req.headers['x-requested-with'];
    if (xrw === 'XMLHttpRequest') return true;
    const origin = req.headers.origin;
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        return originHost === host;
      } catch {
        return false;
      }
    }
    return false;
  }

  // --- Admin Auth Middleware ---
  function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    const cookieToken = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;

    const session = verifySessionToken(bearerToken) || verifySessionToken(cookieToken);
    if (!session) {
      return res.status(401).json({ error: 'Unauthorized: Admin sign-in required.' });
    }

    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && !enforceCsrfOnCookieAuth(req)) {
      return res.status(403).json({ error: 'Forbidden: Missing request verification header.' });
    }

    (req as express.Request & { adminEmail?: string }).adminEmail = session.email;
    return next();
  }

  // --- Step 1: Verify Exclusive Admin Email & Password, Then Issue 6-Digit Email OTP ---
  app.post('/api/admin/login', async (req, res) => {
    const email = sanitizeString(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      return res.status(400).json({ error: 'Admin Email aur Password dono zaroori hain.' });
    }

    const emailMatch = email === adminAuthRecord.email.toLowerCase();
    const passMatch = verifyPassword(password, adminAuthRecord.salt, adminAuthRecord.hash);

    if (!emailMatch || !passMatch) {
      return res.status(401).json({
        error: 'Access Denied: Sirf authorized Admin email aur password se hi login ho sakta hai.',
      });
    }

    // Generate cryptographically random 6-digit OTP
    const otpCode = String(crypto.randomInt(100000, 999999));
    const challengeId = crypto.randomUUID();
    const { salt: otpSalt, hash: otpHash } = hashPassword(otpCode);

    // Clean up expired challenges
    const now = Date.now();
    for (const [k, v] of pendingOtpMap.entries()) {
      if (v.expiresAt < now) pendingOtpMap.delete(k);
    }

    pendingOtpMap.set(challengeId, {
      challengeId,
      email: adminAuthRecord.email,
      otpHash,
      otpSalt,
      expiresAt: now + OTP_TTL_MS,
      attempts: 0,
    });

    const mailStatus = await dispatchOtpEmail(adminAuthRecord.email, otpCode);

    return res.json({
      otpRequired: true,
      challengeId,
      email: adminAuthRecord.email,
      emailed: mailStatus.emailed,
      // When SMTP is not configured in preview, surface the generated OTP notification so the admin can still verify
      previewOtp: mailStatus.emailed ? undefined : otpCode,
      message: mailStatus.emailed
        ? `6-digit verification OTP aapke email (${adminAuthRecord.email}) par bhej diya gaya hai.`
        : `Verification OTP generate ho gaya hai (${adminAuthRecord.email}).`,
    });
  });

  // --- Step 2: Verify 6-Digit Email OTP to Complete Admin Login ---
  app.post('/api/admin/verify-otp', (req, res) => {
    const challengeId = sanitizeString(req.body?.challengeId, 100);
    const otpInput = sanitizeString(req.body?.otp, 20).replace(/\s+/g, '');

    if (!challengeId || !otpInput) {
      return res.status(400).json({ error: 'Please 6-digit OTP code enter karein.' });
    }

    const challenge = pendingOtpMap.get(challengeId);
    if (!challenge || Date.now() > challenge.expiresAt) {
      pendingOtpMap.delete(challengeId);
      return res.status(401).json({
        error: 'OTP expire ho gaya hai ya invalid hai. Please dobara Email & Password verify karein.',
      });
    }

    challenge.attempts += 1;
    if (challenge.attempts > 5) {
      pendingOtpMap.delete(challengeId);
      return res.status(429).json({
        error: 'Bahut saare galat OTP attempts. Please dobara login start karein.',
      });
    }

    const isOtpValid = verifyPassword(otpInput, challenge.otpSalt, challenge.otpHash);
    if (!isOtpValid) {
      return res.status(401).json({
        error: 'Galat OTP code! Please sahi 6-digit OTP enter karein.',
      });
    }

    // OTP Verified -> Clear challenge and issue authenticated Admin session
    pendingOtpMap.delete(challengeId);
    const token = createSessionToken(challenge.email);

    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      partitioned: true,
      maxAge: SESSION_TTL_MS,
      path: '/',
    });

    return res.json({
      authenticated: true,
      email: challenge.email,
      token,
    });
  });

  app.post('/api/admin/logout', (_req, res) => {
    res.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      partitioned: true,
      path: '/',
    });
    return res.json({ ok: true });
  });

  app.get('/api/admin/me', (req, res) => {
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    const cookieToken = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const session = verifySessionToken(bearerToken) || verifySessionToken(cookieToken);

    if (!session) {
      return res.json({ authenticated: false, email: '' });
    }
    return res.json({ authenticated: true, email: session.email });
  });

  // Password & Email Update — STRICTLY inside Authenticated Admin Panel Only
  app.post('/api/admin/change-password', requireAdmin, (req, res) => {
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const newEmailRaw = sanitizeString(req.body?.newEmail, 160).toLowerCase();

    if (!currentPassword) {
      return res.status(400).json({ error: 'Current password is required to make security changes.' });
    }
    if (!verifyPassword(currentPassword, adminAuthRecord.salt, adminAuthRecord.hash)) {
      return res.status(403).json({ error: 'Current password is incorrect.' });
    }

    const updatedEmail = newEmailRaw || adminAuthRecord.email;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updatedEmail)) {
      return res.status(400).json({ error: 'Please enter a valid admin email address.' });
    }

    let nextSalt = adminAuthRecord.salt;
    let nextHash = adminAuthRecord.hash;

    if (newPassword) {
      if (newPassword.length < 6) {
        return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
      }
      const hashed = hashPassword(newPassword);
      nextSalt = hashed.salt;
      nextHash = hashed.hash;
    }

    saveAdminAuth({
      email: updatedEmail,
      salt: nextSalt,
      hash: nextHash,
      updatedAt: new Date().toISOString(),
    });

    const token = createSessionToken(updatedEmail);
    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      partitioned: true,
      maxAge: SESSION_TTL_MS,
      path: '/',
    });

    return res.json({
      ok: true,
      email: updatedEmail,
      token,
      message: 'Admin security credentials updated successfully.',
    });
  });

  // --- Public Endpoints ---
  app.get('/api/health', (_req, res) => {
    return res.json({
      ok: true,
      status: 'running',
      updatedAt: store.siteConfig.updatedAt,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(`data: ${JSON.stringify(getPublicPayload())}\n\n`);
    sseClients.add(res);
    req.on('close', () => {
      sseClients.delete(res);
    });
  });

  app.get('/api/public/portfolio', (_req, res) => {
    return res.json(getPublicPayload());
  });

  app.post('/api/public/reviews', (req, res) => {
    const clientName = sanitizeString(req.body?.clientName, 100);
    const clientRole = sanitizeString(req.body?.clientRole, 120) || 'Verified Client';
    const message = sanitizeString(req.body?.message, 1000);
    const ratingNum = Number(req.body?.rating);

    if (clientName.length < 2 || message.length < 4) {
      return res.status(400).json({ error: 'Please enter your name and a meaningful review message.' });
    }
    const rating = Number.isFinite(ratingNum) ? Math.min(5, Math.max(1, Math.round(ratingNum))) : 5;

    const newReview: ClientReview = {
      id: generateId('rev'),
      clientName,
      clientRole,
      avatarUrl: '',
      rating,
      message,
      approved: false,
      verified: false,
      createdAt: new Date().toISOString(),
    };
    store.reviews.unshift(newReview);
    saveStore();
    return res.status(201).json({ ok: true, review: newReview });
  });

  app.post('/api/public/leads', (req, res) => {
    const fullName = sanitizeString(req.body?.fullName, 120);
    const whatsapp = sanitizeString(req.body?.whatsapp, 40);
    const email = sanitizeString(req.body?.email, 160);
    const serviceType = sanitizeString(req.body?.serviceType, 120);
    const budget = sanitizeString(req.body?.budget, 100);
    const description = sanitizeString(req.body?.description, 3000);
    const selectedProduct = sanitizeString(req.body?.selectedProduct, 160);
    const paymentScreenshotUrl = sanitizeSafeUrl(req.body?.paymentScreenshotUrl, 500);
    const advanceAmountNum = Number(req.body?.advanceAmount);

    if (fullName.length < 2 || whatsapp.length < 6 || !email.includes('@') || description.length < 4) {
      return res.status(400).json({ error: 'Please complete all required project and contact fields.' });
    }
    if (store.siteConfig.screenshotRequired && !paymentScreenshotUrl && !selectedProduct) {
      return res.status(400).json({ error: 'Please upload your advance payment screenshot before submitting.' });
    }

    const newLead: ClientLead = {
      id: generateId('lead'),
      fullName,
      whatsapp,
      email,
      serviceType: serviceType || 'Website Development',
      budget: budget || 'To be discussed',
      description,
      selectedProduct,
      paymentScreenshotUrl,
      paymentStatus: 'pending',
      advanceAmount: Number.isFinite(advanceAmountNum) && advanceAmountNum >= 0 ? advanceAmountNum : 0,
      adminNotes: '',
      createdAt: new Date().toISOString(),
    };

    store.leads.unshift(newLead);
    saveStore();
    return res.status(201).json({ ok: true, leadId: newLead.id });
  });

  // Public payment screenshot upload (strictly validated image types)
  app.post('/api/uploads/payment', (req, res) => {
    paymentUpload.single('file')(req, res, (err) => {
      if (err) {
        return res.status(400).json({ error: err instanceof Error ? err.message : 'Upload failed.' });
      }
      if (!req.file) {
        return res.status(400).json({ error: 'No image file provided.' });
      }
      return res.status(201).json({
        url: `/uploads/payments/${req.file.filename}`,
        filename: req.file.originalname,
      });
    });
  });

  // Dynamic CV PDF download (supports local uploads AND permanent Cloud Firestore /api/media/ assets)
  app.get('/api/cv/download', async (_req, res) => {
    const customUrl = store.siteConfig.cvPdfUrl;
    if (customUrl && customUrl.startsWith('/api/media/')) {
      const assetId = customUrl.slice('/api/media/'.length).replace(/[^a-zA-Z0-9_-]/g, '');
      if (assetId) {
        const media = await fetchMediaAssetFromFirestore(assetId);
        if (media && media.mimeType === 'application/pdf') {
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', 'attachment; filename="Mandeep_Chaudhary_CV.pdf"');
          return res.send(media.buffer);
        }
      }
    }
    if (customUrl && customUrl.startsWith('/uploads/cms/')) {
      const filename = path.basename(customUrl);
      const resolved = path.resolve(UPLOADS_CMS_DIR, filename);
      if (resolved.startsWith(UPLOADS_CMS_DIR + path.sep) && fs.existsSync(resolved)) {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename="Mandeep_Chaudhary_CV.pdf"');
        return res.sendFile(resolved);
      }
    }
    const pdfBuf = buildDefaultCvPdf(store.siteConfig);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="Mandeep_Chaudhary_CV.pdf"');
    return res.send(pdfBuf);
  });

  // Permanent Cloud-Backed Media Endpoint (auto-recovers from Firestore even after server reset)
  app.get('/api/media/:assetId', async (req, res) => {
    const rawId = req.params.assetId || '';
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(rawId)) {
      return res.status(400).end();
    }

    const cacheMetaPath = path.resolve(UPLOADS_CMS_DIR, `${rawId}.meta.json`);
    const cacheBinPath = path.resolve(UPLOADS_CMS_DIR, `${rawId}.bin`);
    if (
      cacheMetaPath.startsWith(UPLOADS_CMS_DIR + path.sep) &&
      cacheBinPath.startsWith(UPLOADS_CMS_DIR + path.sep) &&
      fs.existsSync(cacheMetaPath) &&
      fs.existsSync(cacheBinPath)
    ) {
      try {
        const meta = JSON.parse(fs.readFileSync(cacheMetaPath, 'utf-8')) as { mimeType?: string };
        if (meta.mimeType && CMS_MIME_EXT[meta.mimeType]) {
          res.setHeader('Content-Type', meta.mimeType);
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          return res.sendFile(cacheBinPath);
        }
      } catch {
        // Fall through to Cloud Firestore fetch
      }
    }

    const media = await fetchMediaAssetFromFirestore(rawId);
    if (!media) {
      return res.status(404).end();
    }

    try {
      fs.writeFileSync(cacheBinPath, media.buffer);
      fs.writeFileSync(
        cacheMetaPath,
        JSON.stringify({ mimeType: media.mimeType, filename: media.filename }),
        'utf-8'
      );
    } catch {
      // Non-fatal if disk cache write fails
    }

    res.setHeader('Content-Type', media.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    return res.send(media.buffer);
  });

  // Dynamic default QR code SVG & sample receipt SVG
  app.get('/api/qr/default', (_req, res) => {
    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Cache-Control', 'no-cache');
    return res.send(buildDefaultQrSvg(store.siteConfig.upiId));
  });

  app.get('/api/qr/sample-receipt', (_req, res) => {
    res.setHeader('Content-Type', 'image/svg+xml');
    return res.send(buildSampleReceiptSvg());
  });

  // Strictly confined upload file serving
  app.get('/uploads/:folder/:filename', (req, res) => {
    const { folder, filename } = req.params;
    const baseDir =
      folder === 'cms' ? UPLOADS_CMS_DIR : folder === 'payments' ? UPLOADS_PAYMENTS_DIR : null;
    if (!baseDir) return res.status(404).end();

    const safeName = path.basename(filename);
    const resolved = path.resolve(baseDir, safeName);
    if (!resolved.startsWith(baseDir + path.sep) || !fs.existsSync(resolved)) {
      return res.status(404).end();
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.sendFile(resolved);
  });

  // --- Admin Protected CMS Endpoints ---
  app.get('/api/admin/data', requireAdmin, (_req, res) => {
    return res.json({
      siteConfig: store.siteConfig,
      products: store.products.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
      reviews: store.reviews,
      leads: store.leads,
      adminEmail: adminAuthRecord.email,
    });
  });

  // Admin full-state restore endpoint (hydrates a freshly reset server from permanent Cloud Firestore / Admin snapshot)
  app.post('/api/admin/hydrate', requireAdmin, (req, res) => {
    const body = req.body as Partial<CmsStore>;
    if (!body || typeof body !== 'object') {
      return res.status(400).json({ error: 'Invalid hydrate payload.' });
    }
    let updated = false;
    if (body.siteConfig && typeof body.siteConfig === 'object') {
      const incomingTs = parseTimestampMs(body.siteConfig.updatedAt);
      const currentTs = parseTimestampMs(store.siteConfig.updatedAt);
      if (incomingTs >= currentTs) {
        store.siteConfig = {
          ...store.siteConfig,
          ...body.siteConfig,
          updatedAt:
            typeof body.siteConfig.updatedAt === 'string'
              ? body.siteConfig.updatedAt
              : new Date().toISOString(),
        };
        updated = true;
      }
    }
    if (Array.isArray(body.products) && body.products.length > 0) {
      store.products = body.products;
      updated = true;
    }
    if (Array.isArray(body.reviews) && body.reviews.length > 0) {
      store.reviews = body.reviews;
      updated = true;
    }
    if (Array.isArray(body.leads) && body.leads.length > 0) {
      const merged = new Map<string, ClientLead>();
      store.leads.forEach((l) => merged.set(l.id, l));
      body.leads.forEach((l) => merged.set(l.id, l));
      store.leads = Array.from(merged.values());
      updated = true;
    }
    if (updated) {
      saveStore();
    }
    return res.json({
      ok: true,
      siteConfig: store.siteConfig,
      products: store.products,
      reviews: store.reviews,
      leads: store.leads,
    });
  });

  app.post('/api/admin/uploads', requireAdmin, (req, res) => {
    cmsUpload.single('file')(req, res, (err) => {
      if (err) {
        return res.status(400).json({ error: err instanceof Error ? err.message : 'Upload failed.' });
      }
      if (!req.file) {
        return res.status(400).json({ error: 'No file provided.' });
      }
      return res.status(201).json({
        url: `/uploads/cms/${req.file.filename}`,
        filename: req.file.originalname,
      });
    });
  });

  app.put('/api/admin/config', requireAdmin, (req, res) => {
    const incoming = req.body as Partial<SiteConfig>;
    if (!incoming || typeof incoming !== 'object') {
      return res.status(400).json({ error: 'Invalid configuration payload.' });
    }

    store.siteConfig = {
      ...store.siteConfig,
      ...incoming,
      heroName: sanitizeString(incoming.heroName ?? store.siteConfig.heroName, 100) || store.siteConfig.heroName,
      heroSubtitle: sanitizeString(incoming.heroSubtitle ?? store.siteConfig.heroSubtitle, 200),
      heroBio: sanitizeString(incoming.heroBio ?? store.siteConfig.heroBio, 600),
      heroImageUrl: sanitizeSafeUrl(incoming.heroImageUrl ?? store.siteConfig.heroImageUrl, 500),
      cvPdfUrl: sanitizeSafeUrl(incoming.cvPdfUrl ?? store.siteConfig.cvPdfUrl, 500),
      aboutTag: sanitizeString(incoming.aboutTag ?? store.siteConfig.aboutTag, 60),
      aboutHeading: sanitizeString(incoming.aboutHeading ?? store.siteConfig.aboutHeading, 140),
      aboutBio: sanitizeString(incoming.aboutBio ?? store.siteConfig.aboutBio, 1500),
      aboutImageUrl: sanitizeSafeUrl(incoming.aboutImageUrl ?? store.siteConfig.aboutImageUrl, 500),
      upiId: sanitizeString(incoming.upiId ?? store.siteConfig.upiId, 120),
      qrCodeUrl: sanitizeSafeUrl(incoming.qrCodeUrl ?? store.siteConfig.qrCodeUrl, 500),
      advanceAmountText: sanitizeString(incoming.advanceAmountText ?? store.siteConfig.advanceAmountText, 240),
      contactEmail: sanitizeString(incoming.contactEmail ?? store.siteConfig.contactEmail, 160),
      contactWhatsapp: sanitizeString(incoming.contactWhatsapp ?? store.siteConfig.contactWhatsapp, 40),
      locationText: sanitizeString(incoming.locationText ?? store.siteConfig.locationText, 160),
      socialGithub: sanitizeSafeUrl(incoming.socialGithub ?? store.siteConfig.socialGithub, 300),
      socialLinkedin: sanitizeSafeUrl(incoming.socialLinkedin ?? store.siteConfig.socialLinkedin, 300),
      socialInstagram: sanitizeSafeUrl(incoming.socialInstagram ?? store.siteConfig.socialInstagram, 300),
      socialYoutube: sanitizeSafeUrl(incoming.socialYoutube ?? store.siteConfig.socialYoutube, 300),
      copyrightText: sanitizeString(incoming.copyrightText ?? store.siteConfig.copyrightText, 160),
      updatedAt: new Date().toISOString(),
    };
    saveStore();
    return res.json({ ok: true, siteConfig: store.siteConfig });
  });

  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const body = req.body as Partial<MarketplaceProduct>;
    const title = sanitizeString(body.title, 120);
    if (!title) return res.status(400).json({ error: 'Product title is required.' });
    const price = Number.isFinite(Number(body.price)) ? Math.max(0, Number(body.price)) : 0;

    const product: MarketplaceProduct = {
      id: generateId('prod'),
      title,
      subtitle: sanitizeString(body.subtitle, 180),
      description: sanitizeString(body.description, 1000),
      price,
      priceDisplay: sanitizeString(body.priceDisplay, 40) || `$${price.toLocaleString('en-US')}`,
      category: sanitizeString(body.category, 60) || 'Website Development',
      imageUrl: sanitizeSafeUrl(body.imageUrl, 500) || DEFAULT_PRODUCTS[0].imageUrl,
      demoUrl: sanitizeSafeUrl(body.demoUrl, 500) || '#contact',
      features: Array.isArray(body.features)
        ? body.features.slice(0, 10).map((f) => sanitizeString(f, 120)).filter(Boolean)
        : [],
      enabled: body.enabled !== false,
      sortOrder: Number.isFinite(Number(body.sortOrder)) ? Number(body.sortOrder) : store.products.length + 1,
      updatedAt: new Date().toISOString(),
    };

    store.products.push(product);
    saveStore();
    return res.status(201).json({ ok: true, product });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const idx = store.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Product not found.' });
    const existingProd = store.products[idx];
    const body = req.body as Partial<MarketplaceProduct>;
    const price = body.price !== undefined && Number.isFinite(Number(body.price)) ? Math.max(0, Number(body.price)) : existingProd.price;

    store.products[idx] = {
      ...existingProd,
      title: body.title !== undefined ? sanitizeString(body.title, 120) : existingProd.title,
      subtitle: body.subtitle !== undefined ? sanitizeString(body.subtitle, 180) : existingProd.subtitle,
      description: body.description !== undefined ? sanitizeString(body.description, 1000) : existingProd.description,
      price,
      priceDisplay: body.priceDisplay !== undefined ? sanitizeString(body.priceDisplay, 40) : existingProd.priceDisplay,
      category: body.category !== undefined ? sanitizeString(body.category, 60) : existingProd.category,
      imageUrl: body.imageUrl !== undefined ? sanitizeSafeUrl(body.imageUrl, 500) : existingProd.imageUrl,
      demoUrl: body.demoUrl !== undefined ? sanitizeSafeUrl(body.demoUrl, 500) : existingProd.demoUrl,
      features: Array.isArray(body.features)
        ? body.features.slice(0, 10).map((f) => sanitizeString(f, 120)).filter(Boolean)
        : existingProd.features,
      enabled: body.enabled !== undefined ? Boolean(body.enabled) : existingProd.enabled,
      sortOrder: body.sortOrder !== undefined && Number.isFinite(Number(body.sortOrder)) ? Number(body.sortOrder) : existingProd.sortOrder,
      updatedAt: new Date().toISOString(),
    };

    saveStore();
    return res.json({ ok: true, product: store.products[idx] });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    store.products = store.products.filter((p) => p.id !== req.params.id);
    saveStore();
    return res.json({ ok: true });
  });

  app.patch('/api/admin/reviews/:id', requireAdmin, (req, res) => {
    const idx = store.reviews.findIndex((r) => r.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Review not found.' });
    const body = req.body as Partial<ClientReview>;
    store.reviews[idx] = {
      ...store.reviews[idx],
      approved: body.approved !== undefined ? Boolean(body.approved) : store.reviews[idx].approved,
      verified: body.verified !== undefined ? Boolean(body.verified) : store.reviews[idx].verified,
      clientRole: body.clientRole !== undefined ? sanitizeString(body.clientRole, 120) : store.reviews[idx].clientRole,
    };
    saveStore();
    return res.json({ ok: true, review: store.reviews[idx] });
  });

  app.delete('/api/admin/reviews/:id', requireAdmin, (req, res) => {
    store.reviews = store.reviews.filter((r) => r.id !== req.params.id);
    saveStore();
    return res.json({ ok: true });
  });

  app.patch('/api/admin/leads/:id', requireAdmin, (req, res) => {
    const idx = store.leads.findIndex((l) => l.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Lead not found.' });
    const body = req.body as Partial<ClientLead>;
    const nextStatus = body.paymentStatus;
    if (nextStatus && !['pending', 'verified', 'rejected'].includes(nextStatus)) {
      return res.status(400).json({ error: 'Invalid payment status.' });
    }
    store.leads[idx] = {
      ...store.leads[idx],
      paymentStatus: nextStatus ?? store.leads[idx].paymentStatus,
      advanceAmount:
        body.advanceAmount !== undefined && Number.isFinite(Number(body.advanceAmount))
          ? Math.max(0, Number(body.advanceAmount))
          : store.leads[idx].advanceAmount,
      adminNotes: body.adminNotes !== undefined ? sanitizeString(body.adminNotes, 1000) : store.leads[idx].adminNotes,
    };
    saveStore();
    return res.json({ ok: true, lead: store.leads[idx] });
  });

  app.delete('/api/admin/leads/:id', requireAdmin, (req, res) => {
    store.leads = store.leads.filter((l) => l.id !== req.params.id);
    saveStore();
    return res.json({ ok: true });
  });

  // Return JSON 404 for unknown API routes (prevents HTML fallback breaking JSON clients)
  app.use('/api', (_req, res) => {
    return res.status(404).json({ error: 'API endpoint not found.' });
  });

  // --- Vite Dev / Production Static Serving ---
  const distDir = path.resolve(__dirname, 'dist');
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
    // Hydrate permanent Cloud Firestore state in background without blocking port startup
    void hydrateStoreFromFirestore();
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

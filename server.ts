import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
const PORT = 3000;

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), payment=()');
  next();
});

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// ==========================================
// SECURITY HELPERS: Escaping, Validation, Rate Limiting
// ==========================================
function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHttpUrl(rawUrl: unknown): string {
  try {
    const parsed = new URL(String(rawUrl ?? ''));
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    // invalid URL
  }
  return '';
}

function isValidEmail(email: unknown): boolean {
  if (typeof email !== 'string') return false;
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 254) return false;
  return /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/.test(trimmed);
}

function isValidPhoneDigits(phone: string): boolean {
  return /^\d{8,15}$/.test(phone);
}

function isValidOtpCode(code: unknown): boolean {
  return typeof code === 'string' && /^\d{6}$/.test(code.trim());
}

function isValidOperationName(name: unknown): boolean {
  return typeof name === 'string' && name.length >= 3 && name.length <= 200 && /^[a-zA-Z0-9/_-]+$/.test(name);
}

function getClientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function createRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const key = `${req.path}:${getClientIp(req)}`;
    const now = Date.now();
    const existing = buckets.get(key);
    if (!existing || now > existing.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (existing.count >= maxRequests) {
      const retrySec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retrySec));
      return res.status(429).json({
        success: false,
        error: `Terlalu banyak permintaan. Coba lagi dalam ${retrySec} detik.`,
      });
    }
    existing.count += 1;
    return next();
  };
}

const aiRateLimiter = createRateLimiter(30, 10 * 60 * 1000);
const videoRateLimiter = createRateLimiter(10, 10 * 60 * 1000);
const otpRateLimiter = createRateLimiter(8, 10 * 60 * 1000);
const otpVerifyRateLimiter = createRateLimiter(10, 10 * 60 * 1000);
const adminAuthRateLimiter = createRateLimiter(10, 15 * 60 * 1000);
const smtpTestRateLimiter = createRateLimiter(5, 10 * 60 * 1000);

// ==========================================
// SERVER-SIDE SUPER ADMIN AUTH (Bearer Token in Memory)
// ==========================================
const ADMIN_SESSION_TTL_MS = 30 * 60 * 1000;
const adminSessions = new Map<string, { expiresAt: number }>();
let claimedAdminPinHash: string | null = null; // scrypt "salt:hash" when env SUPERADMIN_PIN is unset

function hashWithScrypt(secret: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyWithScrypt(secret: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(secret, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function isAdminPinConfigured(): boolean {
  return Boolean((process.env.SUPERADMIN_PIN || '').trim() || claimedAdminPinHash);
}

function verifyAdminPin(pin: string): boolean {
  const envPin = (process.env.SUPERADMIN_PIN || '').trim();
  if (envPin) {
    return timingSafeCompareStrings(pin, envPin);
  }
  if (claimedAdminPinHash) {
    return verifyWithScrypt(pin, claimedAdminPinHash);
  }
  return false;
}

function createAdminSession(): { token: string; expiresAt: number } {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + ADMIN_SESSION_TTL_MS;
  adminSessions.set(token, { expiresAt });
  return { token, expiresAt };
}

function getValidAdminToken(req: express.Request): string | null {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  const session = adminSessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    adminSessions.delete(token);
    return null;
  }
  return token;
}

// ==========================================
// SERVER-SIDE OTP STORE (Hashed, TTL 10 min, max 5 attempts)
// ==========================================
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const otpStore = new Map<string, { codeHash: string; expiresAt: number; attempts: number }>();

function storeServerOtp(identifier: string, code: string): void {
  const key = identifier.trim().toLowerCase();
  const codeHash = crypto.createHash('sha256').update(`${key}:${code.trim()}`).digest('hex');
  otpStore.set(key, {
    codeHash,
    expiresAt: Date.now() + OTP_TTL_MS,
    attempts: 0,
  });
}

function verifyServerOtp(identifier: string, code: string): { ok: boolean; error?: string } {
  const key = identifier.trim().toLowerCase();
  const record = otpStore.get(key);
  if (!record) {
    return { ok: false, error: 'Kode verifikasi tidak ditemukan atau sudah digunakan.' };
  }
  if (Date.now() > record.expiresAt) {
    otpStore.delete(key);
    return { ok: false, error: 'Kode verifikasi sudah kadaluarsa. Silakan minta kode baru.' };
  }
  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    otpStore.delete(key);
    return { ok: false, error: 'Terlalu banyak percobaan salah. Silakan minta kode baru.' };
  }
  const expectedHash = crypto.createHash('sha256').update(`${key}:${code.trim()}`).digest('hex');
  const bufA = Buffer.from(record.codeHash, 'hex');
  const bufB = Buffer.from(expectedHash, 'hex');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    record.attempts += 1;
    return { ok: false, error: 'Kode verifikasi tidak sesuai.' };
  }
  otpStore.delete(key);
  return { ok: true };
}

// Helper fallback SKU generator
function generateFallbackSku(name: string, category: string = 'Umum', existingSkus: string[] = []): {
  sku: string;
  alternatives: string[];
  reason: string;
} {
  const catMap: Record<string, string> = {
    makanan: 'MKN',
    minuman: 'MNM',
    snack: 'SNK',
    sembako: 'SBK',
    dessert: 'DST',
    elektronik: 'ELK',
    pakaian: 'BJU',
    atk: 'ATK',
    jasa: 'JSA',
  };

  const catKey = category.toLowerCase().trim();
  const catCode =
    catMap[catKey] ||
    category
      .replace(/[^a-zA-Z]/g, '')
      .slice(0, 3)
      .toUpperCase() ||
    'PRD';

  const cleanName = name.replace(/[^a-zA-Z0-9\s]/g, '').trim();
  const words = cleanName.split(/\s+/).filter(Boolean);

  let nameCode = '';
  if (words.length >= 3) {
    nameCode = words.map((w) => w[0].toUpperCase()).slice(0, 3).join('');
  } else if (words.length === 2) {
    nameCode = (words[0].slice(0, 2) + words[1].slice(0, 2)).toUpperCase();
  } else if (words.length === 1 && words[0].length >= 3) {
    nameCode = words[0].slice(0, 3).toUpperCase();
  } else {
    nameCode = (cleanName.slice(0, 3) || 'ITM').toUpperCase();
  }

  const findUnique = (base: string): string => {
    for (let i = 1; i <= 99; i++) {
      const numStr = i < 10 ? `0${i}` : `${i}`;
      const candidate = `${catCode}-${base}-${numStr}`;
      if (!existingSkus.includes(candidate)) {
        return candidate;
      }
    }
    const rand = Math.floor(100 + Math.random() * 900);
    return `${catCode}-${base}-${rand}`;
  };

  const primarySku = findUnique(nameCode);
  const alt1 = findUnique(nameCode + 'X');
  const alt2 = `${catCode}-${cleanName.slice(0, 4).toUpperCase() || 'PROD'}-${Math.floor(10 + Math.random() * 90)}`;

  return {
    sku: primarySku,
    alternatives: [alt1, alt2].filter((s) => s !== primarySku),
    reason: `Dihasilkan otomatis berdasarkan kategori [${category}] dan nama [${name}].`,
  };
}

// Lazy Gemini Client
let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (process.env.GEMINI_API_KEY) {
    if (!geminiClient) {
      geminiClient = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
    }
    return geminiClient;
  }
  return null;
}

// API: Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ==========================================
// API: SUPER ADMIN AUTH ROUTES
// ==========================================
app.get('/api/superadmin/status', (req, res) => {
  const token = getValidAdminToken(req);
  const envConfigured = Boolean((process.env.SUPERADMIN_PIN || '').trim());
  res.json({
    configured: isAdminPinConfigured(),
    source: envConfigured ? 'env' : claimedAdminPinHash ? 'claimed' : 'none',
    authenticated: Boolean(token),
    expiresAt: token ? adminSessions.get(token)?.expiresAt : undefined,
  });
});

app.post('/api/superadmin/setup', adminAuthRateLimiter, (req, res) => {
  if (isAdminPinConfigured()) {
    return res.status(409).json({
      success: false,
      error: 'Master PIN Super Admin sudah dikonfigurasi. Silakan masuk menggunakan PIN yang berlaku.',
    });
  }
  const { pin } = req.body || {};
  if (typeof pin !== 'string' || pin.trim().length < 8 || pin.trim().length > 128) {
    return res.status(400).json({
      success: false,
      error: 'Master PIN harus berupa teks minimal 8 karakter.',
    });
  }
  claimedAdminPinHash = hashWithScrypt(pin.trim());
  const session = createAdminSession();
  return res.json({
    success: true,
    token: session.token,
    expiresAt: session.expiresAt,
    message: 'Master PIN berhasil diatur. Untuk penyimpanan permanen, tambahkan SUPERADMIN_PIN di pengaturan Secrets server.',
  });
});

app.post('/api/superadmin/login', adminAuthRateLimiter, (req, res) => {
  if (!isAdminPinConfigured()) {
    return res.status(400).json({
      success: false,
      needsSetup: true,
      error: 'Master PIN belum dikonfigurasi. Silakan atur terlebih dahulu.',
    });
  }
  const { pin } = req.body || {};
  if (typeof pin !== 'string' || !pin.trim() || pin.length > 128) {
    return res.status(400).json({
      success: false,
      error: 'Master PIN wajib diisi.',
    });
  }
  if (!verifyAdminPin(pin.trim())) {
    return res.status(401).json({
      success: false,
      error: 'PIN Kunci Master Super Admin tidak valid!',
    });
  }
  const session = createAdminSession();
  return res.json({
    success: true,
    token: session.token,
    expiresAt: session.expiresAt,
  });
});

app.post('/api/superadmin/logout', (req, res) => {
  const token = getValidAdminToken(req);
  if (token) {
    adminSessions.delete(token);
  }
  return res.json({ success: true });
});

app.get('/api/superadmin/session', (req, res) => {
  const token = getValidAdminToken(req);
  if (!token) {
    return res.status(401).json({ authenticated: false });
  }
  return res.json({
    authenticated: true,
    expiresAt: adminSessions.get(token)?.expiresAt,
  });
});

// API: Server-side OTP verification
app.post('/api/otp/verify', otpVerifyRateLimiter, (req, res) => {
  const { identifier, code } = req.body || {};
  if (typeof identifier !== 'string' || !identifier.trim() || !isValidOtpCode(code)) {
    return res.status(400).json({
      success: false,
      error: 'Identitas akun dan 6 digit kode OTP wajib diisi dengan benar.',
    });
  }
  const result = verifyServerOtp(identifier, code);
  if (!result.ok) {
    return res.status(400).json({ success: false, error: result.error });
  }
  return res.json({ success: true, message: 'Kode OTP berhasil diverifikasi.' });
});

// API: AI-Powered SKU Generator
app.post('/api/generate-sku', aiRateLimiter, async (req, res) => {
  try {
    const { name, category = 'Makanan', existingSkus = [] } = req.body || {};

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        error: 'Nama produk diperlukan untuk membuat kode SKU.',
      });
    }

    const trimmedName = name.trim().slice(0, 120);
    const trimmedCat = (typeof category === 'string' && category.trim() ? category.trim() : 'Umum').slice(0, 60);
    const existingList = Array.isArray(existingSkus)
      ? existingSkus.slice(0, 100).map((s) => String(s).slice(0, 40))
      : [];

    const ai = getGeminiClient();

    if (ai) {
      try {
        const prompt = `Anda adalah asisten AI kasir POS untuk sistem retail UMKM Indonesia.
Tugas Anda adalah membuat kode SKU (Stock Keeping Unit) yang cerdas, unik, terstandarisasi, dan mudah diingat oleh kasir/gudang.

Informasi Produk:
- Nama Produk: "${trimmedName}"
- Kategori Produk: "${trimmedCat}"
- Daftar SKU yang sudah ada (JANGAN GUNAKAN KEMBALI): ${existingList.slice(0, 50).join(', ') || 'Belum ada'}

Format SKU yang diharapkan:
- Pola standar: [KODE_KATEGORI_2_3_HURUF]-[KODE_NAMA_2_4_HURUF]-[NOMOR_2_3_DIGIT]
  Contoh: "MKN-NSG-01" (Makanan Nasi Goreng), "MNM-EST-02" (Minuman Es Teh), "SBK-MYK-01" (Sembako Minyak), "SNK-KRP-03" (Snack Keripik).
- Karakter: Huruf kapital, angka, dan tanda hubung (-) saja. Panjang antara 6 sampai 12 karakter.
- Berikan 1 SKU utama dan 2 alternatif SKU yang berbeda.
- Berikan penjelasan singkat (1 kalimat bahasa Indonesia) tentang arti singkatan kode tersebut.`;

        const response = await ai.models.generateContent({
          model: 'gemini-3.7-flash',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                sku: {
                  type: Type.STRING,
                  description: 'Primary unique SKU code in uppercase',
                },
                alternatives: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '2 alternative SKU variations',
                },
                reason: {
                  type: Type.STRING,
                  description: 'Brief explanation in Indonesian',
                },
              },
              required: ['sku', 'alternatives', 'reason'],
            },
          },
        });

        if (response && response.text) {
          const parsed = JSON.parse(response.text);
          if (parsed && parsed.sku) {
            // Clean up SKU
            const cleanSku = String(parsed.sku).toUpperCase().replace(/[^A-Z0-9-]/g, '').trim();
            const cleanAlts = Array.isArray(parsed.alternatives)
              ? parsed.alternatives.map((s: string) =>
                  String(s).toUpperCase().replace(/[^A-Z0-9-]/g, '').trim()
                ).filter((s: string) => s && s !== cleanSku)
              : [];

            return res.json({
              success: true,
              sku: cleanSku,
              alternatives: cleanAlts,
              reason: parsed.reason || `Dihasilkan oleh AI untuk ${trimmedName}`,
              source: 'ai',
            });
          }
        }
      } catch (aiErr: any) {
        console.warn('Gemini SKU generation failed or timed out, falling back to smart heuristic:', aiErr?.message);
      }
    }

    // Fallback heuristic generator
    const fallback = generateFallbackSku(trimmedName, trimmedCat, existingList);
    return res.json({
      success: true,
      sku: fallback.sku,
      alternatives: fallback.alternatives,
      reason: fallback.reason,
      source: 'heuristic',
    });
  } catch (error: any) {
    console.error('Error generating SKU:', error);
    res.status(500).json({
      error: 'Gagal membuat kode SKU. Silakan coba lagi atau isi manual.',
    });
  }
});

// ==========================================
// API: VEO VIDEO GENERATION (veo-3.1-fast-generate-preview)
// ==========================================

// Step 1: Start Video Generation
app.post('/api/generate-video', videoRateLimiter, async (req, res) => {
  try {
    const { image, mimeType = 'image/jpeg', prompt, aspectRatio = '16:9' } = req.body || {};

    if (!image || typeof image !== 'string' || image.length > 20 * 1024 * 1024) {
      return res.status(400).json({
        error: 'Foto / Gambar valid diperlukan (maksimal 20MB payload).',
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(400).json({
        error: 'GEMINI_API_KEY belum dikonfigurasi di server. Silakan atur di Settings > Secrets.',
      });
    }

    // Clean base64 string & validate allowed MIME types
    const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
    let cleanBase64 = image;
    let detectedMime = typeof mimeType === 'string' && allowedMimes.has(mimeType) ? mimeType : 'image/jpeg';
    if (image.startsWith('data:')) {
      const match = image.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
      if (match) {
        if (!allowedMimes.has(match[1])) {
          return res.status(400).json({ error: 'Format gambar harus JPEG, PNG, atau WebP.' });
        }
        detectedMime = match[1];
        cleanBase64 = match[2];
      } else {
        cleanBase64 = image.split(',')[1] || image;
      }
    }

    const targetRatio = aspectRatio === '9:16' ? '9:16' : '16:9';
    const finalPrompt =
      prompt && typeof prompt === 'string' && prompt.trim()
        ? prompt.trim().slice(0, 1000)
        : 'Animate this photo into an engaging cinematic commercial video with dynamic motion, smooth lighting transitions, and professional commercial aesthetics.';

    console.log(`[Veo Video] Initiating generation with model: veo-3.1-fast-generate-preview, ratio: ${targetRatio}`);

    const operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: finalPrompt,
      image: {
        imageBytes: cleanBase64,
        mimeType: detectedMime,
      },
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: targetRatio,
      },
    });

    console.log(`[Veo Video] Operation started successfully: ${operation.name}`);

    return res.json({
      success: true,
      operationName: operation.name,
      model: 'veo-3.1-fast-generate-preview',
      aspectRatio: targetRatio,
    });
  } catch (error: any) {
    console.error('Error starting video generation:', error);
    let userMsg = error?.message || 'Gagal memulai pembuatan video Veo.';
    let isQuotaError = false;

    if (
      String(userMsg).includes('429') ||
      String(userMsg).includes('RESOURCE_EXHAUSTED') ||
      String(userMsg).includes('quota')
    ) {
      isQuotaError = true;
      userMsg =
        'Kuota Gemini API / Veo Anda telah habis atau mencapai batas (RESOURCE_EXHAUSTED / 429). Model video Veo memerlukan API Key dengan penagihan aktif (Billing / Pay-as-you-go). Silakan periksa atau pilih API Key berbayar Anda di menu Settings > Secrets atau coba beberapa saat lagi.';
    }

    return res.status(isQuotaError ? 429 : 500).json({
      error: userMsg,
      isQuotaError,
      rawError: error?.message,
    });
  }
});

// Step 2: Poll Video Status
app.post('/api/video-status', aiRateLimiter, async (req, res) => {
  try {
    const { operationName } = req.body || {};

    if (!isValidOperationName(operationName)) {
      return res.status(400).json({ error: 'operationName tidak valid.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(400).json({ error: 'GEMINI_API_KEY belum dikonfigurasi.' });
    }

    const op = { name: operationName } as any;
    const updated = await ai.operations.getVideosOperation({ operation: op });

    const isDone = Boolean(updated.done);
    let errorMessage: string | null = null;
    let isQuotaError = false;

    const rawError = (updated as any).error;
    if (rawError) {
      const errStr =
        typeof rawError === 'string'
          ? rawError
          : String(rawError.message || JSON.stringify(rawError));

      if (
        errStr.includes('429') ||
        errStr.includes('RESOURCE_EXHAUSTED') ||
        errStr.includes('quota')
      ) {
        isQuotaError = true;
        errorMessage =
          'Kuota Gemini API / Veo telah habis (RESOURCE_EXHAUSTED / 429). Silakan gunakan API Key yang memiliki saldo/billing aktif di Settings > Secrets atau tunggu kuota tereset.';
      } else {
        errorMessage = errStr;
      }
    }

    return res.json({
      success: true,
      done: isDone,
      error: errorMessage,
      isQuotaError,
      operationName,
    });
  } catch (error: any) {
    console.error('Error checking video status:', error);
    let errMsg = error?.message || 'Gagal memeriksa status proses video.';
    let isQuota = false;
    if (
      String(errMsg).includes('429') ||
      String(errMsg).includes('RESOURCE_EXHAUSTED') ||
      String(errMsg).includes('quota')
    ) {
      isQuota = true;
      errMsg =
        'Kuota Gemini API / Veo telah habis (RESOURCE_EXHAUSTED / 429). Pastikan API Key di Settings > Secrets memiliki akun penagihan (billing) aktif.';
    }
    return res.status(500).json({
      error: errMsg,
      isQuotaError: isQuota,
    });
  }
});

// Step 3: Download & Stream Video File
app.all('/api/video-download', aiRateLimiter, async (req, res) => {
  try {
    const operationName =
      req.body?.operationName || req.query?.operationName || req.query?.op;

    if (!isValidOperationName(operationName)) {
      return res.status(400).json({ error: 'operationName tidak valid.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(400).json({ error: 'GEMINI_API_KEY belum dikonfigurasi.' });
    }

    const op = { name: operationName } as any;
    const updated = await ai.operations.getVideosOperation({ operation: op });

    if (!updated.done) {
      return res.status(202).json({
        error: 'Video masih dalam proses rendering. Silakan tunggu beberapa saat lagi.',
        done: false,
      });
    }

    const rawErr = (updated as any).error;
    if (rawErr) {
      return res.status(500).json({
        error: typeof rawErr === 'string' ? rawErr : rawErr.message || 'Pembuatan video gagal oleh model AI.',
      });
    }

    const videoUri = updated.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) {
      return res.status(404).json({
        error: 'File video tidak ditemukan dalam hasil respon operasi.',
      });
    }

    const apiKey = process.env.GEMINI_API_KEY!;
    const videoResponse = await fetch(videoUri, {
      headers: { 'x-goog-api-key': apiKey },
    });

    if (!videoResponse.ok) {
      return res.status(videoResponse.status).json({
        error: `Gagal mengunduh video dari server Google (Status: ${videoResponse.status})`,
      });
    }

    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Content-Disposition', 'attachment; filename="finansialpro-veo-video.mp4"');
    res.setHeader('Cache-Control', 'public, max-age=86400');

    const arrayBuffer = await videoResponse.arrayBuffer();
    return res.send(Buffer.from(arrayBuffer));
  } catch (error: any) {
    console.error('Error downloading video:', error);
    return res.status(500).json({
      error: error?.message || 'Gagal mengunduh file video hasil generasi.',
    });
  }
});

// Check real email service status
app.get('/api/email-status', (req, res) => {
  const hasSmtp = Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
  const hasResend = Boolean(process.env.RESEND_API_KEY);
  res.json({
    configured: hasSmtp || hasResend,
    provider: hasResend ? 'resend' : hasSmtp ? 'smtp' : 'none',
    smtpHost: process.env.SMTP_HOST || 'smtp.gmail.com',
    smtpPort: parseInt(process.env.SMTP_PORT || '587', 10),
    sender: process.env.SMTP_FROM || process.env.SMTP_USER || 'auth@delpos.id',
  });
});

// Test SMTP connection and dispatch test email (rate limited & validated)
app.post('/api/test-smtp', smtpTestRateLimiter, async (req, res) => {
  try {
    const { targetEmail } = req.body || {};
    if (targetEmail !== undefined && targetEmail !== '' && !isValidEmail(targetEmail)) {
      return res.status(400).json({
        success: false,
        configured: false,
        error: 'Format alamat email tujuan uji coba tidak valid.',
      });
    }

    const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
    const smtpPort = parseInt(process.env.SMTP_PORT || '587', 10);
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const smtpFrom = process.env.SMTP_FROM || (smtpUser ? `"DelPOS Security" <${smtpUser}>` : '"DelPOS Security" <auth@delpos.id>');

    if (!smtpUser || !smtpPass) {
      return res.status(200).json({
        success: false,
        configured: false,
        error: 'Kredensial SMTP (SMTP_USER dan SMTP_PASS) belum diisi di environment server.',
        message: 'Kredensial SMTP belum disetel. Tambahkan SMTP_USER dan SMTP_PASS agar email terkirim via server SMTP.',
      });
    }

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.verify();

    // Only dispatch outbound test email when caller presents a valid Super Admin Bearer token
    if (targetEmail) {
      const adminToken = getValidAdminToken(req);
      if (!adminToken) {
        return res.status(401).json({
          success: false,
          configured: true,
          error: 'Autentikasi Super Admin diperlukan untuk mengirim email uji coba SMTP.',
          message: 'Koneksi SMTP terverifikasi, namun masuk ke console Super Admin terlebih dahulu untuk mengirim email tes.',
        });
      }
      await transporter.sendMail({
        from: smtpFrom,
        to: targetEmail,
        subject: '[DelPOS] Tes Server SMTP Berhasil',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 1px solid #e2e1ec; border-radius: 12px; background: #ffffff;">
            <div style="text-align: center; margin-bottom: 20px;">
              <h2 style="color: #4648d4; margin: 0;">DelPOS POS & Kasir</h2>
              <p style="color: #767680; font-size: 13px;">Uji Coba Konfigurasi Server SMTP</p>
            </div>
            <p style="font-size: 14px; color: #1b1b23; line-height: 1.6;">
              Selamat! Konfigurasi server SMTP Anda terverifikasi berfungsi normal:
            </p>
            <div style="background: #f8f9fe; padding: 14px; border-radius: 8px; font-size: 13px; color: #333; margin: 16px 0;">
              <div><strong>Host SMTP:</strong> ${escapeHtml(smtpHost)}:${escapeHtml(smtpPort)}</div>
              <div><strong>Pengirim Resmi:</strong> ${escapeHtml(smtpFrom)}</div>
              <div><strong>Tujuan Uji:</strong> ${escapeHtml(targetEmail)}</div>
            </div>
            <p style="font-size: 13px; color: #46464f;">
              Email verifikasi pendaftaran pengguna baru dan reset sandi dapat dikirimkan secara otomatis melalui jalur SMTP ini.
            </p>
          </div>
        `,
      });
    }

    return res.json({
      success: true,
      configured: true,
      smtpHost,
      smtpPort,
      sender: smtpFrom,
      message: `Koneksi ke server SMTP (${smtpHost}:${smtpPort}) berhasil diverifikasi.` + (targetEmail ? ` Email tes telah dikirim ke ${targetEmail}.` : ''),
    });
  } catch (err: any) {
    console.error('[DelPOS] Test SMTP Error:', err?.message || 'Unknown SMTP error');
    return res.status(500).json({
      success: false,
      configured: false,
      error: err?.message || 'Gagal terhubung ke server SMTP.',
      message: `Gagal verifikasi server SMTP: ${err?.message || 'Periksa host, port, user, atau password aplikasi Anda.'}`,
    });
  }
});

// Helper clean phone for WhatsApp
function cleanWhatsAppNumberServer(phone: string): string {
  let cleaned = (phone || '').replace(/[^0-9]/g, '');
  if (cleaned.startsWith('08')) {
    cleaned = '62' + cleaned.slice(1);
  } else if (cleaned.startsWith('8')) {
    cleaned = '62' + cleaned;
  } else if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.slice(1);
  }
  return cleaned;
}

// WhatsApp OTP dispatch endpoint
app.post('/api/send-whatsapp-otp', otpRateLimiter, async (req, res) => {
  try {
    const { phone, code: suppliedCode, businessName, fullName } = req.body || {};
    if (typeof phone !== 'string' || !phone.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Nomor WhatsApp diperlukan.',
      });
    }

    const cleanPhone = cleanWhatsAppNumberServer(phone);
    if (!isValidPhoneDigits(cleanPhone)) {
      return res.status(400).json({
        success: false,
        error: 'Format nomor WhatsApp tidak valid.',
      });
    }

    const code = isValidOtpCode(suppliedCode)
      ? suppliedCode.trim()
      : String(crypto.randomInt(100000, 1000000));
    storeServerOtp(cleanPhone, code);

    const safeRecipient = (typeof fullName === 'string' && fullName.trim() ? fullName.trim() : typeof businessName === 'string' && businessName.trim() ? businessName.trim() : 'Pemilik Usaha').slice(0, 80);
    const store = typeof businessName === 'string' && businessName.trim() ? ` (${businessName.trim().slice(0, 80)})` : '';
    const message = `*DELPOS - KODE VERIFIKASI RESMI (OTP)*\n\nHalo *${safeRecipient}*${store},\n\nBerikut adalah 6-digit kode OTP Anda untuk mengaktifkan akun kasir DelPOS:\n\n👉 *${code}* 👈\n\n⏳ *Masa Berlaku:* 10 Menit\n🔒 *Penting:* Jangan berikan kode ini kepada siapapun termasuk pihak yang mengaku sebagai DelPOS.\n\nTerima kasih,\n_Tim DelPOS UMKM System_`;
    const waLink = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(message)}`;

    let dispatchedViaApi = false;
    let apiMessage = 'Tautan WhatsApp resmi siap dibuka.';

    // Check if Fonnte WhatsApp Gateway API is configured
    const fonnteToken = process.env.FONNTE_TOKEN;
    if (fonnteToken) {
      try {
        const fonnteRes = await fetch('https://api.fonnte.com/send', {
          method: 'POST',
          headers: {
            Authorization: fonnteToken,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            target: cleanPhone,
            message,
            countryCode: '62',
          }),
        });
        const fonnteData = await fonnteRes.json();
        if (fonnteData.status) {
          dispatchedViaApi = true;
          apiMessage = 'Pesan WhatsApp berhasil dikirimkan via WhatsApp Gateway.';
        }
      } catch (fErr: any) {
        console.warn('[DelPOS WhatsApp] Fonnte gateway error:', fErr?.message || 'Unknown error');
      }
    }

    console.log(`[DelPOS WhatsApp OTP] Dispatch prepared (viaGateway: ${dispatchedViaApi})`);

    return res.json({
      success: true,
      phone: cleanPhone,
      message,
      waLink,
      dispatchedViaApi,
      apiMessage,
    });
  } catch (err: any) {
    console.error('[DelPOS WhatsApp OTP] Error:', err?.message || 'Unknown error');
    return res.status(500).json({
      success: false,
      error: err?.message || 'Gagal menyiapkan pengiriman WhatsApp OTP.',
    });
  }
});

// Real email dispatch endpoint for registration OTP and password reset
app.post('/api/send-verification-email', otpRateLimiter, async (req, res) => {
  try {
    const { email, code: suppliedCode, businessName, fullName, type, resetLink } = req.body || {};

    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        error: 'Format alamat email tidak valid.',
      });
    }

    const isReset = type === 'reset_password';
    const code = !isReset
      ? isValidOtpCode(suppliedCode)
        ? suppliedCode.trim()
        : String(crypto.randomInt(100000, 1000000))
      : undefined;

    if (!isReset && code) {
      storeServerOtp(email, code);
    }

    if (isReset && !sanitizeHttpUrl(resetLink)) {
      return res.status(400).json({
        success: false,
        error: 'Tautan reset kata sandi tidak valid.',
      });
    }

    const recipientName = (typeof fullName === 'string' && fullName.trim() ? fullName.trim() : typeof businessName === 'string' && businessName.trim() ? businessName.trim() : 'Pelaku Usaha UMKM').slice(0, 80);
    const storeName = typeof businessName === 'string' && businessName.trim() ? ` - ${businessName.trim().slice(0, 80)}` : '';
    const subject = isReset
      ? `[DelPOS] Atur Ulang Kata Sandi Akun${storeName}`
      : `[DelPOS] Kode Verifikasi Pendaftaran: ${code}`;

    const safeResetUrl = sanitizeHttpUrl(resetLink);
    const safeSubject = escapeHtml(subject);
    const safeRecipientName = escapeHtml(recipientName);
    const safeCode = escapeHtml(code);
    const safeResetHref = escapeHtml(safeResetUrl);

    const htmlContent = `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeSubject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f4f5f9; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 560px; width: 100%; background-color: #ffffff; border-radius: 20px; box-shadow: 0 10px 25px rgba(0,0,0,0.06); overflow: hidden; border: 1px solid #e2e8f0;">
          <tr>
            <td style="background: linear-gradient(135deg, #0047cc 0%, #0055EE 60%, #0077FF 100%); padding: 32px 28px; text-align: center;">
              <div style="display: inline-block; background-color: #ffffff; color: #0055EE; font-weight: 900; font-size: 20px; width: 44px; height: 44px; line-height: 44px; border-radius: 12px; text-align: center; margin-bottom: 12px;">DP</div>
              <h1 style="margin: 0; color: #ffffff; font-size: 22px; font-weight: 800; letter-spacing: -0.5px;">DelPOS</h1>
              <p style="margin: 4px 0 0; color: #bfdbfe; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px;">Sistem Kasir & Pembukuan UMKM</p>
            </td>
          </tr>
          <tr>
            <td style="padding: 36px 32px 28px;">
              <h2 style="margin: 0 0 12px; font-size: 18px; font-weight: 700; color: #0f172a;">Halo, ${safeRecipientName}</h2>
              <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.6; color: #475569;">
                ${isReset 
                  ? 'Kami menerima permintaan pengaturan ulang kata sandi untuk akun DelPOS Anda. Klik tombol di bawah ini untuk melanjutkan:' 
                  : 'Terima kasih telah mendaftar di <strong>DelPOS (microdata2r system)</strong>. Masukkan kode verifikasi 6-digit di bawah ini pada halaman pendaftaran untuk mengonfirmasi email dan mengaktifkan akun kasir Anda:'}
              </p>

              ${!isReset && code ? `
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin: 24px 0;">
                <tr>
                  <td align="center" style="background-color: #f8fafc; border: 2px dashed #0055EE; border-radius: 16px; padding: 24px 20px;">
                    <span style="display: block; font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px;">KODE VERIFIKASI RESMI (OTP)</span>
                    <div style="font-size: 36px; font-weight: 900; font-family: 'Courier New', Courier, monospace; letter-spacing: 8px; color: #0055EE; padding-left: 8px;">${safeCode}</div>
                    <span style="display: block; font-size: 11px; color: #94a3b8; margin-top: 10px;">Berlaku selama 10 menit</span>
                  </td>
                </tr>
              </table>
              ` : ''}

              ${isReset && safeResetUrl ? `
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin: 24px 0;">
                <tr>
                  <td align="center">
                    <a href="${safeResetHref}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background-color: #0055EE; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 14px; padding: 14px 28px; border-radius: 12px;">Atur Ulang Kata Sandi</a>
                  </td>
                </tr>
              </table>
              <p style="font-size: 12px; color: #64748b; word-break: break-all; margin-top: 16px;">
                Atau salin tautan ini di browser: <br><a href="${safeResetHref}" rel="noopener noreferrer" style="color: #0055EE;">${safeResetHref}</a>
              </p>
              ` : ''}

              <div style="background-color: #fffbeb; border-left: 4px solid #f59e0b; padding: 12px 16px; border-radius: 8px; margin-top: 24px;">
                <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #92400e;">
                  <strong>Penting:</strong> Jangan berikan kode ini kepada siapapun termasuk pihak yang mengaku sebagai tim DelPOS. Jika Anda tidak merasa melakukan pendaftaran ini, abaikan email ini.
                </p>
              </div>
            </td>
          </tr>
          <tr>
            <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 32px; text-align: center;">
              <p style="margin: 0; font-size: 12px; font-weight: 600; color: #64748b;">DelPOS - Point of Sale & Pembukuan UMKM</p>
              <p style="margin: 4px 0 0; font-size: 11px; color: #94a3b8;">Email dikirim otomatis oleh sistem DelPOS &bull; Mohon tidak membalas email ini</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    const resendApiKey = process.env.RESEND_API_KEY;
    const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
    const smtpPort = parseInt(process.env.SMTP_PORT || '587', 10);
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const smtpFrom = process.env.SMTP_FROM || (smtpUser ? `"DelPOS Security" <${smtpUser}>` : '"DelPOS Security" <auth@delpos.id>');

    console.log(`[DelPOS Real Email] Preparing ${isReset ? 'password reset' : 'verification'} email dispatch...`);

    // 1. Resend API
    if (resendApiKey) {
      try {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: smtpFrom.includes('<') ? smtpFrom : `DelPOS <${smtpFrom}>`,
            to: [email],
            subject,
            html: htmlContent,
          }),
        });

        const data = await response.json();
        if (response.ok) {
          console.log('[DelPOS Real Email] Successfully dispatched via Resend:', data.id);
          return res.json({
            success: true,
            configured: true,
            method: 'resend',
            messageId: data.id,
            message: `Email verifikasi berhasil dikirim ke ${email}.`,
          });
        }
      } catch (resendErr: any) {
        console.error('[DelPOS Real Email] Resend API error:', resendErr?.message || 'Unknown error');
      }
    }

    // 2. SMTP via nodemailer
    if (smtpUser && smtpPass) {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      const info = await transporter.sendMail({
        from: smtpFrom,
        to: email,
        subject,
        html: htmlContent,
      });

      console.log('[DelPOS Real Email] Successfully dispatched via SMTP:', info.messageId);
      return res.json({
        success: true,
        configured: true,
        method: 'smtp',
        messageId: info.messageId,
        message: `Email verifikasi berhasil dikirim ke ${email}.`,
      });
    }

    // 3. Fallback when SMTP is not yet set in .env
    console.warn('[DelPOS Real Email] SMTP_USER & SMTP_PASS not set in environment; email dispatch skipped.');
    return res.status(200).json({
      success: false,
      configured: false,
      error: 'SMTP_NOT_CONFIGURED',
      devCode: process.env.NODE_ENV !== 'production' ? code : undefined,
      message: 'Kredensial email (SMTP_USER dan SMTP_PASS) belum diisi di Secrets/Settings server. Masukkan kredensial SMTP agar email langsung masuk ke inbox penerima.',
    });
  } catch (err: any) {
    console.error('[DelPOS Real Email] Error in /api/send-verification-email:', err?.message || 'Unknown error');
    return res.status(500).json({
      success: false,
      error: err?.message || 'Gagal mengirim email verifikasi.',
    });
  }
});

const NO_STORE_CACHE_CONTROL = 'no-store, no-cache, must-revalidate, proxy-revalidate';

function readPackageVersionFallback(): string {
  try {
    const configPath = path.join(process.cwd(), 'src', 'utils', 'appConfig.ts');
    const content = fs.readFileSync(configPath, 'utf-8');
    const match = content.match(/version:\s*['"]([^'"]+)['"]/);
    if (match?.[1]) return match[1];
  } catch {
    // ignore
  }
  return '1.2.0';
}

const SERVER_STARTED_AT = new Date().toISOString();
const FALLBACK_VERSION_INFO = {
  buildId:
    process.env.BUILD_ID ||
    `${readPackageVersionFallback()}-srv-${SERVER_STARTED_AT.replace(/[^0-9]/g, '').slice(0, 14)}`,
  version: readPackageVersionFallback(),
  builtAt: SERVER_STARTED_AT,
};

function readAppVersionInfo(): { buildId: string; version: string; builtAt: string } {
  const versionFilePath = path.join(process.cwd(), 'dist', 'version.json');
  try {
    if (fs.existsSync(versionFilePath)) {
      const raw = fs.readFileSync(versionFilePath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.buildId === 'string' && parsed.buildId.trim().length > 0) {
        return {
          buildId: parsed.buildId.trim(),
          version: typeof parsed.version === 'string' ? parsed.version : FALLBACK_VERSION_INFO.version,
          builtAt: typeof parsed.builtAt === 'string' ? parsed.builtAt : SERVER_STARTED_AT,
        };
      }
    }
  } catch {
    // fallback below
  }
  return FALLBACK_VERSION_INFO;
}

function setNoStoreHeaders(res: express.Response): void {
  res.setHeader('Cache-Control', NO_STORE_CACHE_CONTROL);
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
}

app.get('/api/app-version', (_req, res) => {
  setNoStoreHeaders(res);
  res.json(readAppVersionInfo());
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use((req, res, next) => {
      let decodedPath = req.path || '';
      try {
        decodedPath = decodeURIComponent(decodedPath);
      } catch {
        setNoStoreHeaders(res);
        return res.status(400).json({ error: 'Invalid path' });
      }
      const normalizedPath = decodedPath.toLowerCase();
      const baseName = path.basename(normalizedPath);
      const isBlockedServerAsset =
        normalizedPath === '/server.cjs' ||
        normalizedPath === '/server.cjs.map' ||
        normalizedPath.endsWith('.map') ||
        normalizedPath.endsWith('.cjs') ||
        baseName.startsWith('.');

      if (isBlockedServerAsset) {
        setNoStoreHeaders(res);
        return res.status(404).json({ error: 'Not found' });
      }
      return next();
    });
    app.use(
      express.static(distPath, {
        dotfiles: 'ignore',
        setHeaders: (res, filePath) => {
          const normalized = filePath.replace(/\\/g, '/');
          const fileName = path.basename(normalized);
          const isNeverCacheFile =
            fileName === 'sw.js' ||
            fileName === 'registerSW.js' ||
            fileName === 'version.json' ||
            fileName === 'manifest.webmanifest' ||
            fileName === 'index.html' ||
            /^workbox-.*\.js$/.test(fileName);

          if (isNeverCacheFile) {
            setNoStoreHeaders(res);
          } else if (normalized.includes('/assets/')) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (req, res) => {
      if (req.path === '/version.json' || req.path.startsWith('/api/')) {
        setNoStoreHeaders(res);
        return res.status(404).json({ error: 'Not found' });
      }
      setNoStoreHeaders(res);
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DelPOS Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

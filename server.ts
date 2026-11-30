import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import nodemailer from 'nodemailer';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId?: string;
}

function loadFirebaseConfig(): FirebaseAppletConfig | null {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const raw = fs.readFileSync(configPath, 'utf-8');
    return JSON.parse(raw) as FirebaseAppletConfig;
  } catch {
    return null;
  }
}

const firebaseConfig = loadFirebaseConfig();
const adminApp = firebaseConfig?.projectId
  ? getApps().length
    ? getApp()
    : initializeApp({ projectId: firebaseConfig.projectId })
  : null;
const adminAuth = adminApp ? getAuth(adminApp) : null;

const RUNTIME_HMAC_SECRET = process.env.OTP_HMAC_SECRET || crypto.randomBytes(32).toString('hex');
const OTP_EXPIRY_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

interface OtpRecord {
  otpHash: string;
  expiresAt: number;
  lastSentAt: number;
  attempts: number;
}

const otpStore = new Map<string, OtpRecord>();

function normalizeEmail(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return email.length >= 5 && email.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function hashOtp(email: string, code: string): string {
  return crypto.createHmac('sha256', RUNTIME_HMAC_SECRET).update(`${email}:${code}`).digest('hex');
}

function signProof(payload: string): string {
  return crypto.createHmac('sha256', RUNTIME_HMAC_SECRET).update(payload).digest('hex');
}

function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

const PART_REWARD_MAP: Record<string, { levelId: number; rewardCookies: number }> = {
  // Level 1: 8 parts
  L1_P1: { levelId: 1, rewardCookies: 2 },
  L1_P2: { levelId: 1, rewardCookies: 2 },
  L1_P3: { levelId: 1, rewardCookies: 2 },
  L1_P4: { levelId: 1, rewardCookies: 2 },
  L1_P5: { levelId: 1, rewardCookies: 2 },
  L1_P6: { levelId: 1, rewardCookies: 2 },
  L1_P7: { levelId: 1, rewardCookies: 2 },
  L1_P8: { levelId: 1, rewardCookies: 3 },
  // Level 2: 8 parts
  L2_P1: { levelId: 2, rewardCookies: 2 },
  L2_P2: { levelId: 2, rewardCookies: 2 },
  L2_P3: { levelId: 2, rewardCookies: 2 },
  L2_P4: { levelId: 2, rewardCookies: 2 },
  L2_P5: { levelId: 2, rewardCookies: 2 },
  L2_P6: { levelId: 2, rewardCookies: 2 },
  L2_P7: { levelId: 2, rewardCookies: 2 },
  L2_P8: { levelId: 2, rewardCookies: 3 },
  // Level 3: 8 parts
  L3_P1: { levelId: 3, rewardCookies: 2 },
  L3_P2: { levelId: 3, rewardCookies: 2 },
  L3_P3: { levelId: 3, rewardCookies: 2 },
  L3_P4: { levelId: 3, rewardCookies: 2 },
  L3_P5: { levelId: 3, rewardCookies: 2 },
  L3_P6: { levelId: 3, rewardCookies: 2 },
  L3_P7: { levelId: 3, rewardCookies: 2 },
  L3_P8: { levelId: 3, rewardCookies: 3 },
  // Level 4: 8 parts
  L4_P1: { levelId: 4, rewardCookies: 2 },
  L4_P2: { levelId: 4, rewardCookies: 2 },
  L4_P3: { levelId: 4, rewardCookies: 2 },
  L4_P4: { levelId: 4, rewardCookies: 2 },
  L4_P5: { levelId: 4, rewardCookies: 2 },
  L4_P6: { levelId: 4, rewardCookies: 2 },
  L4_P7: { levelId: 4, rewardCookies: 2 },
  L4_P8: { levelId: 4, rewardCookies: 3 },
  // Level 5: 8 parts
  L5_P1: { levelId: 5, rewardCookies: 2 },
  L5_P2: { levelId: 5, rewardCookies: 2 },
  L5_P3: { levelId: 5, rewardCookies: 2 },
  L5_P4: { levelId: 5, rewardCookies: 2 },
  L5_P5: { levelId: 5, rewardCookies: 2 },
  L5_P6: { levelId: 5, rewardCookies: 2 },
  L5_P7: { levelId: 5, rewardCookies: 2 },
  L5_P8: { levelId: 5, rewardCookies: 3 },
  // Level 6: 8 parts
  L6_P1: { levelId: 6, rewardCookies: 3 },
  L6_P2: { levelId: 6, rewardCookies: 3 },
  L6_P3: { levelId: 6, rewardCookies: 3 },
  L6_P4: { levelId: 6, rewardCookies: 3 },
  L6_P5: { levelId: 6, rewardCookies: 3 },
  L6_P6: { levelId: 6, rewardCookies: 3 },
  L6_P7: { levelId: 6, rewardCookies: 3 },
  L6_P8: { levelId: 6, rewardCookies: 4 },
};

const BOUTIQUE_PRICE_MAP: Record<string, number> = {
  shirt_starter_sky: 0,
  pants_starter_navy: 0,
  shoes_starter_white: 0,
  shirt_crimson_polo: 4,
  shirt_sunny_stripe: 5,
  shirt_rainbow_adventure: 5,
  jacket_meadow_wind: 6,
  jacket_royal_varsity: 8,
  dress_daisy_meadow: 7,
  dress_berry_flare: 8,
  dress_sunny_skirt: 6,
  dress_coral_skirt: 7,
  pants_emerald_cargo: 5,
  pants_sunny_overalls: 6,
  pants_sky_shorts: 4,
  pants_check_trousers: 6,
  shoes_rocket_red: 5,
  shoes_trail_boots: 6,
  shoes_cloud_runners: 5,
  hat_sunny_cap: 4,
  hat_beret_gold: 5,
  hat_safari_green: 6,
  hat_cloud_visor: 4,
  glasses_scholar_red: 4,
  glasses_sun_gold: 6,
  bag_sky_pack: 5,
  bag_cookie_satchel: 7,
  bag_leaf_pack: 6,
  acc_ribbon_bow: 3,
  acc_explorer_scarf: 4,
  special_sky_captain: 12,
  special_champion_cape: 15,
};

interface AuthenticatedRequest extends Request {
  authUid?: string;
  authEmail?: string;
}

async function requireFirebaseAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ ok: false, message: 'Missing Authorization Bearer token.' });
      return;
    }
    const token = authHeader.slice('Bearer '.length).trim();
    if (!adminAuth) {
      res.status(503).json({ ok: false, message: 'Firebase Auth verifier is not initialized.' });
      return;
    }
    const decoded = await adminAuth.verifyIdToken(token);
    req.authUid = decoded.uid;
    req.authEmail = decoded.email || '';
    next();
  } catch {
    res.status(401).json({ ok: false, message: 'Invalid or expired authentication token.' });
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      emailOtpConfigured: isSmtpConfigured(),
      firebaseConfigured: Boolean(firebaseConfig?.projectId),
    });
  });

  app.post('/api/auth/send-otp', async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    if (!isValidEmail(email)) {
      res.status(400).json({ ok: false, message: 'Please enter a valid email address.' });
      return;
    }

    if (!isSmtpConfigured()) {
      res.status(503).json({
        ok: false,
        code: 'SMTP_NOT_CONFIGURED',
        message:
          'Email OTP delivery is not configured on this server yet (missing SMTP_HOST, SMTP_USER, or SMTP_PASS). Please configure SMTP secrets or use Google Sign-In.',
      });
      return;
    }

    const now = Date.now();
    const existing = otpStore.get(email);
    if (existing && now - existing.lastSentAt < RESEND_COOLDOWN_MS) {
      const retryAfterSeconds = Math.ceil((RESEND_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
      res.status(429).json({
        ok: false,
        code: 'RESEND_COOLDOWN',
        retryAfterSeconds,
        message: `Please wait ${retryAfterSeconds} seconds before requesting another verification code.`,
      });
      return;
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const otpHash = hashOtp(email, code);

    try {
      const port = Number(process.env.SMTP_PORT || '587');
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      const fromAddress = process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@vie-english.app';
      await transporter.sendMail({
        from: `"V.I.E – ENGLISH LEARNING FOR KIDS" <${fromAddress}>`,
        to: email,
        subject: 'Your V.I.E – ENGLISH LEARNING FOR KIDS 6-Digit Verification Code',
        text: `Welcome to V.I.E – ENGLISH LEARNING FOR KIDS!\n\nYour 6-digit verification code is: ${code}\n\nThis code expires in 5 minutes. Do not share it with anyone.`,
        html: `
          <div style="font-family: 'Nunito', Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #f0f9ff; border-radius: 24px;">
            <h2 style="color: #0284c7; margin: 0 0 12px;">V.I.E – ENGLISH LEARNING FOR KIDS</h2>
            <p style="color: #0f172a; font-size: 15px; line-height: 1.6;">Use this 6-digit verification code to confirm your email and start learning English:</p>
            <div style="background: #ffffff; border-radius: 16px; padding: 16px; text-align: center; margin: 20px 0;">
              <span style="font-family: monospace; font-size: 32px; font-weight: 700; letter-spacing: 6px; color: #0f172a;">${code}</span>
            </div>
            <p style="color: #475569; font-size: 13px;">This code expires in 5 minutes. If you did not request this, you can safely ignore this email.</p>
          </div>
        `,
      });

      otpStore.set(email, {
        otpHash,
        expiresAt: now + OTP_EXPIRY_MS,
        lastSentAt: now,
        attempts: 0,
      });

      res.json({
        ok: true,
        expiresInSeconds: OTP_EXPIRY_MS / 1000,
        cooldownSeconds: RESEND_COOLDOWN_MS / 1000,
        message: 'A 6-digit verification code has been sent to your email.',
      });
    } catch {
      res.status(502).json({
        ok: false,
        code: 'EMAIL_SEND_FAILED',
        message: 'Could not send verification email. Please verify SMTP settings or sign in with Google.',
      });
    }
  });

  app.post('/api/auth/verify-otp', (req, res) => {
    const email = normalizeEmail(req.body?.email);
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';

    if (!isValidEmail(email) || !/^\d{6}$/.test(code)) {
      res.status(400).json({ ok: false, message: 'Please enter a valid 6-digit verification code.' });
      return;
    }

    const record = otpStore.get(email);
    if (!record) {
      res.status(400).json({ ok: false, message: 'No active verification code found. Please request a new code.' });
      return;
    }

    const now = Date.now();
    if (now > record.expiresAt) {
      otpStore.delete(email);
      res.status(400).json({ ok: false, code: 'OTP_EXPIRED', message: 'Your verification code has expired. Please request a new one.' });
      return;
    }

    if (record.attempts >= MAX_OTP_ATTEMPTS) {
      otpStore.delete(email);
      res.status(429).json({
        ok: false,
        code: 'MAX_ATTEMPTS',
        message: 'Too many incorrect attempts. Please request a new 6-digit verification code.',
      });
      return;
    }

    const submittedHash = hashOtp(email, code);
    const a = Buffer.from(submittedHash, 'hex');
    const b = Buffer.from(record.otpHash, 'hex');
    const matches = a.length === b.length && crypto.timingSafeEqual(a, b);

    if (!matches) {
      record.attempts += 1;
      const remaining = Math.max(0, MAX_OTP_ATTEMPTS - record.attempts);
      if (remaining === 0) {
        otpStore.delete(email);
        res.status(429).json({
          ok: false,
          code: 'MAX_ATTEMPTS',
          message: 'Maximum verification attempts reached. Please request a new code.',
        });
        return;
      }
      res.status(400).json({
        ok: false,
        remainingAttempts: remaining,
        message: `Incorrect verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
      });
      return;
    }

    otpStore.delete(email);
    const proofPayload = JSON.stringify({
      email,
      verifiedAt: now,
      expiresAt: now + 15 * 60 * 1000,
    });
    const sig = signProof(proofPayload);

    res.json({
      ok: true,
      otpProof: { payload: proofPayload, sig },
      message: 'Email verified successfully!',
    });
  });

  app.post('/api/auth/verify-registration', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const payload = req.body?.otpProof?.payload;
    const sig = req.body?.otpProof?.sig;
    if (typeof payload !== 'string' || typeof sig !== 'string') {
      res.status(400).json({ ok: false, message: 'Missing email OTP proof.' });
      return;
    }
    const expectedSig = signProof(payload);
    const sigBuf = Buffer.from(sig, 'hex');
    const expBuf = Buffer.from(expectedSig, 'hex');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      res.status(403).json({ ok: false, message: 'Invalid verification proof signature.' });
      return;
    }
    try {
      const parsed = JSON.parse(payload) as { email: string; expiresAt: number };
      if (Date.now() > parsed.expiresAt) {
        res.status(400).json({ ok: false, message: 'OTP proof expired. Please verify your email again.' });
        return;
      }
      if (normalizeEmail(req.authEmail) !== normalizeEmail(parsed.email)) {
        res.status(403).json({ ok: false, message: 'Verified email does not match authenticated account.' });
        return;
      }
      res.json({ ok: true, uid: req.authUid, emailOtpVerified: true });
    } catch {
      res.status(400).json({ ok: false, message: 'Malformed verification proof.' });
    }
  });

  app.post('/api/learning/validate-part', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const partId = typeof req.body?.partId === 'string' ? req.body.partId.trim() : '';
    const correctCount = Number(req.body?.correctCount);
    const totalCount = Number(req.body?.totalCount);

    const spec = PART_REWARD_MAP[partId];
    if (!spec) {
      res.status(404).json({ ok: false, message: 'Unknown learning part ID.' });
      return;
    }
    if (!Number.isInteger(totalCount) || totalCount < 1 || !Number.isInteger(correctCount) || correctCount < 0 || correctCount > totalCount) {
      res.status(400).json({ ok: false, message: 'Invalid exercise score submission.' });
      return;
    }

    const score = Math.round((correctCount / totalCount) * 100);
    const passed = score >= 60;

    res.json({
      ok: true,
      uid: req.authUid,
      partId,
      levelId: spec.levelId,
      score,
      passed,
      rewardCookies: passed ? spec.rewardCookies : 0,
    });
  });

  app.post('/api/boutique/validate-purchase', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const itemId = typeof req.body?.itemId === 'string' ? req.body.itemId.trim() : '';
    if (!(itemId in BOUTIQUE_PRICE_MAP)) {
      res.status(404).json({ ok: false, message: 'Unknown VIE Boutique item.' });
      return;
    }
    const price = BOUTIQUE_PRICE_MAP[itemId];
    res.json({
      ok: true,
      uid: req.authUid,
      itemId,
      price,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || '3000');
  app.listen(port, '0.0.0.0', () => {
    console.log(`V.I.E server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start V.I.E server:', err);
  process.exit(1);
});

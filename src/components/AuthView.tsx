import React, { useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { ArrowRight, CheckCircle2, KeyRound, Mail, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';

interface AuthViewProps {
  onEmailRegistrationVerified?: (otpProof: { payload: string; sig: string }) => void;
}

type AuthMode = 'login' | 'register';

export const AuthView: React.FC<AuthViewProps> = ({ onEmailRegistrationVerified }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerifiedProof, setOtpVerifiedProof] = useState<{ payload: string; sig: string } | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpExpiryCountdown, setOtpExpiryCountdown] = useState(0);
  const [smtpConfigured, setSmtpConfigured] = useState<boolean | null>(null);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d: { emailOtpConfigured?: boolean }) => {
        setSmtpConfigured(Boolean(d.emailOtpConfigured));
      })
      .catch(() => setSmtpConfigured(false));
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setInterval(() => setResendCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearInterval(t);
  }, [resendCooldown]);

  useEffect(() => {
    if (otpExpiryCountdown <= 0) return;
    const t = setInterval(() => setOtpExpiryCountdown((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearInterval(t);
  }, [otpExpiryCountdown]);

  const formatCountdown = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setErrorMsg(msg.replace('Firebase: ', ''));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email and password.');
      return;
    }

    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not sign in.';
      if (msg.includes('operation-not-allowed')) {
        setErrorMsg(
          'Email/Password sign-in is not enabled yet in Firebase Authentication settings. Please enable Email/Password in Firebase Console or use Google Sign-In.'
        );
      } else {
        setErrorMsg(msg.replace('Firebase: ', ''));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    setErrorMsg(null);
    setStatusMsg(null);

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address first.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Please create a password with at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        expiresInSeconds?: number;
        cooldownSeconds?: number;
        retryAfterSeconds?: number;
      };
      if (!res.ok || !data.ok) {
        if (data.retryAfterSeconds) setResendCooldown(data.retryAfterSeconds);
        setErrorMsg(data.message || 'Could not send verification code.');
        return;
      }
      setOtpSent(true);
      setOtpVerifiedProof(null);
      setOtpExpiryCountdown(data.expiresInSeconds || 300);
      setResendCooldown(data.cooldownSeconds || 60);
      setStatusMsg(data.message || '6-digit verification code sent! Check your inbox.');
    } catch {
      setErrorMsg('Network error while sending verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtpAndCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    if (!/^\d{6}$/.test(otpCode.trim())) {
      setErrorMsg('Please enter the 6-digit code sent to your email.');
      return;
    }

    setLoading(true);
    try {
      let proof = otpVerifiedProof;
      if (!proof) {
        const res = await fetch('/api/auth/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), code: otpCode.trim() }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          message?: string;
          otpProof?: { payload: string; sig: string };
        };
        if (!res.ok || !data.ok || !data.otpProof) {
          setErrorMsg(data.message || 'Verification failed.');
          setLoading(false);
          return;
        }
        proof = data.otpProof;
        setOtpVerifiedProof(proof);
      }

      onEmailRegistrationVerified?.(proof);
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const idToken = await cred.user.getIdToken();

      await fetch('/api/auth/verify-registration', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ otpProof: proof }),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Account creation failed.';
      if (msg.includes('operation-not-allowed')) {
        setErrorMsg(
          'Email/Password registration is not enabled yet in Firebase Authentication settings. Please enable Email/Password in Firebase Console or use Google Sign-In.'
        );
      } else {
        setErrorMsg(msg.replace('Firebase: ', ''));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8">
      {/* Cheerful soft background clouds */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-12 -left-16 w-64 h-64 rounded-full bg-yellow-200/50 blur-2xl" />
        <div className="absolute top-12 right-8 w-72 h-72 rounded-full bg-sky-200/60 blur-2xl" />
        <div className="absolute -bottom-16 left-1/3 w-80 h-80 rounded-full bg-emerald-200/50 blur-2xl" />
      </div>

      <div className="relative z-10 max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 bg-white rounded-[2.25rem] shadow-[0_24px_60px_rgba(14,165,233,0.16)] overflow-hidden">
        {/* Left Cartoon Showcase Panel */}
        <div className="lg:col-span-6 relative bg-sky-500 text-white flex flex-col justify-between min-h-[300px] lg:min-h-[620px]">
          <img
            src="/src/assets/images/vie_kids_hero_world_1796047603696.jpg"
            alt="V.I.E – ENGLISH LEARNING FOR KIDS colorful floating islands"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-sky-950/90 via-sky-900/45 to-sky-700/35" />

          <div className="relative z-10 p-7 sm:p-10 flex flex-col justify-between h-full">
            <div>
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-yellow-400 text-slate-900 text-xs font-extrabold shadow-[0_3px_0_#D97706]">
                <Sparkles className="w-3.5 h-3.5 text-red-600" />
                <span>V.I.E – ENGLISH LEARNING FOR KIDS</span>
              </div>
              <h1 className="mt-4 text-3xl sm:text-4xl font-extrabold leading-tight text-white [text-wrap:balance] drop-shadow-sm">
                Explore English in a Bright, Playful World!
              </h1>
            </div>

            <div className="space-y-4 mt-8">
              <p className="text-sm sm:text-base text-sky-50 leading-relaxed max-w-md font-medium">
                Learn vocabulary, listening, speaking, and reading across six cheerful islands with friendly animal guides. Earn cookies, keep your daily streak, and dress up in VIE Boutique!
              </p>

              <div className="grid grid-cols-3 gap-2.5 max-w-md">
                <div className="rounded-2xl bg-red-500/85 backdrop-blur-sm px-3 py-2.5 text-center shadow-sm">
                  <div className="font-display text-lg font-extrabold text-yellow-300">48</div>
                  <div className="text-[11px] font-bold text-white">Fun Parts</div>
                </div>
                <div className="rounded-2xl bg-emerald-500/85 backdrop-blur-sm px-3 py-2.5 text-center shadow-sm">
                  <div className="font-display text-lg font-extrabold text-yellow-300">6</div>
                  <div className="text-[11px] font-bold text-white">Animal Guides</div>
                </div>
                <div className="rounded-2xl bg-amber-400/95 backdrop-blur-sm px-3 py-2.5 text-center shadow-sm">
                  <div className="font-display text-lg font-extrabold text-slate-900">100%</div>
                  <div className="text-[11px] font-extrabold text-slate-900">Cloud Saved</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Sign-In & Registration Form */}
        <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-center bg-gradient-to-br from-sky-50 via-yellow-50/70 to-emerald-50">
          <div className="max-w-md w-full mx-auto space-y-6">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 uppercase tracking-wider">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                <span>V.I.E – ENGLISH LEARNING FOR KIDS</span>
              </div>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-slate-900">
                {mode === 'login' ? 'Welcome Back, Explorer!' : 'Join the Learning World'}
              </h2>
              <p className="mt-1 text-sm text-slate-700 font-medium">
                {mode === 'login'
                  ? 'Sign in to jump right back into your English levels and rewards.'
                  : 'Verify your email with a 6-digit code to save your cookies and outfits.'}
              </p>
            </div>

            {/* Mode Switch */}
            <div className="grid grid-cols-2 gap-1.5 p-1.5 bg-sky-200/75 rounded-2xl">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg(null);
                  setStatusMsg(null);
                }}
                className={`py-2.5 px-3 text-sm font-extrabold rounded-xl transition-all whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-red-500 text-white shadow-[0_3px_0_#B91C1C]'
                    : 'text-slate-700 hover:bg-white/60'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMsg(null);
                  setStatusMsg(null);
                }}
                className={`py-2.5 px-3 text-sm font-extrabold rounded-xl transition-all whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-emerald-500 text-white shadow-[0_3px_0_#16A34A]'
                    : 'text-slate-700 hover:bg-white/60'
                }`}
              >
                Register with OTP
              </button>
            </div>

            {/* Google Sign-In */}
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="w-full flex items-center justify-center gap-3 py-3.5 px-4 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-extrabold text-sm shadow-[0_4px_0_#D97706] active:translate-y-0.5 transition-all disabled:opacity-60"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="relative flex items-center">
              <div className="flex-grow border-t border-sky-200" />
              <span className="px-3 text-xs font-bold text-slate-500">or use email &amp; password</span>
              <div className="flex-grow border-t border-sky-200" />
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-2xl bg-red-500 text-white text-sm font-bold shadow-[0_3px_0_#B91C1C]">
                {errorMsg}
              </div>
            )}

            {statusMsg && (
              <div className="p-3.5 rounded-2xl bg-emerald-500 text-white text-sm font-bold flex items-start gap-2 shadow-[0_3px_0_#16A34A]">
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{statusMsg}</span>
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleEmailLogin} className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5" htmlFor="login-email">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-sky-500 absolute left-3.5 top-3.5" />
                    <input
                      id="login-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@example.com"
                      className="w-full pl-10 pr-4 py-3 rounded-2xl bg-slate-50 border-2 border-slate-200 text-sm font-semibold focus:outline-none focus:bg-white focus:border-sky-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5" htmlFor="login-password">
                    Password
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-sky-500 absolute left-3.5 top-3.5" />
                    <input
                      id="login-password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pl-10 pr-4 py-3 rounded-2xl bg-slate-50 border-2 border-slate-200 text-sm font-semibold focus:outline-none focus:bg-white focus:border-sky-400"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-4 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-sm shadow-[0_4px_0_#0284C7] active:translate-y-0.5 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <span>{loading ? 'Signing in...' : 'Sign In & Play'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtpAndCreateAccount} className="space-y-4">
                {smtpConfigured === false && (
                  <div className="p-3.5 rounded-2xl bg-amber-50 text-amber-900 text-xs font-semibold leading-relaxed">
                    Note: Server SMTP credentials (<span className="font-mono">SMTP_HOST</span>, <span className="font-mono">SMTP_USER</span>, <span className="font-mono">SMTP_PASS</span>) are not configured yet. Real 6-digit email OTP delivery requires SMTP secrets; you can also sign in right now with Google Sign-In above.
                  </div>
                )}

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5" htmlFor="reg-email">
                    Email Address
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    disabled={otpSent && Boolean(otpVerifiedProof)}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setOtpSent(false);
                      setOtpVerifiedProof(null);
                    }}
                    placeholder="student@example.com"
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 border-2 border-slate-200 text-sm font-semibold focus:outline-none focus:bg-white focus:border-emerald-400"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1.5" htmlFor="reg-pass">
                      Password
                    </label>
                    <input
                      id="reg-pass"
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="w-full px-3.5 py-3 rounded-2xl bg-slate-50 border-2 border-slate-200 text-sm font-semibold focus:outline-none focus:bg-white focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1.5" htmlFor="reg-confirm">
                      Confirm Password
                    </label>
                    <input
                      id="reg-confirm"
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      className="w-full px-3.5 py-3 rounded-2xl bg-slate-50 border-2 border-slate-200 text-sm font-semibold focus:outline-none focus:bg-white focus:border-emerald-400"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={loading || resendCooldown > 0}
                    onClick={handleSendOtp}
                    className="px-4 py-2.5 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-extrabold text-xs shadow-[0_3px_0_#D97706] active:translate-y-0.5 transition-all disabled:opacity-50 whitespace-nowrap"
                  >
                    {resendCooldown > 0
                      ? `Resend Code (${resendCooldown}s)`
                      : otpSent
                        ? 'Resend 6-Digit OTP'
                        : 'Send 6-Digit OTP'}
                  </button>

                  {otpExpiryCountdown > 0 && (
                    <span className="text-xs font-bold text-slate-600 tabular-nums">
                      Expires in {formatCountdown(otpExpiryCountdown)}
                    </span>
                  )}
                </div>

                {otpSent && (
                  <div className="pt-3 space-y-3 border-t border-slate-100">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1.5" htmlFor="reg-otp">
                        Enter 6-Digit Verification Code
                      </label>
                      <div className="relative">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 absolute left-3.5 top-3.5" />
                        <input
                          id="reg-otp"
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="123456"
                          className="w-full pl-10 pr-4 py-3 rounded-2xl bg-slate-50 border-2 border-slate-200 font-mono text-base tracking-widest focus:outline-none focus:bg-white focus:border-emerald-400"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading || otpCode.length !== 6}
                      className="w-full py-3.5 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-sm shadow-[0_4px_0_#16A34A] active:translate-y-0.5 transition-all disabled:opacity-50"
                    >
                      {loading ? 'Verifying & Creating Account...' : 'Verify OTP & Create Account'}
                    </button>
                  </div>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

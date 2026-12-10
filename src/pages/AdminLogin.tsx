import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { HexBackground3D } from '../components/HexBackground3D.tsx';
import { usePortfolio } from '../context/PortfolioContext.tsx';

interface AdminLoginProps {
  onNavigate: (path: string) => void;
}

export function AdminLogin({ onNavigate }: AdminLoginProps) {
  const { isAdminAuthenticated, requestLoginOtp, verifyLoginOtp } = usePortfolio();

  const [step, setStep] = useState<'credentials' | 'otp'>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [challengeId, setChallengeId] = useState('');
  const [otp, setOtp] = useState('');
  const [otpMessage, setOtpMessage] = useState('');
  const [previewOtpCode, setPreviewOtpCode] = useState<string | undefined>(undefined);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAdminAuthenticated) {
      onNavigate('/admin');
    }
  }, [isAdminAuthenticated, onNavigate]);

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await requestLoginOtp(email.trim(), password);
    setSubmitting(false);

    if (res.ok && res.challengeId) {
      setChallengeId(res.challengeId);
      setOtp('');
      setOtpMessage(
        res.message || `6-digit verification OTP sent to ${res.email || email.trim()}`
      );
      setPreviewOtpCode(res.previewOtp);
      setStep('otp');
    } else {
      setError(res.error || 'Invalid Admin email or password.');
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (otp.trim().length !== 6) {
      setError('Please 6-digit OTP code enter karein.');
      return;
    }
    setSubmitting(true);
    const res = await verifyLoginOtp(challengeId, otp.trim());
    setSubmitting(false);

    if (res.ok) {
      onNavigate('/admin');
    } else {
      setError(res.error || 'Galat OTP code! Please dobara check karein.');
    }
  };

  const handleResendOtp = async () => {
    setError('');
    setSubmitting(true);
    const res = await requestLoginOtp(email.trim(), password);
    setSubmitting(false);
    if (res.ok && res.challengeId) {
      setChallengeId(res.challengeId);
      setOtp('');
      setPreviewOtpCode(res.previewOtp);
      setOtpMessage('Naya 6-digit OTP bhej diya gaya hai!');
    } else {
      setError(res.error || 'OTP resend nahi ho paya.');
    }
  };

  return (
    <div className="relative min-h-screen bg-[#F5F1EB] text-[#1F1916] flex flex-col justify-center items-center p-5">
      <HexBackground3D />

      <div className="relative z-10 w-full max-w-md">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-[#6E625B] hover:text-[#5C1D24] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Portfolio Website</span>
        </button>

        <div className="editorial-card rounded-2xl p-8 sm:p-9">
          <div className="text-center mb-7">
            <div className="w-12 h-12 rounded-xl bg-[#5C1D24] text-[#FAF8F5] flex items-center justify-center mx-auto mb-4 shadow-sm">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <p className="text-[11px] font-semibold tracking-[0.16em] text-[#5C1D24] uppercase mb-1">
              MANDEEP CHAUDHARY &bull; CMS
            </p>
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1F1916]">
              {step === 'credentials' ? 'Admin Control Login' : 'Verify Email OTP'}
            </h1>
            <p className="mt-2 text-xs text-[#6E625B]">
              {step === 'credentials'
                ? 'Restricted exclusively to the authorized Admin account.'
                : `Enter the 6-digit verification OTP sent to ${email}`}
            </p>
          </div>

          {step === 'credentials' ? (
            <form onSubmit={handleCredentialsSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-login-email"
                  className="block text-xs font-semibold text-[#1F1916] mb-1.5"
                >
                  Admin Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#8A7D74] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-login-email"
                    type="email"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter authorized admin email"
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#DED5C8] text-sm text-[#1F1916] placeholder:text-[#A3978E] focus:outline-none focus:border-[#5C1D24] focus:ring-2 focus:ring-[#5C1D24]/15"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-login-password"
                  className="block text-xs font-semibold text-[#1F1916] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#8A7D74] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter admin password"
                    className="w-full pl-10 pr-11 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#DED5C8] text-sm text-[#1F1916] placeholder:text-[#A3978E] focus:outline-none focus:border-[#5C1D24] focus:ring-2 focus:ring-[#5C1D24]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#6E625B] hover:text-[#5C1D24] transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 rounded-lg bg-[#991B1B]/10 border border-[#991B1B]/25 text-xs font-medium text-[#7F1D1D]"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 px-5 rounded-xl bg-[#5C1D24] hover:bg-[#451319] disabled:opacity-60 text-[#FAF8F5] text-sm font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-sm"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying &amp; Sending OTP...</span>
                  </>
                ) : (
                  <span>Verify &amp; Send Email OTP</span>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleOtpSubmit} className="space-y-4">
              {otpMessage && (
                <div className="p-3.5 rounded-xl bg-[#166534]/10 border border-[#166534]/25 text-xs text-[#14532D] space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{otpMessage}</span>
                  </div>
                  {previewOtpCode && (
                    <div className="mt-2 pt-2 border-t border-[#166534]/20 flex items-center justify-between">
                      <span className="text-[11px] text-[#14532D]/90">
                        Instant Email Inbox OTP Code:
                      </span>
                      <button
                        type="button"
                        onClick={() => setOtp(previewOtpCode)}
                        className="px-2.5 py-1 rounded bg-[#5C1D24] text-[#FAF8F5] font-mono text-sm font-bold tracking-widest cursor-pointer"
                        title="Click to auto-fill OTP"
                      >
                        {previewOtpCode}
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-otp-input"
                  className="block text-xs font-semibold text-[#1F1916] mb-1.5"
                >
                  Enter 6-Digit Email OTP
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#8A7D74] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-otp-input"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                    autoFocus
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                    placeholder="••••••"
                    className="w-full pl-10 pr-4 py-3 rounded-lg bg-[#FFFFFF] border border-[#DED5C8] text-center font-mono text-lg font-bold tracking-[0.35em] text-[#1F1916] placeholder:text-[#A3978E] focus:outline-none focus:border-[#5C1D24] focus:ring-2 focus:ring-[#5C1D24]/15"
                  />
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 rounded-lg bg-[#991B1B]/10 border border-[#991B1B]/25 text-xs font-medium text-[#7F1D1D]"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || otp.length !== 6}
                className="w-full py-3 px-5 rounded-xl bg-[#5C1D24] hover:bg-[#451319] disabled:opacity-60 text-[#FAF8F5] text-sm font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-sm"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying OTP...</span>
                  </>
                ) : (
                  <span>Verify OTP &amp; Login to Admin</span>
                )}
              </button>

              <div className="flex items-center justify-between pt-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep('credentials');
                    setError('');
                  }}
                  className="text-[#6E625B] hover:text-[#1F1916] font-medium cursor-pointer"
                >
                  &larr; Change Email / Password
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleResendOtp}
                  className="inline-flex items-center gap-1 text-[#5C1D24] font-semibold hover:underline cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Resend OTP</span>
                </button>
              </div>
            </form>
          )}

          <p className="mt-6 text-[11px] text-center text-[#8A7D74] leading-relaxed">
            Strict 2-Step Admin Protection: Only the authorized Admin email, password, and verified 6-digit OTP can access this panel.
          </p>
        </div>
      </div>
    </div>
  );
}

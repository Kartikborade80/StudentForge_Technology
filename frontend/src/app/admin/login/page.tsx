"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { BrandMark } from "@/components/Navbar";
import { apiFetch, setStoredToken } from "@/lib/api";
import { ProcessingModal } from "@/components/ui/LoadingStates";
import {
  ArrowRight,
  ExternalLink,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  // Step 2: Admin MFA State
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [mfaSetupRequired, setMfaSetupRequired] = useState(false);
  const [otpauthUri, setOtpauthUri] = useState("");
  const [manualSecret, setManualSecret] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [emailMasked, setEmailMasked] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [sendingOtp, setSendingOtp] = useState(false);

  useEffect(() => {
    if (!otpauthUri) {
      setQrDataUrl("");
      return;
    }
    QRCode.toDataURL(otpauthUri, { width: 180, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [otpauthUri]);

  const handleAdminPasswordStep = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfoMsg("");
    setLoading(true);
    try {
      const res = await apiFetch("/auth/admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || data.detail || "Invalid administrator credentials.");
      } else if (data.mfa_required) {
        setChallengeToken(data.challenge_token);
        setMfaSetupRequired(Boolean(data.mfa_setup_required));
        setOtpauthUri(data.otpauth_uri || "");
        setManualSecret(data.manual_secret || "");
        setEmailMasked(data.email_masked || "");
        setMfaCode("");
      } else if (data.access_token) {
        setStoredToken(data.access_token);
        router.push("/admin");
        router.refresh();
      }
    } catch {
      setError("Network error contacting Python FastAPI backend.");
    } finally {
      setLoading(false);
    }
  };

  const handleSendEmailOtp = async () => {
    if (!challengeToken) return;
    setSendingOtp(true);
    setError("");
    setInfoMsg("");
    try {
      const res = await apiFetch("/auth/admin-mfa/email-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challenge_token: challengeToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.detail || "Failed to send MFA email code.");
      } else {
        setInfoMsg(data.message || "Security code dispatched.");
      }
    } catch {
      setError("Unable to reach MFA endpoint.");
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challengeToken) return;
    setError("");
    setInfoMsg("");
    setLoading(true);
    try {
      const res = await apiFetch("/auth/admin-mfa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challenge_token: challengeToken,
          code: mfaCode.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || data.detail || "Invalid or expired MFA code.");
      } else {
        if (data.access_token) setStoredToken(data.access_token);
        router.push("/admin");
        router.refresh();
      }
    } catch {
      setError("Network error verifying MFA code.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen admin-gradient flex flex-col justify-between p-4 sm:p-8 text-white">
      <div className="mx-auto w-full max-w-6xl flex items-center justify-between">
        <div className="inline-flex items-center gap-2.5 text-white">
          <BrandMark />
          <span className="font-display text-lg font-bold tracking-tight">
            StudentForge Administration
          </span>
        </div>
        <a
          href="https://studentforge-technology.vercel.app"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-violet-200 hover:text-white"
        >
          Public Website
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      <div className="mx-auto my-8 w-full max-w-md">
        <div className="rounded-2xl bg-white p-7 sm:p-8 text-slate-900 card-elevated">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#150E3A] text-violet-300">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#5E24E4]">
                Isolated Corporate Control Center
              </span>
              <h1 className="font-display text-2xl font-bold text-slate-900">
                {challengeToken ? "Multi-Factor Verification" : "Administrator Login"}
              </h1>
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}
          {infoMsg && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
              {infoMsg}
            </div>
          )}

          {!challengeToken ? (
            <form onSubmit={handleAdminPasswordStep} className="mt-5 space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
                Authorized administrators only. Protected with rate limiting, brute-force lockout, and mandatory MFA.
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Admin ID or Email
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="kartikborade2006@gmail.com"
                  className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Administrator Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter administrator password"
                  className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#5E24E4] px-5 py-3 text-sm font-semibold text-white hover:bg-[#6E35F3] disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verifying administrator credentials...
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" />
                    Continue to MFA Verification
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyMfa} className="mt-5 space-y-4">
              {mfaSetupRequired && (
                <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-4 space-y-3 text-xs text-slate-700">
                  <div className="flex items-center gap-2 font-bold text-[#5E24E4]">
                    <Smartphone className="h-4 w-4" />
                    First-Time Authenticator App Setup
                  </div>
                  <p>
                    Scan this QR code with Google Authenticator, Microsoft Authenticator, or Authy, then enter the 6-digit code below.
                  </p>
                  {qrDataUrl && (
                    <div className="flex justify-center rounded-lg bg-white p-3 border border-slate-200">
                      <img src={qrDataUrl} alt="Admin MFA TOTP QR Code" width={160} height={160} />
                    </div>
                  )}
                  {manualSecret && (
                    <div className="rounded bg-white px-2.5 py-2 font-mono text-[11px] break-all border border-slate-200">
                      Setup Key: <strong>{manualSecret}</strong>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  6-Digit MFA Verification Code
                </label>
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  maxLength={6}
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="Enter 6-digit code"
                  className="h-12 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-center font-mono text-lg tracking-[0.25em] text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Use your Authenticator App TOTP code or request an email code for {emailMasked}.
                </p>
              </div>

              <button
                type="submit"
                disabled={loading || mfaCode.length < 6}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#5E24E4] px-5 py-3 text-sm font-semibold text-white hover:bg-[#6E35F3] disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verifying MFA security code...
                  </>
                ) : (
                  <>
                    <KeyRound className="h-4 w-4" />
                    Verify &amp; Open Admin Portal
                  </>
                )}
              </button>

              <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                <button
                  type="button"
                  disabled={sendingOtp}
                  onClick={handleSendEmailOtp}
                  className="inline-flex items-center gap-1 font-semibold text-[#5E24E4] hover:underline disabled:opacity-60 cursor-pointer"
                >
                  {sendingOtp ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Mail className="h-3.5 w-3.5" />
                  )}
                  {sendingOtp ? "Sending code..." : "Email 6-digit MFA code"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChallengeToken(null);
                    setMfaCode("");
                    setError("");
                  }}
                  className="text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Switch account
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      <div className="text-center text-xs text-slate-400">
        Private Administration Portal • Protected by RBAC, Rate Limiting &amp; MFA
      </div>
      <ProcessingModal
        open={loading}
        title={challengeToken ? "Verifying MFA security code..." : "Signing in securely..."}
        message="Validating administrator session and audit controls."
      />
    </div>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { Calendar, Check, KeyRound, Lock, Mail, User } from "lucide-react";

import {
  ApiError,
  forgotPassword,
  loginWithPassword,
  registerAccount,
  requestEmailLogin,
  resetPassword,
  sendEmailOtp,
  setPassword as setAccountPassword,
  verifyEmailOtp,
} from "@/lib/api/auth";
import { Button } from "@/components/ui/Button";
import { Field, PasswordField } from "@/components/ui/Field";

export type Step = "email" | "otp" | "signup" | "password" | "set-password" | "forgot" | "reset" | "success";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// The register endpoint returns a flat { detail } string, not per-field
// errors -- map its known messages back to the field they're about so
// that field gets the red-boundary treatment instead of a generic banner.
function registerErrorField(message: string): "email" | "password" | "dateOfBirth" | null {
  const m = message.toLowerCase();
  if (m.includes("email")) return "email";
  if (m.includes("password")) return "password";
  if (m.includes("date_of_birth") || m.includes("date of birth")) return "dateOfBirth";
  return null;
}

/** Email-OTP first, password second. Drives sign-in, sign-up, forgot and
 * reset password against the real accounts API (backend/accounts) -- one
 * state machine so the step logic lives in exactly one place. */
export function AuthFlow({
  onSuccess,
  initialStep = "email",
  onRefreshAuth,
}: {
  onSuccess: () => void;
  initialStep?: Step;
  onRefreshAuth?: () => Promise<void> | void;
}) {
  const [step, setStepState] = useState<Step>(initialStep);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPasswordValue] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  function setStep(next: Step) {
    setStepState(next);
    setError(null);
    setFieldErrors({});
  }

  function succeed() {
    setStep("success");
    setTimeout(onSuccess, 1100);
  }

  function clearFieldError(key: string) {
    setFieldErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  function checkEmail(e: FormEvent) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!EMAIL_PATTERN.test(trimmed)) {
      setError("Enter a valid email address.");
      return;
    }
    run(async () => {
      const result = await requestEmailLogin(trimmed);
      setNotice(null);
      if (result.status === "otp_sent") {
        setCode("");
        setStep("password");
      } else {
        setStep("signup");
      }
    });
  }

  async function submitSignup(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setBusy(true);
    try {
      await registerAccount({
        email,
        password,
        date_of_birth: dateOfBirth,
        first_name: firstName || undefined,
        last_name: lastName || undefined,
      });
      await onRefreshAuth?.();
      succeed();
    } catch (e) {
      const message = e instanceof Error ? e.message : "Something went wrong.";
      const status = e instanceof ApiError ? e.status : undefined;
      const field = status === 400 ? registerErrorField(message) : null;
      if (field) setFieldErrors({ [field]: message });
      else setError(message);
      setBusy(false);
    }
  }

  function verifyOtp(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      const me = await verifyEmailOtp(email, code);
      await onRefreshAuth?.();
      if (me.has_password) succeed();
      else setStep("set-password");
    });
  }

  function signInWithPassword(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      await loginWithPassword(email, password);
      await onRefreshAuth?.();
      succeed();
    });
  }

  function finishSetPassword(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      await setAccountPassword(password);
      await onRefreshAuth?.();
      succeed();
    });
  }

  function sendResetCode(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      await forgotPassword(email);
      setCode("");
      setStep("reset");
    });
  }

  function confirmReset(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      await resetPassword(email, code, password);
      setPasswordValue("");
      setNotice("Password updated — sign in with it below.");
      setStep("password");
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {notice && <p className="rounded-lg bg-success-soft px-3 py-2 text-sm text-success">{notice}</p>}
      {error && <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}

      {step === "success" && (
        <div className="flex flex-col items-center gap-4 py-8 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white">
            <Check size={26} strokeWidth={2.5} />
          </span>
          <p className="text-base font-medium text-ink">You&apos;re all set</p>
        </div>
      )}

      {step === "email" && (
        <form onSubmit={checkEmail} noValidate className="flex flex-col gap-4">
          <Field
            label="Work email"
            icon={Mail}
            autoFocus
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
          />
          <Button type="submit" loading={busy} className="w-full">
            Continue
          </Button>
          <p className="flex items-center justify-center gap-1.5 text-xs text-muted">
            <Lock size={12} strokeWidth={2} />
            Your credentials are encrypted in transit
          </p>
        </form>
      )}

      {step === "otp" && (
        <form onSubmit={verifyOtp} className="flex flex-col gap-4">
          <p className="text-sm text-muted">
            Enter the 6-digit code sent to <span className="text-ink">{email}</span>.
          </p>
          <Field
            label="Verification code"
            icon={KeyRound}
            required
            autoFocus
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            placeholder="6-digit code"
          />
          <Button type="submit" loading={busy} className="w-full">
            Verify &amp; continue
          </Button>
          <div className="flex justify-between text-sm">
            <button type="button" onClick={() => setStep("password")} className="cursor-pointer text-muted underline underline-offset-2 hover:text-ink">
              Change email
            </button>
            <button
              type="button"
              onClick={() =>
                run(async () => {
                  await sendEmailOtp(email);
                })
              }
              className="cursor-pointer text-muted underline underline-offset-2 hover:text-ink"
            >
              Resend code
            </button>
          </div>
        </form>
      )}

      {step === "signup" && (
        <form onSubmit={submitSignup} noValidate className="flex flex-col gap-4">
          <Field label="Work email" icon={Mail} readOnly value={email} error={fieldErrors.email} />
          <PasswordField
            label="Create a password"
            required
            minLength={8}
            autoFocus
            value={password}
            onChange={(e) => {
              setPasswordValue(e.target.value);
              clearFieldError("password");
            }}
            placeholder="Minimum 8 characters"
            error={fieldErrors.password}
          />
          <Field
            label="Date of birth"
            icon={Calendar}
            required
            type="date"
            value={dateOfBirth}
            onChange={(e) => {
              setDateOfBirth(e.target.value);
              clearFieldError("dateOfBirth");
            }}
            error={fieldErrors.dateOfBirth}
          />
          <div className="grid grid-cols-2 gap-3">
            <Field label="First name" icon={User} value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Optional" />
            <Field label="Last name" icon={User} value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Optional" />
          </div>
          <Button type="submit" loading={busy} className="w-full">
            Create account
          </Button>
          <button type="button" onClick={() => setStep("email")} className="cursor-pointer text-center text-sm text-muted underline underline-offset-2 hover:text-ink">
            Use a different email
          </button>
        </form>
      )}

      {step === "password" && (
        <form onSubmit={signInWithPassword} className="flex flex-col gap-4">
          <Field label="Work email" icon={Mail} readOnly type="email" value={email} />
          <PasswordField label="Password" required autoFocus value={password} onChange={(e) => setPasswordValue(e.target.value)} placeholder="Password" />
          <Button type="submit" loading={busy} className="w-full">
            Sign in
          </Button>
          <button
            type="button"
            onClick={() =>
              run(async () => {
                await sendEmailOtp(email);
                setCode("");
                setStep("otp");
              })
            }
            className="cursor-pointer text-center text-sm text-muted underline underline-offset-2 hover:text-ink"
          >
            Sign in with a one-time code instead
          </button>
          <div className="flex items-center justify-between text-sm">
            <button type="button" onClick={() => setStep("forgot")} className="cursor-pointer text-muted underline underline-offset-2 hover:text-ink">
              Forgot password?
            </button>
            <button type="button" onClick={() => setStep("email")} className="cursor-pointer text-muted underline underline-offset-2 hover:text-ink">
              Use a different email
            </button>
          </div>
        </form>
      )}

      {step === "set-password" && (
        <form onSubmit={finishSetPassword} className="flex flex-col gap-4">
          <p className="text-sm text-muted">You&apos;re signed in. Set a password so you can also sign in without a code next time.</p>
          <PasswordField label="New password" required minLength={8} autoFocus value={password} onChange={(e) => setPasswordValue(e.target.value)} placeholder="Minimum 8 characters" />
          <Button type="submit" loading={busy} className="w-full">
            Set password
          </Button>
          <button type="button" onClick={onSuccess} className="cursor-pointer text-center text-sm text-muted underline underline-offset-2 hover:text-ink">
            Skip for now
          </button>
        </form>
      )}

      {step === "forgot" && (
        <form onSubmit={sendResetCode} className="flex flex-col gap-4">
          <Field label="Work email" icon={Mail} required autoFocus type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
          <Button type="submit" loading={busy} className="w-full">
            Send reset code
          </Button>
          <button type="button" onClick={() => setStep("password")} className="cursor-pointer text-center text-sm text-muted underline underline-offset-2 hover:text-ink">
            Back to sign in
          </button>
        </form>
      )}

      {step === "reset" && (
        <form onSubmit={confirmReset} className="flex flex-col gap-4">
          <p className="text-sm text-muted">
            Enter the reset code sent to <span className="text-ink">{email}</span>.
          </p>
          <Field label="Verification code" icon={KeyRound} required autoFocus inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="6-digit code" />
          <PasswordField label="New password" required minLength={8} value={password} onChange={(e) => setPasswordValue(e.target.value)} placeholder="Minimum 8 characters" />
          <Button type="submit" loading={busy} className="w-full">
            Reset password
          </Button>
        </form>
      )}
    </div>
  );
}

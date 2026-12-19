import { useState, useEffect, type FormEvent } from "react";
import {
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Smartphone,
  LockKeyhole,
  Check,
  IndianRupee,
  Fingerprint,
} from "lucide-react";
import {
  demo,
  configError,
  phoneSchema,
  sendCode,
  verifyCode,
  maskPhone,
  clearChallenge,
  sandboxCode,
  type Profile,
} from "../lib/supabase";
import { demoPhone } from "../lib/mockData";
import { Brand } from "../components/layout/PaytmHeader";
export function AuthPage({
  signedIn,
}: {
  signedIn: (profile: Profile) => void;
}) {
  const [number, setNumber] = useState(""),
    [register, setRegister] = useState(false),
    [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [seconds, setSeconds] = useState(0);
  useEffect(() => () => clearChallenge(), []);
  useEffect(() => {
    if (!seconds) return;
    const t = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);
  async function requestCode() {
    if (!phoneSchema.safeParse(number).success) {
      setError("Enter a 10-digit Indian mobile number starting with 6–9.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await sendCode(number, register);
      setSent(true);
      setSeconds(30);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please retry.");
    } finally {
      setBusy(false);
    }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    if (!sent) {
      await requestCode();
      return;
    }
    const input = e.currentTarget.elements.namedItem(
      "code",
    ) as HTMLInputElement;
    const value = input.value;
    input.value = "";
    setBusy(true);
    setError("");
    try {
      signedIn(await verifyCode(number, value));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please retry.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-shell">
      <div className="auth-card">
        <section className="art">
          <div className="art-tag">
            <ShieldCheck size={18} /> RAKSHAK AI
          </div>
          <div className="orbit" aria-hidden="true">
            <div className="emblem">
              <ShieldCheck strokeWidth={1.55} />
            </div>
            <i>
              <IndianRupee />
            </i>
            <i>
              <Fingerprint />
            </i>
            <i>
              <Check />
            </i>
          </div>
          <div>
            <h2>
              Check before
              <br />
              you pay<span>.</span>
            </h2>
            <p>
              Review the recipient, amount and risk signals before you decide.
            </p>
          </div>
        </section>
        <section className="auth-fields">
          <Brand />
          <h1>
            {sent
              ? "Verify your number"
              : register
                ? "Create your account"
                : "Welcome back"}
          </h1>
          <p className="muted">
            {sent
              ? (demo
                  ? "Demo verification for "
                  : "Enter the SMS code sent to ") + maskPhone(number)
              : "Use your mobile number to " +
                (register ? "register." : "sign in.")}
          </p>
          {!sent && (
            <div className="tabs">
              {["Sign In", "Register"].map((label, i) => (
                <button
                  key={label}
                  disabled={busy}
                  aria-pressed={register === !!i}
                  onClick={() => {
                    setRegister(!!i);
                    setError("");
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <form onSubmit={submit} noValidate>
            {sent ? (
              <>
                <button
                  type="button"
                  className="textlink"
                  disabled={busy}
                  onClick={() => {
                    setSent(false);
                    clearChallenge();
                    setError("");
                  }}
                >
                  <ArrowLeft size={16} />
                  Change number
                </button>
                <label htmlFor="code">6-digit code</label>
                <input
                  key="code"
                  className="code"
                  id="code"
                  name="code"
                  autoFocus
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="••••••"
                  disabled={busy}
                />
              </>
            ) : (
              <>
                <label htmlFor="mobile">Mobile number</label>
                <div className="phone-input">
                  <Smartphone size={18} />
                  <span>+91</span>
                  <input
                    key="mobile"
                    id="mobile"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    value={number}
                    placeholder="Enter 10 digits"
                    maxLength={10}
                    onChange={(e) =>
                      setNumber(e.target.value.replace(/\D/g, "").slice(0, 10))
                    }
                    disabled={busy}
                  />
                </div>
              </>
            )}
            {(error || configError) && (
              <p role="alert">{error || configError}</p>
            )}
            {demo && !configError && (
              <div className="demo-info">
                <b>Local demo</b>
                {sent ? (
                  <span>
                    Use code <strong>{sandboxCode}</strong>. No SMS was sent.
                  </span>
                ) : (
                  <>
                    <span>No real number or SMS needed.</span>
                    <button
                      disabled={busy}
                      type="button"
                      onClick={() => setNumber(demoPhone)}
                    >
                      Use demo number
                    </button>
                  </>
                )}
              </div>
            )}
            <button className="primary w-full" disabled={busy || !!configError}>
              {busy
                ? "Please wait…"
                : sent
                  ? "Verify & continue"
                  : demo
                    ? "Get demo code"
                    : "Send OTP"}
              <ArrowRight size={19} />
            </button>
            {sent && (
              <button
                className="textlink"
                type="button"
                disabled={busy || seconds > 0}
                onClick={requestCode}
              >
                {seconds ? "Resend in " + seconds + "s" : "Resend code"}
              </button>
            )}
          </form>
          <small>
            <LockKeyhole size={14} /> Never share your OTP or UPI PIN.
          </small>
        </section>
      </div>
      <footer>Independent hackathon demo · No real payments</footer>
    </main>
  );
}

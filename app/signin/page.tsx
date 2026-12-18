"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { displayPhone } from "@/lib/shared";

const DEV_HINT = process.env.NODE_ENV !== "production";

export default function SignInPage() {
  const router = useRouter();
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(24);
  const boxes = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (step !== "code") return;
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [step, secondsLeft]);

  useEffect(() => {
    if (step === "code") boxes.current[0]?.focus();
  }, [step]);

  async function requestCode(event?: React.FormEvent) {
    event?.preventDefault();
    setError("");
    setBusy(true);
    const response = await fetch("/api/auth/request-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone }),
    });
    const data = await response.json();
    setBusy(false);

    if (!response.ok) {
      setError(data.error ?? "Could not send the code.");
      return;
    }
    setDigits(Array(6).fill(""));
    setSecondsLeft(24);
    setStep("code");
  }

  async function submitCode(code: string) {
    setBusy(true);
    setError("");
    const response = await fetch("/api/auth/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, code }),
    });
    const data = await response.json();
    setBusy(false);

    if (!response.ok) {
      setError(data.error ?? "Could not sign you in.");
      setDigits(Array(6).fill(""));
      boxes.current[0]?.focus();
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  function setDigit(index: number, value: string) {
    const cleaned = value.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    const next = [...digits];
    cleaned.split("").forEach((char, offset) => {
      if (index + offset < 6) next[index + offset] = char;
    });
    setDigits(next);

    const lastFilled = Math.min(index + cleaned.length, 5);
    boxes.current[lastFilled]?.focus();

    if (next.every((digit) => digit !== "")) {
      submitCode(next.join(""));
    }
  }

  async function pasteCode() {
    try {
      const text = await navigator.clipboard.readText();
      const code = text.replace(/\D/g, "").slice(0, 6);
      if (code.length === 6) {
        setDigits(code.split(""));
        submitCode(code);
      }
    } catch {
      setError("Your browser did not let us read the clipboard. Type the six digits.");
    }
  }

  const code = digits.join("");

  return (
    <main className="page">
      <div className="column" style={{ paddingTop: 24 }}>
        <ChatMark />

        {step === "phone" ? (
          <form onSubmit={requestCode} className="stack" style={{ marginTop: 28 }}>
            <div>
              <h1>Let&apos;s get you in</h1>
              <p className="lede">Your number, then a code by text. No password to remember.</p>
            </div>

            <label className="field">
              <span>Your phone number</span>
              <div className="row" style={{ gap: 8 }}>
                <span className="pill" style={{ padding: "13px 12px", fontSize: 15 }}>
                  +233
                </span>
                <input
                  className="input"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="024 555 0198"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  required
                />
              </div>
            </label>

            {error ? <p className="notice notice-error">{error}</p> : null}

            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? "Sending…" : "Send the code"}
            </button>

            <p className="footer-note">New here? This makes your account.</p>

            {DEV_HINT ? (
              <p className="notice small">
                Local development: the code is printed in the terminal running the app. The fixed
                code <strong>123456</strong> also works. On a deployed copy, set KEPT_DEV_CODE.
              </p>
            ) : null}
          </form>
        ) : (
          <div className="stack" style={{ marginTop: 28 }}>
            <div>
              <h1>Check your phone</h1>
              <p className="lede">We sent a six-digit code. Type it in and you are in.</p>
            </div>

            <div className="row-between">
              <span className="pill">
                <span style={{ color: "var(--muted)" }}>Sent to</span>
                <strong style={{ color: "var(--ink)" }}>{displayPhone(phone)}</strong>
              </span>
              <button type="button" className="btn-ghost" onClick={() => setStep("phone")}>
                Change
              </button>
            </div>

            <div className="row" style={{ gap: 8, justifyContent: "space-between" }}>
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(element) => {
                    boxes.current[index] = element;
                  }}
                  className="input"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  maxLength={6}
                  value={digit}
                  onChange={(event) => setDigit(index, event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Backspace" && !digits[index] && index > 0) {
                      boxes.current[index - 1]?.focus();
                    }
                  }}
                  aria-label={`Digit ${index + 1}`}
                  style={{
                    textAlign: "center",
                    padding: "16px 0",
                    fontFamily: "var(--serif)",
                    fontSize: 24,
                    width: "100%",
                  }}
                />
              ))}
            </div>

            <div className="row-between small">
              <button
                type="button"
                className="btn-ghost"
                disabled={secondsLeft > 0 || busy}
                onClick={() => requestCode()}
                style={{ color: secondsLeft > 0 ? "var(--muted)" : undefined }}
              >
                {secondsLeft > 0 ? `Send it again in 0:${String(secondsLeft).padStart(2, "0")}` : "Send it again"}
              </button>
              <button type="button" className="btn-ghost" onClick={pasteCode}>
                Paste the code
              </button>
            </div>

            {error ? <p className="notice notice-error">{error}</p> : null}

            <p className="small muted" style={{ marginBottom: 0 }}>
              Codes expire after 10 minutes. We never ask for a password.
            </p>

            <button
              className="btn btn-primary"
              type="button"
              disabled={busy || code.length !== 6}
              onClick={() => submitCode(code)}
            >
              {busy ? "Signing you in…" : "Sign in"}
            </button>

            <p className="footer-note">New here? This makes your account.</p>

            {DEV_HINT ? (
              <p className="notice small">
                Local development: the code is printed in the terminal running the app. The fixed
                code <strong>123456</strong> also works. On a deployed copy, set KEPT_DEV_CODE.
              </p>
            ) : null}
          </div>
        )}
      </div>
    </main>
  );
}

function ChatMark() {
  return (
    <div
      aria-hidden="true"
      style={{
        width: 46,
        height: 46,
        borderRadius: 16,
        background: "var(--cream)",
        border: "1px solid var(--line)",
        display: "grid",
        placeItems: "center",
      }}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--terracotta)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.5 8.6 8.6 0 0 1-3.8-.9L3 21l1.9-5.2a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5z" />
      </svg>
    </div>
  );
}

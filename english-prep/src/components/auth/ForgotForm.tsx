"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type SubmitEvent, type ReactNode } from "react";
import { KeyRound, RefreshCw, Send } from "lucide-react";
import { Feedback, TimerBadge } from "@/components/ui";
import { LAST_LOGIN_KEY, RESET_CODE_MAX_ATTEMPTS, RESET_CODE_TTL_SECONDS, resetRequestSchema } from "@/lib/auth/shared";
import { reloadTo } from "@/lib/auth/navigate";
import { useStored } from "@/lib/storage";
import { firstIssue, postAuth } from "./auth-api";
import { AuthCard, Field } from "./AuthCard";

/** Display-only countdown; the server keeps the real code, its expiry and the attempt count. */
interface ResetTimer {
  deadline: number;
  attemptsLeft: number;
}

const RESET_TIMER_KEY = "ep.auth.resetTimer.v1";
const NO_TIMER: ResetTimer = { deadline: 0, attemptsLeft: RESET_CODE_MAX_ATTEMPTS };
const NO_LOGIN = "";
const TICK_MS = 1000;
const WARN_AT_SECONDS = 60;

interface ResetFields {
  code: string;
  password: string;
  repeat: string;
}

const EMPTY_FIELDS: ResetFields = { code: "", password: "", repeat: "" };

/** Seconds until `deadline`, ticking once a second while it is in the future. */
function useSecondsLeft(deadline: number): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!deadline) return;
    const tick = (): void => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(() => {
      tick();
      if (Date.now() >= deadline) window.clearInterval(id);
    }, TICK_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [deadline]);
  if (!deadline || now === null) return null;
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

export function ForgotForm({ botUsername }: { botUsername: string }): ReactNode {
  const params = useSearchParams();
  const [lastLogin] = useStored<string>(LAST_LOGIN_KEY, NO_LOGIN);
  const [timer, setTimer] = useStored<ResetTimer>(RESET_TIMER_KEY, NO_TIMER);
  const [typed, setTyped] = useState<string | null>(null);
  const [fields, setFields] = useState<ResetFields>(EMPTY_FIELDS);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  const username = typed ?? params.get("u") ?? lastLogin;
  const secondsLeft = useSecondsLeft(timer.deadline);
  const expired = secondsLeft === 0;
  const outOfAttempts = timer.attemptsLeft <= 0;
  const botUrl = `https://t.me/${botUsername}?start=kod`;

  function startTimer(): void {
    setTimer({ deadline: Date.now() + RESET_CODE_TTL_SECONDS * 1000, attemptsLeft: RESET_CODE_MAX_ATTEMPTS });
    setError(null);
    setFields((prev) => ({ ...prev, code: "" }));
  }

  function update(key: keyof ResetFields, value: string): void {
    setFields((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const parsed = resetRequestSchema.safeParse({ username, code: fields.code, password: fields.password });
    if (!parsed.success) {
      setError(firstIssue(parsed));
      return;
    }
    if (fields.password !== fields.repeat) {
      setError("Parollar bir xil emas");
      return;
    }
    setPending(true);
    setError(null);
    const result = await postAuth("/api/auth/reset", parsed.data);
    setPending(false);
    if (!result.ok) {
      setError(result.error ?? null);
      if (result.attemptsLeft !== undefined) setTimer((prev) => ({ ...prev, attemptsLeft: result.attemptsLeft ?? 0 }));
      return;
    }
    setTimer(NO_TIMER);
    setDone(true);
    reloadTo("/");
  }

  if (!botUsername) {
    return (
      <AuthCard title="Parolni tiklash" subtitle="Telegram bot orqali">
        <Feedback tone="warning">Bot hali sozlanmagan. Keyinroq urinib koʻring.</Feedback>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Parolni tiklash" subtitle="Telegram bot orqali, 6 xonali kod bilan">
      <div className="flex flex-col gap-2 rounded-box bg-base-200 p-3 text-sm">
        <p>
          <b>1.</b> Botni oching va <b>Start</b> bosing (yoki <code>/kod</code> yuboring). Bot 6 xonali kod beradi.
        </p>
        <a className="btn btn-primary btn-sm" href={botUrl} target="_blank" rel="noopener noreferrer" onClick={startTimer}>
          <Send className="size-4" /> Botga oʻtish (@{botUsername})
        </a>
        <p className="text-xs text-base-content/60">Bot kodni faqat roʻyxatdan oʻtishda yozilgan Telegram akkauntga beradi.</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {secondsLeft !== null ? <TimerBadge seconds={secondsLeft} warnAt={WARN_AT_SECONDS} /> : <span className="badge badge-ghost">⏱ Kod 5 daqiqa amal qiladi</span>}
        <span className={`badge ${outOfAttempts ? "badge-error" : "badge-neutral badge-soft"}`}>
          Urinishlar: {Math.max(0, timer.attemptsLeft)}/{RESET_CODE_MAX_ATTEMPTS}
        </span>
        <button className="btn btn-ghost btn-xs ml-auto" type="button" onClick={startTimer}>
          <RefreshCw className="size-3.5" /> Yangi kod oldim
        </button>
      </div>

      {expired || outOfAttempts ? (
        <Feedback tone="warning">
          {outOfAttempts ? "3 marta xato kiritildi." : "Kod muddati tugadi."} Botda <code>/kod</code> yuborib, yangi kod oling va «Yangi kod oldim»ni bosing.
        </Feedback>
      ) : null}

      <form className="flex flex-col gap-3" onSubmit={submit}>
        <p className="text-sm">
          <b>2.</b> Kodni va yangi parolni kiriting.
        </p>
        <Field label="Login">
          <input className="input w-full" autoComplete="username" autoCapitalize="none" value={username} onChange={(e) => setTyped(e.target.value)} required />
        </Field>
        <Field label="Botdan kelgan kod">
          <input
            className="input w-full font-mono text-lg tracking-[0.4em]"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="______"
            value={fields.code}
            onChange={(e) => update("code", e.target.value.replace(/\D/g, ""))}
            required
          />
        </Field>
        <Field label="Yangi parol" hint="Kamida 8 ta belgi">
          <input className="input w-full" type="password" autoComplete="new-password" value={fields.password} onChange={(e) => update("password", e.target.value)} required />
        </Field>
        <Field label="Yangi parolni takrorlang">
          <input className="input w-full" type="password" autoComplete="new-password" value={fields.repeat} onChange={(e) => update("repeat", e.target.value)} required />
        </Field>
        {error ? <Feedback tone="error">{error}</Feedback> : null}
        {done ? <Feedback tone="success">Parol yangilandi. Kirilmoqda…</Feedback> : null}
        <button className="btn btn-primary mt-1" type="submit" disabled={pending || done || expired || outOfAttempts}>
          {pending ? <span className="loading loading-spinner loading-sm" /> : <KeyRound className="size-4" />} Parolni yangilash
        </button>
      </form>
      <Link className="link link-primary text-sm" href="/login">
        Kirish sahifasiga qaytish
      </Link>
    </AuthCard>
  );
}

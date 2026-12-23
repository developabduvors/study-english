"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type SubmitEvent, type ReactNode } from "react";
import { UserPlus } from "lucide-react";
import { Feedback } from "@/components/ui";
import { LAST_LOGIN_KEY, signupRequestSchema } from "@/lib/auth/shared";
import { reloadTo } from "@/lib/auth/navigate";
import { writeStored } from "@/lib/storage";
import { firstIssue, postAuth } from "./auth-api";
import { AuthCard, Field } from "./AuthCard";

interface SignupFields {
  username: string;
  telegramUsername: string;
  password: string;
  repeat: string;
}

const EMPTY_FIELDS: SignupFields = { username: "", telegramUsername: "", password: "", repeat: "" };

export function SignupForm(): ReactNode {
  const invite = useSearchParams().get("invite") ?? "";
  const [fields, setFields] = useState<SignupFields>(EMPTY_FIELDS);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function update(key: keyof SignupFields, value: string): void {
    setFields((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const parsed = signupRequestSchema.safeParse({ invite, username: fields.username, password: fields.password, telegramUsername: fields.telegramUsername });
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
    const result = await postAuth("/api/auth/signup", parsed.data);
    if (!result.ok) {
      setPending(false);
      setError(result.error ?? null);
      return;
    }
    writeStored(LAST_LOGIN_KEY, "", parsed.data.username);
    reloadTo("/");
  }

  if (!invite) {
    return (
      <AuthCard title="Roʻyxatdan oʻtish" subtitle="Faqat taklif havolasi orqali">
        <Feedback tone="warning">Roʻyxatdan oʻtish faqat taklif havolasi orqali. Havolani sizni taklif qilgan odamdan soʻrang.</Feedback>
        <Link className="link link-primary text-sm" href="/login">
          Akkauntim bor — kirish
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Roʻyxatdan oʻtish" subtitle="Login, parol va Telegram username">
      <form className="flex flex-col gap-3" onSubmit={submit}>
        <Field label="Login" hint="Lotin harf, raqam yoki _ (3–24 ta). Masalan: ali_2008">
          <input className="input w-full" autoComplete="username" autoCapitalize="none" value={fields.username} onChange={(e) => update("username", e.target.value)} required />
        </Field>
        <Field label="Telegram username" hint="Parolni unutsangiz, bot kodni faqat shu Telegram akkauntga beradi. Telegram → Sozlamalar → Username.">
          <input className="input w-full" placeholder="@username" autoCapitalize="none" value={fields.telegramUsername} onChange={(e) => update("telegramUsername", e.target.value)} required />
        </Field>
        <Field label="Parol" hint="Kamida 8 ta belgi">
          <input className="input w-full" type="password" autoComplete="new-password" value={fields.password} onChange={(e) => update("password", e.target.value)} required />
        </Field>
        <Field label="Parolni takrorlang">
          <input className="input w-full" type="password" autoComplete="new-password" value={fields.repeat} onChange={(e) => update("repeat", e.target.value)} required />
        </Field>
        {error ? <Feedback tone="error">{error}</Feedback> : null}
        <button className="btn btn-primary mt-1" type="submit" disabled={pending}>
          {pending ? <span className="loading loading-spinner loading-sm" /> : <UserPlus className="size-4" />} Roʻyxatdan oʻtish
        </button>
      </form>
      <Link className="link link-primary text-sm" href="/login">
        Akkauntim bor — kirish
      </Link>
    </AuthCard>
  );
}

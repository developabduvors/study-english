"use client";

import Link from "next/link";
import { useState, type SubmitEvent, type ReactNode } from "react";
import { UserPlus } from "lucide-react";
import { Feedback } from "@/components/ui";
import { LAST_LOGIN_KEY, signupRequestSchema } from "@/lib/auth/shared";
import { reloadTo } from "@/lib/auth/navigate";
import { writeStored } from "@/lib/storage";
import { firstIssue, postAuth } from "./auth-api";
import { AuthCard, Field, PasswordInput } from "./AuthCard";

interface SignupFields {
  username: string;
  telegramUsername: string;
  password: string;
}

const EMPTY_FIELDS: SignupFields = { username: "", telegramUsername: "", password: "" };

export function SignupForm(): ReactNode {
  const [fields, setFields] = useState<SignupFields>(EMPTY_FIELDS);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function update(key: keyof SignupFields, value: string): void {
    setFields((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const parsed = signupRequestSchema.safeParse({ username: fields.username, password: fields.password, telegramUsername: fields.telegramUsername });
    if (!parsed.success) {
      setError(firstIssue(parsed));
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

  return (
    <AuthCard title="Roʻyxatdan oʻtish" subtitle="Bir daqiqalik ish">
      <form className="flex flex-col gap-3" onSubmit={submit}>
        <Field label="Login" hint="Masalan: ali_2008">
          <input className="input w-full" autoComplete="username" autoCapitalize="none" value={fields.username} onChange={(e) => update("username", e.target.value)} required />
        </Field>
        <Field label="Telegram username" hint="Parolni unutsangiz, kod shu Telegramga keladi">
          <input className="input w-full" placeholder="@username" autoCapitalize="none" value={fields.telegramUsername} onChange={(e) => update("telegramUsername", e.target.value)} required />
        </Field>
        <Field label="Parol" hint="Kamida 8 ta belgi">
          <PasswordInput autoComplete="new-password" value={fields.password} onChange={(value) => update("password", value)} />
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

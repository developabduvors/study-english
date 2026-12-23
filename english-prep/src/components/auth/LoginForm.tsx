"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type SubmitEvent, type ReactNode } from "react";
import { LogIn } from "lucide-react";
import { Feedback } from "@/components/ui";
import { LAST_LOGIN_KEY, loginRequestSchema, safeNextPath } from "@/lib/auth/shared";
import { reloadTo } from "@/lib/auth/navigate";
import { useStored } from "@/lib/storage";
import { firstIssue, postAuth } from "./auth-api";
import { AuthCard, Field } from "./AuthCard";

const NO_LOGIN = "";

export function LoginForm(): ReactNode {
  const params = useSearchParams();
  // The last used login is remembered in localStorage; the password never is.
  const [lastLogin, setLastLogin] = useStored<string>(LAST_LOGIN_KEY, NO_LOGIN);
  const [typed, setTyped] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const username = typed ?? lastLogin;

  async function submit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const parsed = loginRequestSchema.safeParse({ username, password });
    if (!parsed.success) {
      setError(firstIssue(parsed));
      return;
    }
    setPending(true);
    setError(null);
    const result = await postAuth("/api/auth/login", parsed.data);
    if (!result.ok) {
      setPending(false);
      setError(result.error ?? null);
      return;
    }
    setLastLogin(parsed.data.username);
    reloadTo(safeNextPath(params.get("next")));
  }

  return (
    <AuthCard title="Kirish" subtitle="English Prep — login va parolingizni kiriting">
      <form className="flex flex-col gap-3" onSubmit={submit}>
        <Field label="Login">
          <input className="input w-full" name="username" autoComplete="username" autoCapitalize="none" value={username} onChange={(e) => setTyped(e.target.value)} required />
        </Field>
        <Field label="Parol">
          <input className="input w-full" type="password" name="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        {error ? <Feedback tone="error">{error}</Feedback> : null}
        <button className="btn btn-primary mt-1" type="submit" disabled={pending}>
          {pending ? <span className="loading loading-spinner loading-sm" /> : <LogIn className="size-4" />} Kirish
        </button>
      </form>
      <div className="flex flex-col gap-1 text-sm">
        <Link className="link link-primary" href={username ? `/forgot?u=${encodeURIComponent(username.trim().toLowerCase())}` : "/forgot"}>
          Parolni unutdingizmi?
        </Link>
        <span className="text-base-content/60">
          Akkaunt yoʻqmi?{" "}
          <Link className="link link-primary font-semibold" href="/signup">
            Roʻyxatdan oʻtish
          </Link>
        </span>
      </div>
    </AuthCard>
  );
}

"use client";

import { useState, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";

export function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }): ReactNode {
  return (
    <section className="card w-full max-w-md bg-base-100 shadow-xl">
      <div className="card-body gap-4">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-primary to-secondary text-lg font-black text-primary-content">E</span>
          <div>
            <h1 className="text-xl font-extrabold leading-tight">{title}</h1>
            <p className="text-sm text-base-content/60">{subtitle}</p>
          </div>
        </div>
        {children}
      </div>
    </section>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }): ReactNode {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm font-semibold">{label}</span>
      {children}
      {hint ? <span className="text-xs text-base-content/60">{hint}</span> : null}
    </label>
  );
}

interface PasswordInputProps {
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
}

/** Password field with a show/hide toggle, so no "repeat password" field is needed. */
export function PasswordInput({ value, onChange, autoComplete }: PasswordInputProps): ReactNode {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        className="input w-full pr-11"
        type={visible ? "text" : "password"}
        name="password"
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
      />
      <button
        type="button"
        className="btn btn-ghost btn-sm btn-square absolute right-1 top-1/2 -translate-y-1/2"
        aria-label={visible ? "Parolni yashirish" : "Parolni koʻrsatish"}
        onClick={() => setVisible((prev) => !prev)}
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

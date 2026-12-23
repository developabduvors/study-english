import type { ReactNode } from "react";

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

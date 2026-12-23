"use client";

import { useEffect, useState, type ReactNode } from "react";
import { LogOut, UserRound } from "lucide-react";
import { reloadTo } from "@/lib/auth/navigate";

function readUsername(data: unknown): string | null {
  return typeof data === "object" && data !== null && "username" in data && typeof data.username === "string" ? data.username : null;
}

/** Signed-in login name and a logout button for the sidebar. */
export function AccountChip(): ReactNode {
  const [username, setUsername] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((response) => (response.ok ? response.json() : null))
      .then((data: unknown) => {
        if (active) setUsername(readUsername(data));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  async function logout(): Promise<void> {
    setLeaving(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    reloadTo("/login");
  }

  return (
    <div className="flex items-center gap-2 rounded-box bg-base-200 px-3 py-2 text-sm">
      <UserRound className="size-4 shrink-0 text-base-content/60" />
      <span className="min-w-0 truncate font-semibold">{username ?? "…"}</span>
      <button className="btn btn-ghost btn-xs ml-auto" type="button" onClick={logout} disabled={leaving}>
        <LogOut className="size-3.5" /> Chiqish
      </button>
    </div>
  );
}

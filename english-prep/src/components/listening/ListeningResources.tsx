import Link from "next/link";
import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { LISTENING_RESOURCES, RESOURCE_GROUPS, type ResourceKind } from "@/data/listening-resources";

const BADGE: Record<ResourceKind, string> = {
  open: "badge-success",
  free: "badge-info",
  official: "badge-primary",
};

/** Free and openly licensed listening books, podcasts and official IELTS practice. */
export function ListeningResources(): ReactNode {
  return (
    <div className="space-y-4">
      <div className="card bg-base-100">
        <div className="card-body gap-2 p-5 text-sm">
          <h2 className="card-title text-base">🎧 Ishda tinglash usuli (30 daqiqa)</h2>
          <ol className="list-inside list-decimal space-y-1">
            <li>Bitta epizodni avval matnsiz tingla — umumiy maʼnoni ushla.</li>
            <li>Tushunmagan 5 ta soʻzni yozib ol.</li>
            <li>Matn bilan qayta tingla, oʻsha soʻzlarni top.</li>
            <li>
              Bosh sahifadagi <Link href="/" className="link">“Ilovadan tashqari mashq”</Link> qatoriga +30 daq Listening qoʻsh — vaqting hisobga kirsin.
            </li>
          </ol>
        </div>
      </div>

      {RESOURCE_GROUPS.map((group) => (
        <section key={group.kind} className="space-y-2">
          <div>
            <h3 className="font-bold">{group.titleUz}</h3>
            <p className="text-xs text-base-content/60">{group.noteUz}</p>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {LISTENING_RESOURCES.filter((r) => r.kind === group.kind).map((r) => (
              <a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer" className="card bg-base-100 transition-shadow hover:shadow-md">
                <div className="card-body gap-1.5 p-4">
                  <p className="flex items-start justify-between gap-2 font-semibold">
                    {r.name}
                    <ExternalLink className="size-4 shrink-0 text-base-content/40" />
                  </p>
                  <div className="flex flex-wrap gap-1">
                    <span className={`badge badge-sm badge-soft ${BADGE[r.kind]}`}>{r.licence}</span>
                    <span className="badge badge-sm badge-ghost">{r.level}</span>
                  </div>
                  <p className="text-sm text-base-content/75">{r.howUz}</p>
                </div>
              </a>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

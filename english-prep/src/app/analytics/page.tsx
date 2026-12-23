import type { Metadata } from "next";
import { Analytics } from "@/components/analytics/Analytics";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Analitika — English Prep" };

export default function Page() {
  return (
    <>
      <PageHeader section="analytics" subtitle="Qancha vaqt shugʻullanding, qayerda oʻsding va qayerda hali zaifsan — raqamlar bilan." />
      <Analytics />
    </>
  );
}

import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { MistakeNotebook } from "@/components/mistakes/MistakeNotebook";

export const metadata: Metadata = { title: "Xatolar daftari — English Prep" };

export default function Page() {
  return (
    <>
      <PageHeader section="mistakes" subtitle="Barcha xatolaring shu yerda. Ularni yoʻqotmaguningcha takrorla." />
      <MistakeNotebook />
    </>
  );
}

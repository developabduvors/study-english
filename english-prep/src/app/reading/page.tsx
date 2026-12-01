import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { ReadingHub } from "@/components/reading/ReadingHub";

export const metadata: Metadata = { title: "Reading — English Prep" };

export default function Page() {
  return (
    <>
      <PageHeader section="reading" subtitle="Kontekstni tushunish va savolni toʻgʻri oʻqishni oʻrgan. Matnlar AI bilan cheksiz." />
      <ReadingHub />
    </>
  );
}

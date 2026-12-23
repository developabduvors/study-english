import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { VocabHub } from "@/components/vocabulary/VocabHub";

export const metadata: Metadata = { title: "Lugʻat — English Prep" };

export default function Page() {
  return (
    <>
      <PageHeader section="vocabulary" subtitle="Ustozning unitlari: Family, Body, Clothes, Describing people, Health. Kartochka, yozish va eshit-yoz diktanti." />
      <VocabHub />
    </>
  );
}

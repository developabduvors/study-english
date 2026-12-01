import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { SpeakingHub } from "@/components/speaking/SpeakingHub";

export const metadata: Metadata = { title: "Speaking — English Prep" };

export default function Page() {
  return (
    <>
      <PageHeader section="speaking" subtitle="Soʻzlarni bogʻlab, toʻxtamasdan gapirishni mashq qil. AI javobingni tahlil qiladi." />
      <SpeakingHub />
    </>
  );
}

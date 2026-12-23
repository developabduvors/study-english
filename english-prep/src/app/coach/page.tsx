import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { CoachChat } from "@/components/coach/CoachChat";

export const metadata: Metadata = { title: "AI Ustoz — English Prep" };

export default function Page() {
  return (
    <>
      <PageHeader section="coach" subtitle="Shaxsiy ustoz-agent: javobni darrov aytmaydi, oʻylashga majbur qiladi va seni eslab qoladi." />
      <CoachChat />
    </>
  );
}

import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { MockExam } from "@/components/mock/MockExam";

export const metadata: Metadata = { title: "Mock imtihon — English Prep" };

export default function Page() {
  return (
    <>
      <PageHeader section="mock" subtitle="Har safar yangi variant: hintlarsiz, vaqt bilan — haqiqiy imtihon sinovi." />
      <MockExam />
    </>
  );
}

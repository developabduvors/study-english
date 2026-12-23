import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { MurphyExam } from "@/components/murphy/MurphyExam";

export const metadata: Metadata = { title: "Blue Murphy — English Prep" };

export default function Page() {
  return (
    <>
      <PageHeader
        section="murphy"
        title="Blue Murphy — 145 unit test"
        subtitle="English Grammar in Use (blue) mavzulari boʻyicha test. Har unitga 12 ta savol, bitta savol ikki marta chiqmaydi."
      />
      <MurphyExam />
    </>
  );
}

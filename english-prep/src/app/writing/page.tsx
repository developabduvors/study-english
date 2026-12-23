import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { WritingHub } from "@/components/writing/WritingHub";

export const metadata: Metadata = { title: "Writing — English Prep" };

export default function Page() {
  return (
    <>
      <PageHeader section="writing" subtitle="Ustozingning strukturalari bilan gap tuz, vaqt bilan yoz va AI imtihonchidan baho ol." />
      <WritingHub />
    </>
  );
}

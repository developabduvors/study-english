import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { GrammarHub } from "@/components/grammar/GrammarHub";

export const metadata: Metadata = { title: "Grammar — English Prep" };

export default function Page() {
  return (
    <>
      <PageHeader section="grammar" subtitle="18 ta mavzu, oʻyin orqali. Xato qilsang — javob emas, qoida eslatiladi. AI har safar yangi savollar tuzadi." />
      <GrammarHub />
    </>
  );
}

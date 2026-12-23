import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { ListeningHub } from "@/components/listening/ListeningHub";

export const metadata: Metadata = { title: "Listening — English Prep" };

export default function Page() {
  return (
    <>
      <PageHeader section="listening" subtitle="IELTSʼdagidek: audio faqat 1 marta. Raqam, harf, forma, xarita — AI yangi dialoglar yozadi." />
      <ListeningHub />
    </>
  );
}

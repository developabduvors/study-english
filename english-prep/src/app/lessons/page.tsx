import type { Metadata } from "next";
import { LessonsHub } from "@/components/lessons/LessonsHub";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Agent darslar — English Prep" };

export default function Page() {
  return (
    <>
      <PageHeader section="lessons" subtitle="Agent zaif mavzungni topadi va oʻzi oʻrgatadi: hayotiy hikoya, esda qoladigan misollar, eslab qolish usuli va mashq." />
      <LessonsHub />
    </>
  );
}

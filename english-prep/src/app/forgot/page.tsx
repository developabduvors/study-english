import type { Metadata } from "next";
import { Suspense } from "react";
import { ForgotForm } from "@/components/auth/ForgotForm";

export const metadata: Metadata = { title: "Parolni tiklash — English Prep" };

export default function Page() {
  // The bot username is public; it is read at build time like any other static value.
  const botUsername = process.env.TELEGRAM_BOT_USERNAME?.trim() ?? "";
  return (
    <Suspense>
      <ForgotForm botUsername={botUsername} />
    </Suspense>
  );
}

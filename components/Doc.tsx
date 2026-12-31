import Link from "next/link";
import { Footer } from "./Footer";

// Shared frame for the reading pages: how to play, privacy, terms.
export function Doc({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
        <Link href="/" className="font-serif text-xl italic">
          Mystery Night
        </Link>
        <Link href="/#cases" className="text-sm text-chalk/80 underline-offset-4 hover:underline">
          Host a table
        </Link>
      </header>
      <main className="prose-mn mx-auto w-full max-w-[42rem] flex-1 px-5 pt-6">{children}</main>
      <Footer />
    </>
  );
}

export const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "";

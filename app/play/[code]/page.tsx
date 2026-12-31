import type { Metadata } from "next";
import { Suspense } from "react";
import { Room } from "@/components/room/Room";

export const metadata: Metadata = {
  title: "Your table",
  description: "You are invited to a murder. Take a seat.",
  robots: { index: false },
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center">
          <p className="font-serif text-xl italic text-chalk/80">Finding your table…</p>
        </main>
      }
    >
      <Room />
    </Suspense>
  );
}

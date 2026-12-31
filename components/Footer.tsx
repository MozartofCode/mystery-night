import Link from "next/link";

export function Footer() {
  return (
    <footer className="mx-auto mt-24 w-full max-w-5xl px-5 pb-10 text-sm text-chalk/65">
      <div className="rule mb-6" />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <p className="max-w-md leading-relaxed">
          Suspects are voiced by AI and can misspeak. Evidence cards always come from the written case file.
          Fictional crime stories, suggested for ages 13 and up.
        </p>
        <nav aria-label="Footer" className="flex gap-5">
          <Link className="underline-offset-4 hover:underline" href="/how-to-play">
            How to play
          </Link>
          <Link className="underline-offset-4 hover:underline" href="/privacy">
            Privacy
          </Link>
          <Link className="underline-offset-4 hover:underline" href="/terms">
            Terms
          </Link>
        </nav>
      </div>
    </footer>
  );
}

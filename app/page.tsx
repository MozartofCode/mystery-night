import Link from "next/link";
import { publicCases } from "@/cases";
import { Footer } from "@/components/Footer";
import { HostACase } from "@/components/HostACase";
import { JoinByCode } from "@/components/JoinByCode";
import { Record } from "@/components/Record";
import { Seal } from "@/components/Seal";

const NIGHT = [
  ["Open a table", "Pick a case and send the link to your friends. Nobody signs up for anything."],
  ["Investigate", "Three rounds. Each round you get two actions: search a room or question a suspect."],
  ["Compare notes", "What you find is yours alone. Decide what to put on the table and what to keep."],
  ["Name the killer", "Everyone seals an answer: who, why and how. Then the envelopes are opened."],
];

export default function Home() {
  const cases = publicCases();
  return (
    <>
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
        <span className="font-serif text-xl italic">Mystery Night</span>
        <Link href="/how-to-play" className="text-sm text-chalk/80 underline-offset-4 hover:underline">
          How to play
        </Link>
      </header>

      <main id="main" className="flex-1">
        <section className="px-5 pt-6 pb-4 sm:pt-12">
          <div className="paper invitation settle relative mx-auto max-w-[34rem] -rotate-1 px-8 py-12 text-center sm:px-14 sm:py-16">
            <p className="font-serif text-lg italic text-ink-soft">The pleasure of your company is requested</p>
            <h1 className="mt-4 font-serif text-[clamp(2.6rem,9vw,4.25rem)] leading-[0.98] font-medium italic tracking-[-0.01em]">
              You are invited
              <br />
              to a murder.
            </h1>
            <p className="mx-auto mt-6 max-w-[26rem] text-[1.0625rem] leading-relaxed text-ink-soft">
              A mystery game for one to eight players. Share a link, question the suspects, and name the killer.
              Free, in your browser, with nothing to install.
            </p>
            <div className="mx-auto mt-8 flex max-w-xs flex-col gap-3">
              <a href="#cases" className="btn btn-wax">
                Host a table
              </a>
              <JoinByCode />
            </div>
            <div className="absolute -right-3 -bottom-5 rotate-12 sm:-right-6">
              <Seal seal={0} name="M" size={84} />
            </div>
          </div>
        </section>

        <section id="cases" aria-labelledby="cases-title" className="mx-auto mt-20 w-full max-w-5xl scroll-mt-8 px-5">
          <h2 id="cases-title" className="font-serif text-3xl font-medium sm:text-4xl">
            Three cases are open tonight
          </h2>
          <p className="mt-2 max-w-xl text-chalk/75">
            Each one is written by hand and has one true answer. Play alone to try it, or bring the table.
          </p>
          <div className="mt-8">
            <HostACase cases={cases} />
          </div>
        </section>

        <section aria-labelledby="night-title" className="mx-auto mt-24 w-full max-w-5xl px-5">
          <h2 id="night-title" className="font-serif text-3xl font-medium sm:text-4xl">
            How a night goes
          </h2>
          <ol className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {NIGHT.map(([title, body], i) => (
              <li key={title}>
                <span className="font-serif text-5xl italic text-brass" aria-hidden>
                  {i + 1}
                </span>
                <h3 className="mt-2 text-lg font-semibold">{title}</h3>
                <p className="mt-1.5 leading-relaxed text-chalk/75">{body}</p>
              </li>
            ))}
          </ol>
        </section>

        <Record cases={cases} />
      </main>

      <Footer />
    </>
  );
}

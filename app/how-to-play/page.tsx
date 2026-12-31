import type { Metadata } from "next";
import Link from "next/link";
import { Doc } from "@/components/Doc";

export const metadata: Metadata = {
  title: "How to play",
  description: "The rules of Mystery Night in two minutes: three rounds, two actions a round, one sealed accusation.",
};

export default function HowToPlay() {
  return (
    <Doc>
      <h1>How to play</h1>
      <p>
        Mystery Night is a murder mystery for one to eight players. A case takes about 25 minutes. Everyone plays on
        their own phone, in the same room or on a call.
      </p>

      <h2>Setting up</h2>
      <ul>
        <li>One person picks a case and opens a table. They are the host.</li>
        <li>The host shares the link, the QR code or the five-letter table code.</li>
        <li>Everyone else opens the link, types a name and picks a seal. There is no account and nothing to install.</li>
        <li>Want a shared screen? Open the link on a TV or laptop and choose to just watch.</li>
      </ul>

      <h2>The three rounds</h2>
      <p>
        Each round you get <strong>two actions</strong>. An action is either searching a room or questioning a
        suspect.
      </p>
      <ul>
        <li>
          <strong>Searching</strong> turns up one card from that room. Some rooms hold more than one card, and some
          only open in later rounds. A search that finds nothing costs you nothing.
        </li>
        <li>
          <strong>Questioning</strong> lets you ask a suspect anything in your own words. They answer in character.
          Some people only open up once you hold the right card, so it can pay to come back.
        </li>
        <li>At the start of each round every player is also dealt one card that nobody else has.</li>
      </ul>
      <p>The host moves the table on to the next round when everyone is ready.</p>

      <h2>Your cards are yours</h2>
      <p>
        Everything you find is private. Put a card on the evidence board to show the whole table, or keep it and
        just talk. Sharing is usually the fastest way to the truth, but it is your call.
      </p>

      <h2>The accusation</h2>
      <p>
        After round three, every player seals an answer to three questions: who did it, why, and how. Nobody sees
        anyone else&rsquo;s answer. When the last one is in, the envelopes are opened and the true story is told.
      </p>
      <ul>
        <li>The right person: 50 points.</li>
        <li>The right reason: 25 points.</li>
        <li>The right means: 25 points.</li>
      </ul>

      <h2>About the suspects</h2>
      <p>
        Suspects are voiced by an AI, working from notes written for that one character. It does not know who the
        killer is, and it can occasionally misspeak. The cards are different: every card comes straight from the
        written case file and is always accurate. When a suspect and a card disagree, trust the card.
      </p>

      <h2>Good to know</h2>
      <ul>
        <li>You can play alone. Every case can be solved by one careful detective.</li>
        <li>Arrive late and you will watch this case, then be dealt into the next.</li>
        <li>If the host disappears, another player can take over after about a minute.</li>
        <li>Tables are cleared 24 hours after they open.</li>
      </ul>

      <p>
        <Link href="/#cases">Pick a case and open a table</Link>
      </p>
    </Doc>
  );
}

import type { Metadata } from "next";
import { CONTACT, Doc } from "@/components/Doc";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Mystery Night stores, for how long, and who else handles it. Short version: no accounts, no email, tables deleted after 24 hours.",
};

export default function Privacy() {
  return (
    <Doc>
      <h1>Privacy</h1>
      <p>Last updated 30 December 2026.</p>
      <p>
        Mystery Night is a free game with no accounts. We do not ask for your email address, your real name or any
        payment details, and we do not show ads or sell data. This page says exactly what is handled when you play.
      </p>

      <h2>What we store, and for how long</h2>
      <ul>
        <li>
          <strong>Your table.</strong> The name and seal you choose, the cards you find, the questions you ask
          suspects, what you say in table talk, and your accusation. This is kept in our database so the game can
          run, and is deleted automatically 24 hours after the table was opened.
        </li>
        <li>
          <strong>A seat token.</strong> A random code that proves which seat is yours. Only a scrambled copy is
          stored with the table, and it is deleted with it.
        </li>
        <li>
          <strong>Abuse limits.</strong> To stop one visitor opening thousands of tables, we count tables opened per
          day against a one-way fingerprint of your network address. The address itself is never stored, the
          fingerprint changes every day, and the counts are deleted within two days.
        </li>
      </ul>

      <h2>What stays on your device</h2>
      <p>
        Your browser&rsquo;s local storage keeps the name and seal you last used, your seat at any open tables, and
        your record (which cases you have played and your scores). This never leaves your device. Clearing your
        browser&rsquo;s site data removes it.
      </p>
      <p>We do not use advertising or tracking cookies.</p>

      <h2>Who else handles data</h2>
      <ul>
        <li>
          <strong>Vercel</strong> hosts the site. Like any web host it processes technical request data such as IP
          address and browser type to deliver pages and block abuse. We use Vercel Web Analytics, which counts page
          views without cookies and without identifying you, and Vercel BotID to check that tables are opened by
          people.
        </li>
        <li>
          <strong>Supabase</strong> hosts the database that holds open tables for up to 24 hours.
        </li>
        <li>
          <strong>Groq, an AI model provider.</strong> When you question a suspect, the text of your question
          and that suspect&rsquo;s recent answers are sent to an AI model hosted by Groq to write the reply. Your
          name is not sent. Groq says it does not keep this text by default, but may log it for up to 30 days to
          investigate faults or abuse. Please do not type personal or sensitive information into questions or
          table talk.
        </li>
      </ul>

      <h2>Other players</h2>
      <p>
        Anyone with a table&rsquo;s link can join it and will see the names at the table, the evidence board and
        table talk. Share links only with people you want to play with, and use a nickname if you prefer.
      </p>

      <h2>Children</h2>
      <p>
        The cases are fictional crime stories suggested for ages 13 and up. Mystery Night is not directed at
        children under 13, and we do not knowingly collect personal information from them.
      </p>

      <h2>Your choices</h2>
      <p>
        Because there are no accounts, we generally cannot tell which table data belongs to which person, and it is
        deleted within 24 hours in any case. Depending on where you live, you may have rights to access, correct or
        delete personal data. {CONTACT ? "Write to us and we will help where we can." : ""}
      </p>

      <h2>Changes</h2>
      <p>If this page changes, the date at the top changes with it.</p>

      {CONTACT && (
        <>
          <h2>Contact</h2>
          <p>
            <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
          </p>
        </>
      )}
    </Doc>
  );
}

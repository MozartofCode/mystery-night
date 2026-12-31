import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center px-5 py-16">
      <div className="paper invitation max-w-md px-8 py-12 text-center">
        <h1 className="font-serif text-3xl font-medium italic">Nobody here by that name</h1>
        <p className="mt-3 text-ink-soft">That page does not exist. The front door is this way.</p>
        <Link href="/" className="btn btn-wax mt-6">
          Back to the front door
        </Link>
      </div>
    </main>
  );
}

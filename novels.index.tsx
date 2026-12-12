import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { NovelArt } from "../components/NovelArt";
import { novels } from "../data/novels";

export const Route = createFileRoute("/novels/")({
  head: () => ({
    meta: [
      { title: "Novels & Manga — Impressionist Glass" },
      { name: "description", content: "Shadow Slave, Lord of the Mysteries, Berserk, Vinland Saga and Vagabond, each with its own page." },
    ],
  }),
  component: NovelsIndex,
});

function NovelsIndex() {
  return (
    <main className="min-h-dvh w-full overflow-x-hidden bg-[linear-gradient(160deg,#1a1410,#2a1c14_45%,#0f1217)] px-4 py-10 font-sans text-glass-foreground sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link to="/" className="inline-flex min-h-11 items-center gap-2 text-sm text-glass-foreground/90 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
          <ArrowLeft className="size-4" aria-hidden="true" /> Back to the clock
        </Link>
        <h1 className="mt-4 font-display text-5xl italic text-shadow-glass sm:text-6xl">Novels &amp; manga</h1>
        <p className="mt-3 max-w-xl text-base opacity-90">Five stories, five moods. Pick one to open its page.</p>
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {novels.map((n) => (
            <li key={n.slug}>
              <Link
                to="/novels/$slug"
                params={{ slug: n.slug }}
                className="group block overflow-hidden rounded-3xl border border-white/20 bg-black/20 shadow-glass-drop transition-transform duration-300 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <div className="aspect-[16/10] overflow-hidden">
                  {n.cover ? (
                    <img src={n.cover} alt="" loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <NovelArt novel={n} className="transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
                  )}
                </div>
                <div className="p-5">
                  <p className="text-xs uppercase tracking-[0.2em] opacity-80">{n.kind} · {n.year}</p>
                  <h2 className="mt-1 font-display text-2xl italic">{n.title}</h2>
                  <p className="mt-2 text-sm opacity-90">{n.tagline}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}

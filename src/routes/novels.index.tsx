import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Button } from "../components/ui/button";
import { novels } from "../data/novels";

export const Route = createFileRoute("/novels/")({
  head: () => ({ meta: [
    { title: "Novels & Manga — Impressionist Glass" },
    { name: "description", content: "Explore the covers and worlds of Shadow Slave, Lord of the Mysteries, Berserk, Vinland Saga, Vagabond, and The Climber." },
    { property: "og:title", content: "Novels & Manga — Impressionist Glass" },
    { property: "og:description", content: "Six extraordinary stories, from dark fantasy to the way of the sword." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: NovelsIndex,
});

function NovelsIndex() {
  return (
    <main className="min-h-dvh bg-library-background px-5 py-6 font-sans text-library-foreground sm:px-10 sm:py-8">
      <div className="mx-auto max-w-7xl">
        <nav className="flex items-center justify-between border-b border-library-border pb-5" aria-label="Gallery navigation">
          <Button asChild variant="ghost" className="min-h-11 px-0 text-library-muted hover:bg-transparent hover:text-library-foreground focus-visible:ring-library-accent">
            <Link to="/"><ArrowLeft aria-hidden="true" /> Back to the clock</Link>
          </Button>
          <span className="text-xs text-library-muted">Impressionist Glass</span>
        </nav>
        <header className="py-10 sm:py-14">
          <p className="text-xs uppercase text-library-accent">The story collection</p>
          <h1 className="mt-3 font-display text-5xl leading-tight sm:text-7xl">Novels &amp; manga</h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-library-muted">Nightmares, hidden gods, distant shores, and the way of the sword.</p>
        </header>
        <ul className="grid grid-cols-2 gap-x-5 gap-y-10 pb-14 sm:grid-cols-3 sm:gap-x-7 lg:grid-cols-5">
          {novels.map((novel, index) => (
            <li key={novel.slug} className="min-w-0">
              <Link to="/novels/$slug" params={{ slug: novel.slug }} className="group block rounded-sm outline-offset-8 focus-visible:outline-2 focus-visible:outline-library-accent">
                <div className="aspect-[2/3] overflow-hidden rounded-sm border border-library-border">
                  <img src={novel.cover} alt={`${novel.title} cover`} loading={index < 2 ? "eager" : "lazy"} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
                </div>
                <p className="mt-5 text-xs text-library-muted">{novel.kind} · {novel.year}</p>
                <div className="mt-2 flex items-start justify-between gap-2">
                  <h2 className="font-display text-2xl leading-tight sm:text-3xl">{novel.title}</h2>
                  <ArrowUpRight className="mt-1 size-4 shrink-0 text-library-accent" aria-hidden="true" />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-library-muted">{novel.creator}</p>
              </Link>
            </li>
          ))}
        </ul>
        <footer className="border-t border-library-border py-6 text-xs text-library-muted">Cover artwork belongs to its respective creators and publishers.</footer>
      </div>
    </main>
  );
}
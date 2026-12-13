import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import { Button } from "../components/ui/button";
import { findNovel, novels } from "../data/novels";

export const Route = createFileRoute("/novels/$slug")({
  loader: ({ params }) => {
    const novel = findNovel(params.slug);
    if (!novel) throw notFound();
    return novel;
  },
  head: ({ loaderData }) => ({ meta: [
    { title: `${loaderData?.title ?? "Story"} — Impressionist Glass` },
    { name: "description", content: loaderData?.tagline ?? "Explore the Impressionist Glass story collection." },
    { property: "og:title", content: `${loaderData?.title ?? "Story"} — Impressionist Glass` },
    { property: "og:description", content: loaderData?.tagline ?? "Explore the Impressionist Glass story collection." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: NovelPage,
});

function NovelPage() {
  const novel = Route.useLoaderData();
  const index = novels.findIndex((item) => item.slug === novel.slug);
  const next = novels[(index + 1) % novels.length] ?? novel;

  return (
    <main className="min-h-dvh bg-library-background font-sans text-library-foreground">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-10" aria-label="Story navigation">
        <Button asChild variant="ghost" className="min-h-11 px-0 text-library-muted hover:bg-transparent hover:text-library-foreground focus-visible:ring-library-accent">
          <Link to="/novels"><ArrowLeft aria-hidden="true" /> All titles</Link>
        </Button>
        <span className="text-xs text-library-muted">{String(index + 1).padStart(2, "0")} / {String(novels.length).padStart(2, "0")}</span>
      </nav>
      <figure className="border-y border-library-border px-5 py-6">
        <img src={novel.cover} alt={`${novel.title} cover artwork`} fetchPriority="high" className="mx-auto h-[58dvh] min-h-72 max-h-[720px] w-full object-contain" />
        <figcaption className="mt-4 text-center text-xs text-library-muted">{novel.title} · Cover artwork</figcaption>
      </figure>
      <article className="mx-auto max-w-4xl px-5 pb-12 pt-9 sm:px-10 sm:pt-12">
        <p className="text-xs text-library-accent">{novel.kind} · {novel.creator} · {novel.year}</p>
        <h1 className="mt-3 break-words font-display text-5xl leading-tight sm:text-7xl">{novel.title}</h1>
        <p className="mt-4 font-display text-2xl italic leading-snug sm:text-3xl">{novel.tagline}</p>
        <div className="mt-8 border-t border-library-border pt-7">
          <h2 className="text-xs uppercase text-library-accent">The story</h2>
          <p className="mt-4 max-w-prose text-base leading-8 text-library-muted">{novel.summary}</p>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-library-muted" aria-label="Themes">
            {novel.themes.map((theme) => <li key={theme}>{theme}</li>)}
          </ul>
        </div>
        {novel.gallery.length > 0 && (
          <section className="mt-10 border-t border-library-border pt-7" aria-label="More artwork">
            <h2 className="text-xs uppercase text-library-accent">More artwork</h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
              {novel.gallery.map((src, i) => (
                <li key={src}>
                  <img src={src} alt={`${novel.title} artwork ${i + 1}`} loading="lazy" className="w-full rounded-sm border border-library-border object-cover" />
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-library-border pt-5">
          <Button asChild variant="ghost" className="min-h-11 px-0 text-library-muted hover:bg-transparent hover:text-library-foreground focus-visible:ring-library-accent">
            <a href={novel.source} target="_blank" rel="noreferrer">Cover source <ExternalLink aria-hidden="true" /></a>
          </Button>
          <Button asChild variant="ghost" className="h-auto min-h-11 whitespace-normal px-0 text-library-foreground hover:bg-transparent hover:text-library-accent focus-visible:ring-library-accent">
            <Link to="/novels/$slug" params={{ slug: next.slug }}>Next: {next.title} <ArrowRight aria-hidden="true" /></Link>
          </Button>
        </div>
        <p className="mt-6 text-xs leading-relaxed text-library-muted">Cover artwork belongs to its respective creators and publishers.</p>
      </article>
    </main>
  );
}
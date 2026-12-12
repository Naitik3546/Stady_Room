import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { GlassCard } from "../components/GlassCard";
import { NovelArt } from "../components/NovelArt";
import { findNovel, novels, type Novel } from "../data/novels";

export const Route = createFileRoute("/novels/$slug")({
  loader: ({ params }: { params: { slug: string } }): Novel => {
    const novel = findNovel(params.slug);
    if (!novel) throw notFound();
    return novel;
  },
  head: ({ loaderData }: { loaderData?: Novel }) => ({
    meta: [
      { title: `${loaderData?.title ?? "Novel"} — Impressionist Glass` },
      { name: "description", content: loaderData?.tagline ?? "" },
    ],
  }),
  component: NovelPage,
});

function NovelPage() {
  const novel: Novel = Route.useLoaderData();
  const i = novels.findIndex((n) => n.slug === novel.slug);
  const next = novels[(i + 1) % novels.length] ?? novel;

  return (
    <main className="relative flex min-h-dvh w-full items-center justify-center overflow-x-hidden px-4 py-16 font-sans">
      <div className="fixed inset-0 -z-10 bg-black">
        {novel.cover ? (
          <img src={novel.cover} alt="" className="h-full w-full object-cover" />
        ) : (
          <NovelArt novel={novel} />
        )}
        <div className="absolute inset-0 bg-black/35" />
      </div>
      <GlassCard>
        <div className="text-glass-foreground text-shadow-glass">
          <Link to="/novels" className="inline-flex min-h-11 items-center gap-2 text-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
            <ArrowLeft className="size-4" aria-hidden="true" /> All titles
          </Link>
          <p className="mt-4 text-xs uppercase tracking-[0.2em] opacity-90">
            {novel.kind} · {novel.creator} · {novel.year}
          </p>
          <h1 className="mt-2 font-display text-5xl italic leading-tight sm:text-6xl">{novel.title}</h1>
          <p className="mt-3 text-lg opacity-95">{novel.tagline}</p>
          <p className="mt-6 max-w-prose text-base leading-relaxed opacity-95">{novel.summary}</p>
          <ul className="mt-6 flex flex-wrap gap-2" aria-label="Themes">
            {novel.themes.map((t) => (
              <li key={t} className="rounded-full border border-white/40 px-3 py-1 text-xs">{t}</li>
            ))}
          </ul>
          <h2 className="mt-10 text-xs uppercase tracking-[0.2em] opacity-90">Gallery</h2>
          {novel.gallery.length > 0 ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {novel.gallery.map((src) => (
                <img key={src} src={src} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-2xl border border-white/30 object-cover" />
              ))}
            </div>
          ) : (
            <p className="mt-3 rounded-2xl border border-dashed border-white/40 p-4 text-sm opacity-90">
              No images yet. Add your own files to <code>public/novels/{novel.slug}/</code> and list them in{" "}
              <code>src/data/novels.ts</code>.
            </p>
          )}
          <Link
            to="/novels/$slug"
            params={{ slug: next.slug }}
            className="mt-10 inline-flex min-h-11 items-center text-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            Next: {next.title}
          </Link>
        </div>
      </GlassCard>
    </main>
  );
}

import shadowCover from "../assets/novels/shadow-slave-lord-of-shadows.webp.asset.json";
import shadowForgottenShore from "../assets/novels/shadow-slave-forgotten-shore.webp.asset.json";
import shadowSunny from "../assets/novels/shadow-slave-sunny.webp.asset.json";
import mysteriesCover from "../assets/novels/lord-of-the-mysteries-apotheosis.webp.asset.json";
import mysteriesFool from "../assets/novels/lord-of-the-mysteries-fool.webp.asset.json";
import berserkCover from "../assets/novels/berserk.webp.asset.json";
import vinlandCover from "../assets/novels/vinland-saga.webp.asset.json";
import vagabondCover from "../assets/novels/vagabond-coast.webp.asset.json";
import vagabondCliff from "../assets/novels/vagabond-cliff.webp.asset.json";
import climberCover from "../assets/novels/the-climber-night.webp.asset.json";

export type Novel = {
  slug: string;
  title: string;
  kind: "Web novel" | "Manga";
  creator: string;
  year: number;
  tagline: string;
  summary: string;
  themes: string[];
  cover: string;
  /** Extra artwork shown below the story text. */
  gallery: string[];
  source: string;
};

export const novels: Novel[] = [
  {
    slug: "shadow-slave", title: "Shadow Slave", kind: "Web novel", creator: "Guiltythree", year: 2022,
    tagline: "In a world of nightmares, even your own shadow has secrets.",
    summary: "Sunny, a young man from the slums, is pulled into the Nightmare Spell: a brutal trial that grants supernatural powers to those who survive. His rare affinity for shadows comes with a dangerous flaw. Across ancient ruins and a hostile Dream Realm, survival means learning whom to trust—and what to keep hidden.",
    themes: ["Dark fantasy", "Survival", "Dream realm"], cover: shadowCover.url,
    gallery: [shadowForgottenShore.url, shadowSunny.url],
    source: "https://mangabaka.org/novel/531343/Shadow-Slave/covers",
  },
  {
    slug: "lord-of-the-mysteries", title: "Lord of the Mysteries", kind: "Web novel", creator: "Cuttlefish That Loves Diving", year: 2018,
    tagline: "Beyond the fog, every revelation comes at a price.",
    summary: "Zhou Mingrui awakens as Klein Moretti in a Victorian-inspired world of steam engines, potions, and hidden gods. As he investigates the occult and gathers a secret Tarot Club, he discovers that the paths to supernatural power are inseparable from danger, madness, and mysteries far older than humanity.",
    themes: ["Mystery", "Steampunk", "Occult"], cover: mysteriesCover.url,
    gallery: [mysteriesFool.url],
    source: "https://lordofmysteries.wiki.gg/wiki/Category:Covers_%26_Key_Visuals",
  },
  {
    slug: "berserk", title: "Berserk", kind: "Manga", creator: "Kentaro Miura", year: 1989,
    tagline: "One swordsman against a world that refuses to let him go.",
    summary: "Guts, a wandering mercenary with an enormous sword, struggles against a cruel medieval world and the supernatural forces that haunt him. A devastating betrayal reshapes his journey into a battle with fate itself. Miura's intricate artwork frames a story of ambition, trauma, companionship, and the will to keep living.",
    themes: ["Dark fantasy", "Fate", "Resilience"], cover: berserkCover.url,
    gallery: [],
    source: "https://mangabaka.org/manga/1692/BERSERK/covers",
  },
  {
    slug: "vinland-saga", title: "Vinland Saga", kind: "Manga", creator: "Makoto Yukimura", year: 2005,
    tagline: "Beyond revenge lies the dream of a land without war.",
    summary: "In Viking-age Europe, Thorfinn grows up among raiders, driven by revenge against the man who killed his father. His journey gradually turns from the pursuit of violence to a search for redemption. Across battlefields, farms, and distant seas, he begins to imagine a different way to live.",
    themes: ["Historical", "Vikings", "Redemption"], cover: vinlandCover.url,
    gallery: [],
    source: "https://mangabaka.org/manga/3248/VINLAND-SAGA/covers",
  },
  {
    slug: "vagabond", title: "Vagabond", kind: "Manga", creator: "Takehiko Inoue", year: 1998,
    tagline: "The way of the sword becomes a search for the self.",
    summary: "Inspired by Eiji Yoshikawa's novel Musashi, Vagabond follows a fierce young warrior on his path toward becoming Miyamoto Musashi. Encounters with rivals, teachers, and ordinary people challenge his idea of strength. Expressive brushwork brings stillness and humanity to a restless journey through seventeenth-century Japan.",
    themes: ["Historical", "Swordsmanship", "Philosophy"], cover: vagabondCover.url,
    gallery: [vagabondCliff.url],
    source: "https://mangabaka.org/manga/1566/Vagabond/covers",
  },
  {
    slug: "the-climber", title: "The Climber", kind: "Manga", creator: "Shinichi Sakamoto", year: 2018,
    tagline: "Alone on the mountain, he finds the only place he feels alive.",
    summary: "Buntaro Mori is a quiet young man with no friends and no direction. On a school trip he stands on a summit for the first time, and the silence of the mountain changes him. He begins climbing alone, pushing higher and further away from other people, until the search for the perfect ascent becomes a search for the meaning of his own life.",
    themes: ["Mountaineering", "Solitude", "Obsession"], cover: climberCover.url,
    gallery: [],
    source: "https://en.wikipedia.org/wiki/The_Climber_(manga)",
  },
];

export const findNovel = (slug: string) => novels.find((novel) => novel.slug === slug);

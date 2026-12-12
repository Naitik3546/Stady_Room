export type NovelSlug = "shadow-slave" | "lord-of-the-mysteries" | "berserk" | "vinland-saga" | "vagabond";

export type Novel = {
  slug: NovelSlug;
  title: string;
  kind: "Web novel" | "Manga";
  creator: string;
  year: number;
  tagline: string;
  summary: string;
  themes: string[];
  /** Three CSS colours used by the generated artwork: sky, mid, accent. */
  palette: [string, string, string];
  /**
   * Optional images you own or have permission to use. Put files in
   * public/novels/<slug>/ and list their public paths here,
   * e.g. "/novels/berserk/cover.webp".
   */
  cover?: string;
  gallery: string[];
};

export const novels: Novel[] = [
  {
    slug: "shadow-slave",
    title: "Shadow Slave",
    kind: "Web novel",
    creator: "Guilgamesh",
    year: 2021,
    tagline: "A boy from the slums, a cursed dream world, and a shadow that follows him.",
    summary:
      "Sunny grows up poor in a ruined world where humans who survive a deadly dream trial gain strange powers. Forced into that trial, he comes out with an ability tied to shadows, and a dangerous secret to protect while he climbs through a hostile dream realm.",
    themes: ["Survival", "Dark fantasy", "Power fantasy", "Dream realm"],
    palette: ["#0b0d1a", "#2a1f3d", "#9b8cff"],
    gallery: [],
  },
  {
    slug: "lord-of-the-mysteries",
    title: "Lord of the Mysteries",
    kind: "Web novel",
    creator: "Cuttlefish That Loves Diving",
    year: 2018,
    tagline: "Steam, fog and secret societies in a Victorian-style world of hidden powers.",
    summary:
      "A man from our world wakes up in a steampunk city where mysterious orders grant supernatural abilities by following ranked paths. He takes a new name, joins a secret tarot gathering and learns that every step in power carries a cost to the mind.",
    themes: ["Mystery", "Steampunk", "Occult", "Secret societies"],
    palette: ["#10131c", "#3a2a2a", "#c0392b"],
    gallery: [],
  },
  {
    slug: "berserk",
    title: "Berserk",
    kind: "Manga",
    creator: "Kentaro Miura",
    year: 1989,
    tagline: "A wandering swordsman with an enormous blade, hunted by demons.",
    summary:
      "Guts is a mercenary who carries a sword almost too large to lift. After a betrayal by the one person he followed, he is marked and pursued by demons. The series is known for its richly detailed ink art and its bleak medieval fantasy world.",
    themes: ["Dark fantasy", "Betrayal", "Fate vs. will", "Ink art"],
    palette: ["#07070a", "#241214", "#d9d2c3"],
    gallery: [],
  },
  {
    slug: "vinland-saga",
    title: "Vinland Saga",
    kind: "Manga",
    creator: "Makoto Yukimura",
    year: 2005,
    tagline: "From Viking-age revenge to the search for a land without war.",
    summary:
      "In early eleventh-century Europe, young Thorfinn joins a band of raiders to take revenge on the man who wronged his family. Over the story he questions violence itself and begins imagining a place where people can live in peace.",
    themes: ["Historical", "Vikings", "Redemption", "Peace"],
    palette: ["#a9c3cf", "#35586b", "#f2d6a2"],
    gallery: [],
  },
  {
    slug: "vagabond",
    title: "Vagabond",
    kind: "Manga",
    creator: "Takehiko Inoue",
    year: 1998,
    tagline: "Brush and ink portrait of a swordsman chasing the meaning of strength.",
    summary:
      "A fictional retelling of the life of Miyamoto Musashi, adapted from Eiji Yoshikawa's novel. A violent young man slowly turns into a thoughtful duelist as he travels Japan, meets rivals and teachers, and asks what it really means to be the strongest.",
    themes: ["Historical", "Swordsmanship", "Philosophy", "Brush art"],
    palette: ["#e9e1cf", "#8c8472", "#1b1b1b"],
    gallery: [],
  },
];

export const findNovel = (slug: string) => novels.find((n) => n.slug === slug);

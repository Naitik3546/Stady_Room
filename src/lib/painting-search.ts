import { paintings, type Painting } from "../data/paintings";

const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/** Matches every word of `query` against title, artist and year. Empty query means no results. */
export function searchPaintings(query: string, list: Painting[] = paintings): Painting[] {
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  return list.filter((painting) => {
    const haystack = normalize(`${painting.title} ${painting.artist} ${painting.year}`);
    return terms.every((term) => haystack.includes(term));
  });
}

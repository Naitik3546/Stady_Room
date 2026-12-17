import { useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Search, X } from "lucide-react";
import { searchPaintings } from "../lib/painting-search";
import type { Painting } from "../data/paintings";

export function PaintingSearch({
  onSelect,
  current,
}: {
  onSelect: (painting: Painting) => void;
  /** The painting showing right now; shown in the empty field and read to screen readers. */
  current?: Painting | null;
}) {
  const showing = current ? `${current.title} · ${current.artist}, ${current.year}` : null;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const results = useMemo(() => searchPaintings(query), [query]);
  const expanded = open && results.length > 0;
  const noMatches = open && query.trim().length > 0 && results.length === 0;

  const choose = (painting: Painting) => {
    onSelect(painting);
    setQuery("");
    setOpen(false);
    setActive(0);
    inputRef.current?.blur();
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (results.length === 0) return;
      event.preventDefault();
      setOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((n) => (n + step + results.length) % results.length);
      return;
    }
    if (event.key === "Enter") {
      const picked = results[active];
      if (expanded && picked) {
        event.preventDefault();
        choose(picked);
      }
      return;
    }
    if (event.key === "Escape") {
      if (open) {
        event.preventDefault();
        setOpen(false);
      } else if (query) {
        setQuery("");
        setActive(0);
      }
    }
  };

  return (
    <div className="relative text-ink">
      <label htmlFor={`${listId}-input`} className="sr-only">
        Search paintings by title, artist, or year
      </label>
      <div className="prism-tile prism-pill flex items-center gap-3 rounded-full px-4 py-1.5">
        <Search className="size-4 shrink-0 opacity-90" aria-hidden="true" />
        <input
          id={`${listId}-input`}
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={expanded}
          aria-controls={expanded ? listId : undefined}
          aria-autocomplete="list"
          aria-describedby={showing ? `${listId}-current` : undefined}
          aria-activedescendant={
            expanded && results[active] ? `${listId}-opt-${active}` : undefined
          }
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          onFocus={() => setOpen(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
          }}
          placeholder={showing ?? "Search paintings…"}
          className="min-h-11 w-full min-w-0 truncate bg-transparent placeholder:truncate font-sans text-base text-ink outline-hidden placeholder:text-ink-muted"
        />
        {query.length > 0 && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              setActive(0);
              inputRef.current?.focus();
            }}
            className="-my-1 inline-flex size-11 shrink-0 items-center justify-center rounded-full outline-hidden transition-colors hover:bg-glass-foreground/15 focus-visible:ring-2 focus-visible:ring-glass-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {showing && (
        <span id={`${listId}-current`} className="sr-only">
          Now showing: {showing}
        </span>
      )}

      {expanded && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Painting results"
          className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-20 max-h-[20rem] overflow-y-auto rounded-2xl border border-glass-foreground/20 bg-glass-panel p-1.5 text-glass-foreground text-shadow-glass backdrop-blur-md"
        >
          {results.map((painting, index) => (
            <li
              key={painting.url}
              id={`${listId}-opt-${index}`}
              role="option"
              aria-selected={index === active}
              onMouseEnter={() => setActive(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(painting)}
              className={`flex min-h-11 cursor-pointer flex-col justify-center rounded-xl px-3 py-1.5 outline-hidden transition-colors focus-visible:bg-glass-foreground/15 ${
                index === active ? "bg-glass-foreground/15" : ""
              }`}
            >
              <span className="font-display text-lg italic leading-snug">{painting.title}</span>
              <span className="text-xs opacity-90">
                {painting.artist} · {painting.year}
              </span>
            </li>
          ))}
        </ul>
      )}

      {noMatches && (
        <p
          role="status"
          className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-20 rounded-2xl border border-glass-foreground/20 bg-glass-panel px-4 py-3 text-sm text-glass-foreground text-shadow-glass backdrop-blur-md"
        >
          No painting matches “{query}”.
        </p>
      )}
    </div>
  );
}

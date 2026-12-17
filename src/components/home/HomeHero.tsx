import { useEffect, useState } from "react";

function greeting(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

/** "Thu · Dec 17, 2026"; shown uppercase by CSS. */
export function formatHeroDate(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).formatToParts(date);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("weekday")} · ${part("month")} ${part("day")}, ${part("year")}`;
}

const small = "text-sm font-medium uppercase tracking-[0.3em] text-ink-muted";

/** Greeting, live 24-hour clock and date in one baseline-aligned row; stacked on phones. */
export function HomeHero() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const time = now
    ? `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
    : "--:--";

  return (
    <div className="grid w-full items-baseline justify-items-center gap-x-[clamp(1.5rem,4vw,3.5rem)] gap-y-2 text-center md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
      <p data-testid="home-greeting" className={`${small} md:justify-self-end md:text-right`}>
        {now ? greeting(now.getHours()) : "\u00a0"}
      </p>
      <time
        data-testid="home-clock"
        dateTime={now?.toISOString()}
        aria-live="off"
        className="hero-clock block font-display text-[5rem] font-medium leading-none tabular-nums lining-nums md:text-[clamp(6rem,11vw,9rem)]"
      >
        {time}
      </time>
      <p data-testid="home-date" className={`${small} md:justify-self-start md:text-left`}>
        {now ? formatHeroDate(now) : "\u00a0"}
      </p>
    </div>
  );
}

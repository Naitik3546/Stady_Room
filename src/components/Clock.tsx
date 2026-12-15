import { useEffect, useState } from "react";

function greeting(h: number) {
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export function Clock() {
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
    <div className="text-center">
      <p className="font-sans text-sm uppercase tracking-[0.3em] text-stone-600">
        {now ? greeting(now.getHours()) : "\u00a0"}
      </p>
      <time
        dateTime={now?.toISOString()}
        aria-live="off"
        className="block font-display text-[clamp(4.5rem,18vw,9rem)] font-medium leading-none tabular-nums lining-nums text-stone-900"
      >
        {time}
      </time>
      <p className="mt-2 font-sans text-base text-stone-600">
        {now
          ? now.toLocaleDateString(undefined, {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })
          : "\u00a0"}
      </p>
    </div>
  );
}

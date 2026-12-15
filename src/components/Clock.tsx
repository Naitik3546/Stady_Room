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
      <p className="font-sans text-sm uppercase tracking-[0.3em] text-stone-700">
        {now ? greeting(now.getHours()) : "\u00a0"}
      </p>
      <time
        dateTime={now?.toISOString()}
        aria-live="off"
        className="block font-display text-[clamp(3rem,12vh,8rem)] font-medium leading-none tabular-nums lining-nums text-stone-950"
      >
        {time}
      </time>
      <p className="mt-1 font-sans text-sm text-stone-700 sm:text-base">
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

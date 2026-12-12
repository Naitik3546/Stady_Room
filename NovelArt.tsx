import type { Novel } from "../data/novels";

/** Original generated artwork, one mood per title. Decorative only. */
export function NovelArt({ novel, className = "" }: { novel: Novel; className?: string }) {
  const [sky, mid, accent] = novel.palette;
  const id = novel.slug;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      className={`block h-full w-full ${className}`}
    >
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky} />
          <stop offset="1" stopColor={mid} />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={accent} stopOpacity="0.9" />
          <stop offset="1" stopColor={accent} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1600" height="900" fill={`url(#${id}-bg)`} />
      {novel.slug === "shadow-slave" && (
        <g>
          <circle cx="1150" cy="260" r="260" fill={`url(#${id}-glow)`} />
          <circle cx="1150" cy="260" r="90" fill={accent} opacity="0.85" />
          <path d="M0 700 Q400 640 800 700 T1600 690 V900 H0Z" fill="#05060d" />
          <path d="M700 700 l22-120 14 -30 14 30 22 120z" fill="#000" />
          <path d="M736 700 Q900 760 1180 720 Q900 800 736 740Z" fill="#000" opacity="0.9" />
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M${200 + i * 260} 900 q40 -180 -30 -300 q90 120 70 300z`} fill="#000" opacity="0.7" />
          ))}
        </g>
      )}
      {novel.slug === "lord-of-the-mysteries" && (
        <g>
          <circle cx="800" cy="300" r="300" fill={`url(#${id}-glow)`} />
          <circle cx="800" cy="300" r="120" fill={accent} opacity="0.8" />
          {[
            { x: 420, y: 520, r: 150 },
            { x: 1180, y: 560, r: 190 },
            { x: 900, y: 700, r: 100 },
          ].map(({ x, y, r }) => (
            <g key={x} opacity="0.55">
              <circle cx={x} cy={y} r={r} fill="none" stroke="#d6b36a" strokeWidth={r / 4} strokeDasharray={`${r / 5} ${r / 5}`} />
              <circle cx={x} cy={y} r={r * 0.55} fill="none" stroke="#d6b36a" strokeWidth="5" />
            </g>
          ))}
          <path d="M0 760 H1600 V900 H0Z" fill="#07080d" />
          {[120, 300, 560, 1020, 1340, 1500].map((x, i) => (
            <rect key={x} x={x} y={560 - (i % 3) * 70} width="70" height={340 + (i % 3) * 70} fill="#07080d" />
          ))}
          <rect width="1600" height="900" fill="#cfd3dd" opacity="0.06" />
        </g>
      )}
      {novel.slug === "berserk" && (
        <g>
          <circle cx="800" cy="330" r="360" fill={`url(#${id}-glow)`} opacity="0.5" />
          <circle cx="800" cy="330" r="150" fill="#000" stroke={accent} strokeWidth="8" />
          <path d="M0 760 L140 700 L260 740 L420 660 L600 750 L800 690 L1000 760 L1200 680 L1400 740 L1600 700 V900 H0Z" fill="#030304" />
          <g transform="translate(1180 330) rotate(18)">
            <path d="M0 0 L16 40 L16 520 L-16 520 L-16 40Z" fill="#101012" stroke={accent} strokeWidth="2" opacity="0.9" />
            <rect x="-70" y="520" width="140" height="18" fill="#101012" />
            <rect x="-8" y="538" width="16" height="70" fill="#101012" />
          </g>
        </g>
      )}
      {novel.slug === "vinland-saga" && (
        <g>
          <circle cx="1180" cy="240" r="170" fill={`url(#${id}-glow)`} />
          <circle cx="1180" cy="240" r="70" fill={accent} />
          <path d="M0 620 Q200 580 400 620 T800 620 T1200 620 T1600 620 V900 H0Z" fill="#1f3a4c" />
          <g fill="#0c1720">
            <path d="M560 600 Q800 690 1040 600 L1000 640 Q800 700 600 640Z" />
            <rect x="796" y="360" width="8" height="250" />
            <path d="M804 380 L970 520 L804 560Z" fill="#c9553d" />
            <path d="M560 600 Q540 560 520 540 Q560 560 580 590Z" />
          </g>
          <path d="M0 740 Q200 700 400 740 T800 740 T1200 740 T1600 740 V900 H0Z" fill="#0f2634" />
        </g>
      )}
      {novel.slug === "vagabond" && (
        <g>
          <rect width="1600" height="900" fill={`url(#${id}-bg)`} opacity="0.9" />
          <circle cx="1000" cy="420" r="260" fill="none" stroke={accent} strokeWidth="46" strokeLinecap="round" strokeDasharray="1380 260" opacity="0.92" />
          {[160, 260, 340, 1380, 1460].map((x, i) => (
            <g key={x} opacity="0.75">
              <rect x={x} y={60 + i * 20} width="14" height="840" fill={accent} />
              {[220, 420, 620].map((y) => (
                <rect key={y} x={x - 4} y={y + i * 10} width="22" height="6" fill={sky} />
              ))}
            </g>
          ))}
          <path d="M0 800 Q400 760 800 800 T1600 790 V900 H0Z" fill={accent} opacity="0.85" />
        </g>
      )}
    </svg>
  );
}

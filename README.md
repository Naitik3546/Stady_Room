# Impressionist Moment Gallery

Build a single-page, front-end-only app (React + Tailwind, no database, no sign-in) called "Impressionist Glass".

BACKGROUND
- Full-screen (100dvh, object-cover) Impressionist painting behind everything. On EVERY page load pick a different painting at random from a curated array of ~10 public-domain works (Monet, Renoir, Pissarro, Sisley, Morisot, Caillebotte; e.g. Monet "Impression, Sunrise", "Water Lilies", "Woman with a Parasol", "The Poppy Field"; Renoir "Luncheon of the Boating Party"; Caillebotte "Paris Street; Rainy Day"; Pissarro "Boulevard Montmartre"; Sisley "Flood at Port-Marly"; Morisot "The Cradle"). Use Wikimedia Commons Special:FilePath URLs with ?width=2000 so images are real, hotlinkable and optimized. Remember the last index in localStorage (wrapped in try/catch) so the same painting never shows twice in a row. Preload the chosen image, fade it in (600ms), and keep a dark gradient fallback while loading. Show a small caption bottom-left: artist, title, year.

FOREGROUND: MINIMALIST DASHBOARD GLASS CARD
- A centered card (max-w ~720px, rounded-[40px]) with a CLEAR, fully transparent center so the painting is visible through it with no blur in the middle.
- Content inside: large live clock (HH:MM, updates every second, tabular-nums), a time-based greeting ("Good morning/afternoon/evening"), the full date, and 2 minimal widgets: a rotating short art quote (changes every 12s) and a small "Today's painting" mini-info. White text with soft text-shadow so it stays at 4.5:1 contrast on any painting.

PRISM WARP LIQUID GLASS BORDER (the key effect)
- A thick (~28-36px) beveled glass frame around the card edges only, not the center. Implement with an SVG filter (feTurbulence + feDisplacementMap) applied through backdrop-filter: url(#filter) on the border ring elements, so the painting behind is refracted, slightly magnified (scale ~1.15 via displacement) and warped along the edge like thick liquid glass.
- Prism chromatic aberration: run three displacement passes with slightly different scales for the R, G and B channels (feColorMatrix isolates each channel, feBlend screen recombines) so colors visibly split at the edges.
- Bevel lighting: inner and outer highlights via layered inset box-shadows and a thin conic/linear-gradient rainbow rim (low opacity) to suggest prism light dispersion, plus a soft drop shadow.
- Subtle liquid motion: slowly animate the turbulence baseFrequency/seed and make the displacement react gently to pointer movement (lerped, requestAnimationFrame, throttled). 
- Fallback: if backdrop-filter with url() is unsupported (Safari/Firefox), use plain backdrop-filter: blur(14px) saturate(1.4) frosted glass on the border ring with the same bevel shadows.
- Respect prefers-reduced-motion (disable animation and pointer reaction).

QUALITY
- Mobile-first and responsive, no horizontal scroll, viewport meta, min touch target 44px, visible focus rings, semantic HTML, alt/aria-labels, lazy/priority image loading, no layout shift.
- Typography: a refined serif display for the clock (e.g. Cormorant Garamond or Playfair Display) with a clean sans (Inter) for small text, loaded from Google Fonts.
- No emojis as icons; use lucide-react icons if any.
- Keep the code clean: components BackgroundPainting, GlassCard, PrismFilters (SVG defs), Clock, plus a paintings.ts data file.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/50b6041d-2b93-43e5-972e-bc2ef55967b0).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

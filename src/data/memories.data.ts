import type { MemoryPhoto } from "@/types/content";

/**
 * Temporary Development Memory Placeholders
 *
 * Replace `src` with your own photographs placed inside `public/memories/`
 * (or private local assets when configured) and update titles, dates,
 * captions, quotes, and hidden notes here until Phase 4's Admin Dashboard.
 */
export const MEMORIES_DATA: MemoryPhoto[] = [
  {
    id: "memory-01",
    src: "/memories/memory-1.svg",
    title: "The First Little Spark",
    date: "14 February 2026",
    caption: "Where every quiet glance felt like home.",
    description:
      "I still remember how softly time slowed down when you smiled. Even in an ordinary afternoon, everything around us felt bathed in warm rose light.",
    quote: "Some moments don't just pass—they stay forever.",
    hiddenMessage: "P.S. My heart knew before I even admitted it out loud. ♡",
    aspectRatio: 3 / 4,
    order: 1,
  },
  {
    id: "memory-02",
    src: "/memories/memory-2.svg",
    title: "Golden Hour Walk",
    date: "29 March 2026",
    caption: "Walking nowhere in particular, just with you.",
    description:
      "Long conversations, gentle laughter, and the sky turning cotton pink above us. I never wanted the walk to end.",
    quote: "Any road feels short when your hand is in mine.",
    hiddenMessage: "You looked effortlessly radiant in that sunset glow.",
    aspectRatio: 4 / 3,
    order: 2,
  },
  {
    id: "memory-03",
    src: "/memories/memory-3.svg",
    title: "Coffee & Silly Jokes",
    date: "18 May 2026",
    caption: "Two cups, endless teasing, zero worries.",
    description:
      "Proof that we don't need grand plans to have the happiest day—just your laugh across a small table.",
    quote: "Your laughter is still my favourite melody.",
    hiddenMessage: "I kept smiling about that joke for three days straight.",
    aspectRatio: 1,
    order: 3,
  },
  {
    id: "memory-04",
    src: "/memories/memory-4.svg",
    title: "Monsoon Rain & Warmth",
    date: "24 July 2026",
    caption: "Raindrops outside, quiet comfort beside you.",
    description:
      "While the rain painted silver streaks across the window, sitting beside you felt calmer than any place on earth.",
    quote: "Baarish bhi kam haseen lagti hai tumhare bina.",
    hiddenMessage: "Every rainy evening still reminds me of this moment.",
    aspectRatio: 4 / 5,
    order: 4,
  },
  {
    id: "memory-05",
    src: "/memories/memory-5.svg",
    title: "Starlit Midnight Talks",
    date: "11 October 2026",
    caption: "Sharing dreams under a midnight plum sky.",
    description:
      "Counting stars, making quiet promises, and realising how lucky I am to have someone who listens with her whole heart.",
    quote: "Under a million stars, I only ever look at you.",
    hiddenMessage: "Every wish I made that night was about us in 2027.",
    aspectRatio: 3 / 2,
    order: 5,
  },
  {
    id: "memory-06",
    src: "/memories/memory-6.svg",
    title: "Stepping Into 2027",
    date: "31 December 2026",
    caption: "Our favourite chapter is only just beginning.",
    description:
      "Looking back at every frame of 2026, my favourite view in every single memory is simply you—happy, glowing, and mine to cherish.",
    quote: "Here is to 365 more mornings starting with you.",
    hiddenMessage: "Thank you for making 2026 unforgettable, My Love. ♡",
    aspectRatio: 3 / 4,
    order: 6,
  },
];

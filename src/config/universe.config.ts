/**
 * Central Personalised Configuration — Our Universe 2027
 *
 * Edit values in this file to customise names, messages, romantic quotes,
 * countdown target, theme colours, and your custom music file path.
 *
 * SECURITY NOTE:
 * Keep private photographs, couple quiz answers, girlfriend's written replies,
 * and admin secrets OUT of this public config file. Those belong in Supabase
 * with authenticated Row-Level Security in Phase 2.
 */

export const DEFAULT_FINALE_FINAL_MESSAGE = `My Love,

Another year begins, and once again, the person
I want beside me is you.

I hope 2027 brings you everything you have been
working for, everything you have been praying for,
and every happiness your heart deserves.

I want to see you achieve your dreams, celebrate
your victories and smile even on ordinary days.

I want more late-night conversations, more silly
arguments, more unexpected adventures and countless
little moments that belong only to us.

There will be days when things aren't perfect,
but I hope we always find our way back to each other.

Thank you for being a beautiful part of my life.

If I had to choose again, in another year,
in another lifetime, I would still choose you.

Happy New Year, my favourite person.

Forever yours,
Akash ♡`;

export const UNIVERSE_CONFIG = {
  partner: {
    girlfriendName: "My Love",
    authorName: "Akash",
  },

  meta: {
    siteTitle: "Our Universe 2027",
    description:
      "An interactive digital love letter and New Year experience crafted with love.",
  },

  theme: {
    colors: {
      pearlWhite: "#FFF8FB",
      blushPink: "#FFE4EF",
      cottonPink: "#FFB7D5",
      romanticRose: "#FF699E",
      deepRose: "#D6336C",
      midnightPlum: "#261327",
      champagneGold: "#E8C5A0",
    },
  },

  loading: {
    messages: [
      "Creating our little universe...",
      "Collecting our beautiful memories...",
      "Adding a little magic...",
      "Made with love, just for you.",
    ],
    /** Minimum showcase duration (ms) when assets load instantaneously */
    minDisplayMs: 2400,
    /** Safety cap (ms) if WebGL or fonts stall on slow connections */
    fallbackTimeoutMs: 5500,
  },

  unlock: {
    greetingPrefix: "Hey,",
    subtitle: "I made something special for you.",
    holdPrompt: "Hold my heart for 3 seconds",
    accessibleActionLabel: "Or tap gently to unlock",
    holdDurationMs: 3000,
  },

  newYear: {
    /** Target midnight in IST (UTC+05:30): 1 January 2027, 12:00 AM IST */
    countdownTargetIso: "2027-01-01T00:00:00+05:30",
    timezoneLabel: "IST",
    preMidnightQuote: "Thank you for being my favourite part of 2026.",
    celebrationHeadingPrefix: "Happy New Year,",
    celebrationLines: [
      "365 new days.",
      "365 new reasons to love you.",
      "And another beautiful chapter of us.",
    ],
    previewButtonLabel: "Preview 2027 Celebration",
    continueButtonLabel: "Step Into 2027 ♡",
  },

  hero: {
    heading: "Our Universe",
    year: "2027",
    subtitle: "Out of billions of people,\nI would still choose you.",
    ctaLabel: "Explore Our Story ♡",
    romanticQuotes: [
      "Every universe I imagine begins and ends with you.",
      "You are the softest glow in every room and every year.",
      "In all the noise of the world, your hand feels like home.",
      "Here is to every midnight, every laugh, and every quiet morning ahead.",
    ],
  },

  music: {
    /**
     * Place any optional custom MP3/WAV track inside `assets/music/` and select it
     * via the Admin Dashboard. When no song is supplied, music controls hide gracefully.
     */
    filePath: "",
    trackTitle: "Our Song",
    volume: 0.6,
  },

  /**
   * Phase 2 feature blueprint (read-only metadata only; modules stay locked in Phase 1).
   */
  phase2Blueprint: [
    {
      id: "gallery",
      title: "Personal Photo Gallery",
      subtitle: "Private polaroids & quiet moments stored securely",
    },
    {
      id: "memory-book",
      title: "Interactive Memory Book",
      subtitle: "Chapters of our favourite dates & little milestones",
    },
    {
      id: "love-letters",
      title: "Custom Love Letters",
      subtitle: "Sealed notes waiting for the moments you need them",
    },
    {
      id: "couple-quiz",
      title: "Our Couple Quiz",
      subtitle: "Playful questions & your private written replies",
    },
    {
      id: "wishes-27",
      title: "27 Wishes for 2027",
      subtitle: "Twenty-seven promises & adventures for our new year",
    },
    {
      id: "mini-games",
      title: "Romantic Mini-Games",
      subtitle: "Catching stars & constellations made just for two",
    },
  ],
} as const;

export type UniverseConfig = typeof UNIVERSE_CONFIG;

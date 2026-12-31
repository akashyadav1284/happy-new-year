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

export const DEFAULT_FINALE_FINAL_MESSAGE = `Happy New Year, Meri Guddu! ❤️

Thank you for being such a beautiful part of my life.

Tum meri favourite notification ho,
meri favourite smile ho,
meri favourite person ho,
aur meri sabse pyari baby ho.

I want to annoy you, make you laugh,
take care of you, hold your hand
and create countless memories with you.

I don't know what the future has planned for us,
but I know that I want you in mine.

I love you more than these words,
more than these animations,
and definitely more than this little website
could ever express.

Happy New Year 2027, Babyyyy! 😘💋

Forever yours,
Akash`;

export const UNIVERSE_CONFIG = {
  partner: {
    girlfriendName: "Guddu",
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
      "Creating our little universe for Guddu...",
      "Collecting Akash & Guddu's beautiful memories...",
      "Adding a little magic for my baby...",
      "Made with love by Akash, just for Guddu. ❤️",
    ],
    /** Minimum showcase duration (ms) when assets load instantaneously */
    minDisplayMs: 2400,
    /** Safety cap (ms) if WebGL or fonts stall on slow connections */
    fallbackTimeoutMs: 5500,
  },

  unlock: {
    greetingPrefix: "Hey Guddu, my beautiful baby! 💗",
    subtitle: "I made something special just for you, Baby.",
    holdPrompt: "Touch my heart, Guddu ❤️",
    accessibleActionLabel: "Or tap gently to unlock, Baby ♡",
    holdDurationMs: 3000,
  },

  newYear: {
    /** Target midnight in IST (UTC+05:30): 1 January 2027, 12:00 AM IST */
    countdownTargetIso: "2027-01-01T00:00:00+05:30",
    timezoneLabel: "IST",
    preMidnightQuote: "Thank you for being my favourite part of 2026, Meri Guddu.",
    celebrationHeadingPrefix: "Happy New Year 2027, Meri Guddu! 😘",
    celebrationLines: [
      "365 new days of Akash & Guddu.",
      "365 new reasons to love you, Baby.",
      "Har saal badalta rahe, bas tumhara aur mera saath kabhi na badle. ❤️",
    ],
    previewButtonLabel: "Preview 2027 Celebration",
    continueButtonLabel: "Step Into 2027 ♡",
  },

  hero: {
    heading: "Our Universe",
    year: "2027",
    subtitle: "Out of billions of people,\nAkash would still choose Guddu.",
    ctaLabel: "Explore Our Story ♡",
    romanticQuotes: [
      "Happy New Year, meri pyari Guddu! ❤️",
      "Guddu, tumhari smile kabhi kam na ho, aur tumhari khushiyan kabhi khatam na ho.",
      "365 new days of Akash irritating Guddu and Guddu still loving Akash. 😂❤️",
      "Another year, another chapter, another beautiful journey of Akash & Guddu.",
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

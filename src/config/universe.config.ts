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

export const DEFAULT_FINALE_FINAL_MESSAGE = `Meri pyaari Gudduuuuu ❤️

First of all, I LOVEEEE YOUUUU SOOO MUCHHH YRRR! 😭❤️

Aapne iss saal mere saath jitna bhi time spend kiya hai na, uske liye thank you so much, baby. Sach mein yrr, aap mere liye bahut zyada special ho. Shayad main kabhi words mein explain bhi nahi kar paunga ki aap mere liye kitni important ho. 🥹❤️

Humari iss saal ki bahut saari achhi-achhi memories hain, aur meri bas yahi wish hai ki agle saal bhi aur uske baad har saal hum aise hi memories banate rahein, ek dusre ko pareshan karte rahein, haste rahein aur hamesha saath rahein.

Pata hai Guddu, mujhe aapke saath abhi bahut kuch karna hai yrrr… 🫠💗

Bahut saari dates pe jaana hai, bahut saari photos leni hain, thodi si ladaiyan karni hain, bahut saara pyaar karna hai, late-night conversations karni hain aur hazaaron kisses toh abhi pending hain meri baby kiii. 😘💋

Mujhe aapke saath duniya ghoomni hai, naye experiences lene hain aur ek din saath baithkar apni purani photos dekhte hue hasna hai.

Aur jab hum boodhe ho jaayenge na, tab bhi mujhe aapko aise hi pareshan karna hai aur aapke nakhre uthane hain. 😂❤️

Baby, meri ek aur wish hai…

Aap life mein jo bhi achieve karna chahti ho, woh sab aapko mile. Aapki woh pyaari si smile kabhi kam na ho. Aap hamesha khush raho, healthy raho aur apne saare dreams poore karo. Main aapko life mein bahut successful dekhna chahta hoon aur aapki har chhoti-badi achievement pe sabse zyada khush hona chahta hoon. 🫂❤️

Kabhi anjaane mein maine aapko hurt kiya ho ya aapko bura feel karwaya ho, toh uske liye I'm really sorry, baby. Main aage aur achhe se aapko samajhne ki koshish karunga.

Aur haan, aapko pareshan karna band karne ka promise main bilkul nahi kar raha hoon. Woh toh mera favourite kaam hai. 😂😘

Aur haan baby, aapke liye ek chhoti si shayari bhi hai… 💌

Saal badalte rahenge, kahaniyan banti rahengi,
Kabhi aap mujhe sataogi, kabhi meri shararatein chalti rahengi.
Bas ek khwahish hai meri aane wale har saal mein,
Aapka haath ho mere haath mein, aur muskurahat ho har haal mein.

Meri bas itni si khwahish hai ki jab 31 December 2027 aaye, tab bhi main aapke liye aise hi kuch special bana raha hoon, aur hum dono ke paas iss saal se bhi zyada khoobsurat memories hon. 🥹❤️

HAPPYYYY NEW YEARRRR 2027 MERI GUDDUUUUU! 🎀❤️

I LOVEEEE YOUUUU SOOOOO MUCHHHH MERI BABYYYYY! 😭❤️😘💋

Meri Guddu, meri baby, meri favourite person, meri jaan. 🫶🏻

Mummmmmmmahhhhhhhhh! 😘😘😘💋💋💋

Aapka thoda sa pagal, thoda sa irritating, lekin aapse bahuttttt zyada pyaar karne wala,

Akash ❤️

Akash & Guddu — 2027 to Infinity ♾️💗`;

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

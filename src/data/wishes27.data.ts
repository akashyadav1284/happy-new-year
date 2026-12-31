import type { NewYearWish27 } from "@/types/phase3";

const RAW_WISHES: string[] = [
  "Happy New Year, meri pyari Guddu! ❤️",
  "May 2027 bring endless happiness to my baby.",
  "May Akash and Guddu create the most beautiful memories together this year.",
  "May every little dream of my Guddu come true.",
  "May our little fights always end with big hugs and unlimited kisses. 😘",
  "May Akash & Guddu travel together, laugh together and grow together.",
  "Baby, I hope this year gives you everything your beautiful heart deserves.",
  "May our love become stronger with every passing day.",
  "Guddu, tumhari smile kabhi kam na ho, aur tumhari khushiyan kabhi khatam na ho.",
  "May 2027 be filled with more dates, more pictures, more hugs, more kisses and more of us.",
  "May Akash always find new reasons to make his Guddu smile.",
  "Har saal badalta rahe, bas tumhara aur mera saath kabhi na badle. ❤️",
  "365 new days of Akash irritating Guddu and Guddu still loving Akash. 😂❤️",
  "Baby, I wish we get more real kisses than kiss emojis this year. 💋",
  "Another year, another chapter, another beautiful journey of Akash & Guddu.",
  "Meri Guddu, tumhara har ek din pyaar, sukoon aur hassi se bhara ho.",
  "May every late-night call of ours turn into unforgettable memories.",
  "Jitni baar bhi tum gussa ho, utni hi baar main tumhe gale lagakar manaun. 🫂",
  "May Guddu always feel like the most loved, cherished girl in the whole universe.",
  "2027 mein hum aur zyada ghumenge, aur zyada hasenge, aur saath rahenge.",
  "Baby, may your confidence shine brighter than every firework tonight.",
  "Har subah meri Good Morning se aur har raat meri Goodnight kiss se shuru ho. 😘",
  "May every tough day become lighter the moment we hold each other's hand.",
  "Guddu, tum meri duaon ka sabse pyara jawab ho — stay happy always.",
  "May our bond stay pure, silly, warm, and unbreakable through 2027 and beyond.",
  "Bas yahi dua hai ki har naya saal Akash aur Guddu ek saath celebrate karein. ❤️",
  "May 2027 become Akash & Guddu's most magical forever chapter yet.",
];

export const WISHES_27_DATA: NewYearWish27[] = RAW_WISHES.map((text, idx) => {
  // Golden-angle spiral distribution across the moonlit wishing meadow
  const angle = idx * 2.3999632;
  const radius = 1.15 + Math.sqrt((idx + 1) / RAW_WISHES.length) * 3.1;
  return {
    id: `wish-${String(idx + 1).padStart(2, "0")}`,
    number: idx + 1,
    text,
    x: Number((Math.cos(angle) * radius).toFixed(3)),
    z: Number((Math.sin(angle) * radius * 0.72 - 0.5).toFixed(3)),
  };
});

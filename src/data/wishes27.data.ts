import type { NewYearWish27 } from "@/types/phase3";

const RAW_WISHES: string[] = [
  "May your beautiful smile never fade.",
  "May all your dreams slowly become reality.",
  "May your hard work bring you success.",
  "May you always remain healthy and happy.",
  "May your heart find peace on difficult days.",
  "May this year bring unexpected happiness.",
  "May you always believe in yourself.",
  "May your worries become smaller.",
  "May your confidence grow every day.",
  "May you laugh until your stomach hurts.",
  "May every little victory make you proud.",
  "May you always feel loved and appreciated.",
  "May we create countless beautiful memories.",
  "May we explore beautiful places together.",
  "May our little fights end with big hugs.",
  "May we understand each other more deeply.",
  "May we celebrate each other's achievements.",
  "May we support each other through difficult times.",
  "May our late-night conversations never end.",
  "May our bond grow stronger every day.",
  "May we find happiness in ordinary moments.",
  "May we always make time for each other.",
  "May our shared dreams become reality.",
  "May we never stop appreciating each other.",
  "May this year be gentle with your heart.",
  "May you always remember how special you are.",
  "May 2027 become our most beautiful chapter yet.",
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

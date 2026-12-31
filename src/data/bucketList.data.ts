import type { BucketListItem } from "@/types/phase3";

export const DELULU_BUCKET_CATEGORIES = [
  "Bare Minimum",
  "Princess Treatment",
  "Green Flag",
  "Boyfriend Duties",
  "Delulu Goals",
  "Husband Material",
  "Desi Romance",
  "Certified Lover Boy",
  "Relationship Survival",
  "Forever Us",
] as const;

export const BUCKET_LIST_REACTIONS = [
  "Bare minimum hai baby, isme kya hai 😭",
  "Princess treatment toh banta hai meri Guddu ka 🎀",
  "Akash has officially accepted this mission 🫡",
  "Guddu madam ki demand noted 😂❤️",
  "Unlimited kisses approved 😘",
  "Certified green flag moment 💚",
] as const;

export const LEGACY_GENERIC_BUCKET_TITLES = [
  "Travel together.",
  "Watch a sunrise together.",
  "Go on a long drive.",
  "Take more photographs together.",
  "Celebrate every little achievement.",
  "Have a romantic dinner.",
  "Watch the stars together.",
  "Learn something new together.",
  "Create our own traditions.",
  "Make unforgettable memories.",
] as const;

export const BUCKET_LIST_DATA: BucketListItem[] = [
  { id: "delulu-01", title: "Random forehead kisses.", category: "Bare Minimum" },
  { id: "delulu-02", title: "Tie Guddu's shoelaces.", category: "Princess Treatment" },
  { id: "delulu-03", title: "Bring flowers without any occasion.", category: "Green Flag" },
  { id: "delulu-04", title: "Peel oranges for each other.", category: "Husband Material" },
  { id: "delulu-05", title: "Walk on the road side of the footpath.", category: "Boyfriend Duties" },
  { id: "delulu-06", title: "Carry Guddu's handbag.", category: "Princess Treatment" },
  { id: "delulu-07", title: "Remember her random food cravings.", category: "Green Flag" },
  { id: "delulu-08", title: "Give her my hoodie permanently.", category: "Certified Lover Boy" },
  { id: "delulu-09", title: "Buy chocolates when she's angry.", category: "Relationship Survival" },
  { id: "delulu-10", title: "Take candid pictures of Guddu.", category: "Boyfriend Duties" },
  { id: "delulu-11", title: "Recreate Pinterest couple poses.", category: "Delulu Goals" },
  { id: "delulu-12", title: "Make cute couple reels.", category: "Delulu Goals" },
  { id: "delulu-13", title: "Wear matching outfits.", category: "Delulu Goals" },
  { id: "delulu-14", title: "Late-night Maggi dates.", category: "Desi Romance" },
  { id: "delulu-15", title: "Golgappa dates.", category: "Desi Romance" },
  { id: "delulu-16", title: "Random ice cream dates.", category: "Bare Minimum" },
  { id: "delulu-17", title: "Listen to Guddu's unlimited yapping.", category: "Husband Material" },
  { id: "delulu-18", title: "Understand her mood from one \"Hmm\".", category: "Relationship Survival" },
  { id: "delulu-19", title: "Survive the \"Mujhe kuch nahi hua\" situation.", category: "Relationship Survival" },
  { id: "delulu-20", title: "Take 100 photos until she approves one.", category: "Boyfriend Duties" },
  { id: "delulu-21", title: "Learn to cook her favourite dish.", category: "Husband Material" },
  { id: "delulu-22", title: "Have a cute grocery shopping date.", category: "Certified Lover Boy" },
  { id: "delulu-23", title: "Complete 1000 kisses in 2027.", category: "Certified Lover Boy" },
  { id: "delulu-24", title: "Annoy Guddu every single day.", category: "Forever Us" },
  { id: "delulu-25", title: "Fall in love with each other every day.", category: "Forever Us" },
];

/**
 * Returns a tailored playful Hinglish reaction for each selected Gen-Z demand.
 */
export function getBucketListReaction(item: BucketListItem): string {
  const cat = item.category.toLowerCase();
  const title = item.title.toLowerCase();
  if (title.includes("kiss")) return BUCKET_LIST_REACTIONS[4];
  if (cat.includes("bare minimum")) return BUCKET_LIST_REACTIONS[0];
  if (cat.includes("princess")) return BUCKET_LIST_REACTIONS[1];
  if (cat.includes("green flag")) return BUCKET_LIST_REACTIONS[5];
  if (
    cat.includes("boyfriend") ||
    cat.includes("husband") ||
    cat.includes("survival")
  ) {
    return BUCKET_LIST_REACTIONS[2];
  }
  if (cat.includes("lover boy") || cat.includes("forever")) {
    return BUCKET_LIST_REACTIONS[4];
  }
  return BUCKET_LIST_REACTIONS[3];
}

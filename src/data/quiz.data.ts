import type { QuizQuestion } from "@/types/phase3";

export const LEGACY_QUIZ_IDS = [
  "q-01",
  "q-02",
  "q-03",
  "q-04",
  "q-05",
  "q-06",
  "q-07",
  "q-08",
  "q-09",
  "q-10",
  "q-11",
  "q-12",
  "q-13",
  "q-14",
  "q-15",
  "q-16",
  "q-17",
] as const;

/**
 * Active 8-Question Love Quiz for Guddu (5 MCQs + 2 One-Word + 1 One-Line)
 * Editable via the Admin Dashboard Quiz Builder and stored in MongoDB.
 */
export const QUIZ_QUESTIONS_DATA: QuizQuestion[] = [
  {
    id: "guddu-q-01",
    order: 1,
    type: "single_choice",
    prompt: "Baby, what am I to you? 🥹",
    options: [
      { id: "a", label: "A. My favourite person ❤️" },
      { id: "b", label: "B. My personal headache 😂" },
      { id: "c", label: "C. My future husband 💍" },
      { id: "d", label: "D. All of the above 😭" },
    ],
    reactionNote: "Option D hits the hardest—headache bhi aur husband bhi 😭❤️",
  },
  {
    id: "guddu-q-02",
    order: 2,
    type: "single_choice",
    prompt: "Agar main abhi aapke saamne aa jaun toh sabse pehle kya karogi?",
    options: [
      { id: "a", label: "A. Tight hug 🫂" },
      { id: "b", label: "B. Ek pyaari si kiss 😘" },
      { id: "c", label: "C. Pehle maarungi, phir hug karungi 😂" },
      { id: "d", label: "D. Sharam aa jayegi 🙈" },
    ],
    reactionNote: "Koi baat nahi, maar bhi kha lunga ek tight hug ke liye 🫂❤️",
  },
  {
    id: "guddu-q-03",
    order: 3,
    type: "single_choice",
    prompt: "According to you, what kind of boyfriend is Akash?",
    options: [
      { id: "a", label: "A. Green Flag 💚" },
      { id: "b", label: "B. Entire Green Forest 🌳" },
      { id: "c", label: "C. Certified Pagal 🤡" },
      { id: "d", label: "D. Husband Material 💍" },
    ],
    reactionNote: "Certified Pagal sirf apni Guddu ke liye 😘✨",
  },
  {
    id: "guddu-q-04",
    order: 4,
    type: "single_choice",
    prompt: "Baby, agar hum dono ki fight ho jaaye toh kaun pehle manayega?",
    options: [
      { id: "a", label: "A. Akash" },
      { id: "b", label: "B. Obviously Akash" },
      { id: "c", label: "C. Akash hi manayega 😂" },
      { id: "d", label: "D. Main bhi kabhi mana lungi 🥹" },
    ],
    reactionNote: "Chahe galti kiski bhi ho, manana toh Akash ko hi hai 😂❤️",
  },
  {
    id: "guddu-q-05",
    order: 5,
    type: "single_choice",
    prompt: "What would you prefer from me in 2027?",
    options: [
      { id: "a", label: "A. Unlimited kisses 💋" },
      { id: "b", label: "B. Unlimited hugs 🫂" },
      { id: "c", label: "C. Unlimited princess treatment 🎀" },
      { id: "d", label: "D. Sab kuch chahiye mujhe 😭❤️" },
    ],
    reactionNote: "Sab kuch approved, Guddu madam! Lifetime subscription 😘🎀",
  },
  {
    id: "guddu-q-06",
    order: 6,
    type: "short_text",
    prompt: "Describe your Akash in one word. ❤️",
    hint: "One-word answer",
    placeholder: "Only one word, baby...",
    reactionNote: "Ek word mein dil jeet liya, baby ❤️",
  },
  {
    id: "guddu-q-07",
    order: 7,
    type: "short_text",
    prompt: "What's your favourite thing about me? 🙈",
    hint: "One-word answer",
    placeholder: "Tell me Guddu...",
    reactionNote: "Akash is literally blushing right now 🙈💗",
  },
  {
    id: "guddu-q-08",
    order: 8,
    type: "long_paragraph",
    prompt:
      "If you could make one wish for Akash and Guddu in 2027, what would it be? 💗",
    hint: "One-line wish for us",
    placeholder: "Write your little wish for us, baby...",
    reactionNote: "May every word of your wish come true for us in 2027 ♾️❤️",
  },
];

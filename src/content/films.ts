/** The films of "Show the Working". They are made in the show-the-working project, and their files are in public/films. */
export type Film = {
  /** Its folder in public/films, with wide.mp4, tall.mp4 and a cover for each */
  id: string;
  title: string;
  about: string;
  seconds: number;
  /** The idea on the Learn page that lets people try the same thing */
  idea: string;
  /** Every line that is spoken */
  words: string[];
};

export const films: Film[] = [
  {
    id: "001",
    title: "It never looked it up",
    about: "Where does an AI find its answer? Watch one sentence being finished, twice.",
    seconds: 56,
    idea: "likely-is-not-true",
    words: [
      "When an AI finishes this sentence, where does it look up the answer?",
      "Nowhere. On its own, a language model opens no book, and no database.",
      "It cuts your words into pieces, called tokens. Then it gives every token it knows a chance of coming next. Here, a thousand dots share those chances.",
      "One dot is picked. Its word joins the sentence. Then everything runs again, one piece at a time.",
      "But rewind, and let another dot win. Sydney is not the capital. It was only likely enough to be picked. And the sentence sounds just as sure.",
      "So don’t ask whether it sounds sure. Ask where it came from.",
      "Confident is not the same as checked.",
    ],
  },
];

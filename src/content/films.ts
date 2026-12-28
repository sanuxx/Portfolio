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

/** The newest first */
export const films: Film[] = [
  {
    id: "007",
    title: "The queue you cannot see",
    about: "A server that is busy 95 percent of the time sounds efficient. So why is everyone waiting?",
    seconds: 60,
    idea: "how-busy",
    words: [
      "This server is busy 95 percent of the time. That sounds efficient. It is also why you are waiting.",
      "Think of a tea shop with one person serving. Each cup takes about a minute.",
      "If people came evenly, nobody would wait. But they come in bunches. And a quiet minute cannot be saved for later.",
      "Half busy, the average wait is one minute. At 80 percent, four minutes. At 90 percent, nine. At 95, nineteen.",
      "Now open a second counter, for the same customers. The average wait falls to 17 seconds.",
      "Servers have queues as well. You just can’t see it. You see a page that will not load.",
      "Nearly full is already slow. Leave some room.",
    ],
  },
  {
    id: "006",
    title: "A map where meaning is distance",
    about: "You remember what a message was about, but not the words. How can a computer still find it?",
    seconds: 60,
    idea: "search-by-meaning",
    words: [
      "You remember what a message was about. But not the words.",
      "So you search for “broken phone”. Nothing. The search looks for those exact words. But your friend wrote: “The screen cracked when I dropped it.”",
      "An AI model can read it another way. It turns each message into numbers. For this model, 384 of them. Together, they work like a place on a map.",
      "Messages about the same thing land close together. Nobody sorted them. The model learned this from how people write.",
      "Now put your search on the same map. The nearest message is the one you wanted. And they don’t share a single word.",
      "But be careful. “The bus is late.” “The bus is not late.” Opposite messages. Almost the same spot.",
      "Near means about the same thing. It doesn’t mean true.",
    ],
  },
  {
    id: "005",
    title: "Pull the bottom block first",
    about: "Six months of work falls down because of one wrong guess. How do you find it in a week?",
    seconds: 58,
    idea: "which-guess-first",
    words: [
      "Six months of work. One wrong guess at the bottom.",
      "Every idea is a stack of guesses. Take an app for sharing leftover dinner. We like to test the guesses at the top. They are the fun ones.",
      "So ask two things about each one. If it is wrong, what falls with it? And how sure are we, really?",
      "The top one is a wild guess, but nothing stands on it. The bottom one holds up everything. And we only hope it is true.",
      "So take it out, and test it alone. Cook some extra rice and curry. Knock on ten doors. If it breaks now, you lose a week. Not six months.",
      "Then try a better guess, and test that. When it holds, build on it.",
      "Start where being wrong would hurt most.",
    ],
  },
  {
    id: "004",
    title: "Three questions, three builds",
    about: "Say you want a field to ask for water. What do you build first? That depends on what you don’t know.",
    seconds: 57,
    idea: "what-to-build-first",
    words: [
      "They built it beautifully. It answered the wrong question.",
      "Say you want a field to ask for water. What do you build first? That depends on what you don’t know.",
      "Can it work at all? Then build a proof of concept. One pot of soil and a few wires. Ugly is fine.",
      "Will people understand it? Then build a prototype. It can be cardboard, with nothing inside. Show a number, and they stop to think. Show two words, and they know what to do.",
      "Will anyone really use it? Then release a minimum viable product. Small, but real. One field, one farmer, one message.",
      "These are not three steps to climb. They are three different questions.",
      "Build the smallest thing that can answer yours.",
    ],
  },
  {
    id: "003",
    title: "The retry that took it down",
    about: "A service fails for two seconds. Why does the trouble last forty-five? Watch a thousand clients try again.",
    seconds: 55,
    idea: "trying-again",
    words: [
      "The service failed for two seconds. The retries made it last forty-five.",
      "A thousand clients failed together, so they all try again together. The moment it stands up, they knock it over.",
      "So wait longer each time. One second, then two, then four. Fewer waves. But they still arrive together.",
      "Now let every client wait a random time. The wave becomes a stream, and the service stays up.",
      "One more trap. Sometimes the payment worked, and only the answer was lost. Try again, and you pay twice.",
      "So give each request its own name. The same name twice counts once.",
      "A good retry is patient, random, and safe to repeat.",
    ],
  },
  {
    id: "002",
    title: "Ten million rows, a few pages",
    about: "How does a database find one customer among ten million? And what does the shortcut cost?",
    seconds: 60,
    idea: "halve-it",
    words: [
      "One customer. Ten million rows. How much must a database read to find them?",
      "Without an index, there is only one way. Read every row, and check each one. Even after a match, it keeps going. There could be another.",
      "An index is a copy of one column, kept in order, and stored in pages.",
      "The first page leads to about a hundred others. Each of those leads to hundreds more. So three steps reach one number in ten million. And three more pages bring back the row.",
      "Same question, same answer. Six pages, instead of ninety thousand.",
      "But nothing is free. Every new row goes into the table, and into every index too.",
      "So index the questions you really ask.",
      "Every new row pays for every index.",
    ],
  },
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

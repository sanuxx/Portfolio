import type { ShapeName } from "@/lib/sparkShapes";

/** The words of "Only a spark", and what the light does behind each of them. *Stars* mark the words that stand out. */
export type Beat = {
  before?: string;
  line?: string;
  more?: string;
  /** Short lines under the main one */
  list?: string[];
  /** Words that stand around the drawing */
  around?: string[];
  /** Who said it */
  from?: string;
  /** Written in Sinhala */
  sinhala?: boolean;
  /** Visitors can hold a button to slow the light down */
  hold?: boolean;
  /** Visitors can press a button and take one breath with the window */
  breathe?: boolean;
  shape: ShapeName;
  /** 1 is so fast that the drawing looks solid, 0 is only a spark */
  speed: number;
  broken?: number;
  hurt?: number;
  dawn?: number;
  /** How far the pendulum swings, 0 is still */
  swing?: number;
};

export const intro = "I was born a Buddhist. But I did not want to be one only because I was born one. So I began to explore. This is what I understood.";

/** The light alone, before it draws anything */
export const start = "It begins with *one small light.*";

export const beats: Beat[] = [
  { shape: "book", speed: 1, before: "Look.", line: "You see *a book.*", hold: true },
  { shape: "book", speed: 0.12, before: "Now look slowly.", line: "There was only ever *one moving light.*" },
  { shape: "book", speed: 0.5, line: "A thought is *like that.*", more: "It comes, and it is gone. But the next one comes so quickly that everything looks solid." },
  { shape: "dot", speed: 0.1, line: "අන්නාසි", sinhala: true, more: "If you cannot read this, it is only a shape. Nothing happens in your mind." },
  { shape: "pineapple", speed: 1, line: "*Pineapple.*", more: "Now something appears. Once, someone showed you a shape and taught you a sound. There is no pineapple here. There is a thought of one.", hold: true },
  { shape: "cup", speed: 1, line: "A cup *falls.*" },
  { shape: "cup", speed: 1, broken: 1, line: "It breaks.", more: "You feel almost nothing." },
  { shape: "cup", speed: 1, hurt: 0.35, line: "Now call it *my* cup." },
  { shape: "cup", speed: 1, broken: 1, hurt: 1, line: "It breaks *again.*", more: "The same cup. The same floor. Only one small word was added, and that is the part that hurts." },
  { shape: "voice", speed: 1, hurt: 1, before: "Someone says,", line: "“You are *not enough.*”", more: "How long would you carry that? A day? Ten years?" },
  { shape: "voice", speed: 0.8, hurt: 0, line: "In what is heard, *only what is heard.*", from: "The Buddha’s advice to Bahiya", more: "It was a sound, and it ended. Everything after that was me, saying it to myself again." },
  { shape: "person", speed: 1, line: "Then *where am I?*", around: ["a name", "a job", "a face", "yesterday", "an opinion", "a plan"], hold: true },
  { shape: "person", speed: 0.13, line: "Look slowly *here too.*", more: "A thought about a name. A thought about a job. A thought about yesterday. Each one comes and goes, and I call all of them “me”." },
  { shape: "dot", speed: 0.1, line: "Stay *gentle* here.", more: "Nothing has been taken from you. You are only putting something down." },
  { shape: "dot", speed: 0.03 },
  { shape: "pendulum", speed: 1, swing: 1, before: "Then a thought comes.", line: "And the mind *swings.*", more: "Toward what I want. Away from what I don’t want. All day long, like a clock.", around: ["I want", "I don’t want"] },
  { shape: "pendulum", speed: 1, swing: 0, line: "See it, and *it slows.*", more: "You do not have to fight it. You only have to notice that it is swinging." },
  { shape: "wander", speed: 0.22, line: "Soon it *wanders off* again.", more: "That is what a mind does. It is not a mistake.", around: ["yesterday", "tomorrow", "what they said", "what if", "I should have", "not yet"] },
  { shape: "home", speed: 1, before: "You noticed.", line: "You are *already home.*", from: "“Mindfulness is our home.” Buddothpado", more: "However far it went, the way back is always this short." },
  { shape: "home", speed: 1, line: "Take *one breath* here.", more: "In, and out. There is nothing else to do.", breathe: true },
  { shape: "sea", speed: 1, dawn: 0.25, line: "Thoughts are *only waves.*", more: "They rise, and they fall. You do not have to stop the sea to be at peace with it." },
  { shape: "world", speed: 1, dawn: 0.75, line: "The world *comes back.*", more: "The tea is still warm. The people you love are still here. Nothing is missing, except the weight.", hold: true },
  { shape: "rainbow", speed: 1, dawn: 0.6, line: "Love it *without owning it.*", more: "Nobody cries because a rainbow cannot be taken home. You look up, and you are glad that you saw it." },
  { shape: "world", speed: 1, dawn: 1, before: "And this is what it is all for.", line: "A *lighter* heart.", list: ["Less burning.", "Less holding.", "More kindness."] },
];

/** Things to try on an ordinary day */
export const everyday = [
  { when: "When you eat", try: "There is a taste. See if it needs an owner." },
  { when: "When the wind touches you", try: "There is coolness. That is already enough." },
  { when: "When someone is harsh", try: "First there is a sound. Notice what you add to it." },
  { when: "When you want something badly", try: "Look at how much value you gave it, and when you gave it." },
  { when: "When your mind runs away", try: "Come back to one breath. That is home." },
  { when: "When it is all too much", try: "Look at one thought. One leaf shows you how the whole tree is made." },
  { when: "When you meet another living thing", try: "It hurts the way I hurt. Even the smallest one." },
  { when: "When the day is over", try: "Write down where your mind went today. Read it like a story." },
];

export const source = { title: "The True Dhamma has Awakened, Volumes One to Four and Six", by: "Buddothpado", href: "https://www.youtube.com/@Buddothpado" };

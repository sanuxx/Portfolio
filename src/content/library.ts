/** Choices shared by the admin screen and the pages. */
export const topics = ["Research together", "A project", "A question", "Just saying hello"] as const;

/** Backgrounds for hobbies, drawn by src/components/HobbyScene.tsx */
export const hobbyScenes = [
  { value: "lights", label: "Lights coming into focus (photography)" },
  { value: "meadow", label: "Grass in the wind (nature)" },
  { value: "strings", label: "Strings that answer the cursor (music)" },
  { value: "waves", label: "Slow waves (anything else)" },
] as const;
export type HobbyScene = (typeof hobbyScenes)[number]["value"];

/** Animated ideas. src/lib/lessonVisuals.ts draws them, and src/lib/ideas.ts lets visitors play with them. */
export const lessonVisuals = [
  { value: "descent", label: "Learning: a ball finds the lowest point" },
  { value: "retrieval", label: "Retrieval: finding text by meaning" },
  { value: "halving", label: "Binary search: halving a list" },
  { value: "address", label: "DNS: a name becomes an address" },
  { value: "bottleneck", label: "Bottleneck: work waits at the narrowest part" },
  { value: "rootcause", label: "Root cause: following a crack to its source" },
  { value: "nextword", label: "Next word: likely is not the same as true" },
  { value: "retry", label: "Trying again: a crowd that comes back together" },
  { value: "match", label: "What to build: a question and the thing that answers it" },
  { value: "tower", label: "Which guess first: a tower that can fall" },
  { value: "shop", label: "How busy: a queue that suddenly grows" },
] as const;
export type LessonVisual = (typeof lessonVisuals)[number]["value"];

/** What an idea on the Learn page is about, in the order they follow each other. */
export const lessonGroups = [
  { value: "work", label: "How work works" },
  { value: "ai", label: "How AI works" },
  { value: "computers", label: "How computers work" },
] as const;
export type LessonGroup = (typeof lessonGroups)[number]["value"];

/** What the steps of an entry on the Research and Innovation page are called. The first name is the one that is saved. */
export const researchSteps = [
  { value: "Exploring", research: "Exploring", innovation: "Idea" },
  { value: "In progress", research: "In progress", innovation: "Prototype" },
  { value: "Published", research: "Published", innovation: "In use" },
] as const;
export type ResearchKind = "research" | "innovation";

export const covers = ["lime", "lavender", "peach", "sky", "ink"] as const;
export type Cover = (typeof covers)[number];

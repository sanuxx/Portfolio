export type Mood = "waiting" | "running" | "done";
export type LiveName = "agents" | "support" | "code" | "modules" | "wheel" | "order";

/** What each live scene says. press is read aloud by screen readers. */
export const words: Record<LiveName, Record<Mood | "press", string>> = {
  agents: { press: "Approve the plan", waiting: "The plan is waiting for you", running: "Approved. The agent is working", done: "Done, with your approval" },
  support: { press: "Ask a question", waiting: "Ask it something", running: "Searching the documents", done: "Answered, with the source" },
  code: { press: "Scan the code", waiting: "Press the lock to scan", running: "Checking every line", done: "Checked and locked" },
  modules: { press: "Rearrange the tray", waiting: "One piece is missing", running: "Rearranging", done: "Same tray, new arrangement" },
  wheel: { press: "Spin the wheel", waiting: "Give it a spin", running: "Up to speed, then braking", done: "Stopped. Spin it again?" },
  order: { press: "Untangle the cables", waiting: "Press to untangle", running: "Finding the order in it", done: "Every line in its place" },
};

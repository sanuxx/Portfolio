/** A made-up example that shows how a process is mapped and redesigned.
 *  Places are percentages of the map: across and down, on wide screens and then on tall ones. */
type Place = { wide: [number, number]; tall: [number, number] };
export type Before = Place & { text: string; becomes: number };
export type After = Place & { text: string; note: string; by: "person" | "system" };

export const processExample = {
  title: ["From tangle", "to flow."],
  intro: "An everyday example: getting approval to buy something.",
  label: "Illustrative example, not a client project",
  before: [
    { text: "Email a request", becomes: 0, wide: [9, 16], tall: [24, 5] },
    { text: "Ask which form to use", becomes: 0, wide: [33, 8], tall: [75, 13] },
    { text: "Fill in the form", becomes: 0, wide: [60, 20], tall: [25, 24] },
    { text: "Email the manager", becomes: 2, wide: [89, 10], tall: [76, 33] },
    { text: "Wait for a reply", becomes: 2, wide: [78, 48], tall: [27, 44] },
    { text: "Send a reminder", becomes: 2, wide: [52, 52], tall: [75, 53] },
    { text: "Look up the budget", becomes: 1, wide: [24, 46], tall: [25, 64] },
    { text: "Email finance", becomes: 1, wide: [10, 84], tall: [74, 73] },
    { text: "Type it all in again", becomes: 3, wide: [42, 91], tall: [27, 84] },
    { text: "Place the order", becomes: 3, wide: [80, 88], tall: [73, 95] },
  ] satisfies Before[] as Before[],
  /** The way the work really travels, including the times it goes back */
  journey: [0, 1, 2, 3, 4, 5, 3, 6, 7, 2, 8, 9],
  after: [
    { text: "Ask once", note: "One short form", by: "person", wide: [9, 50], tall: [50, 8] },
    { text: "Check budget and policy", note: "In the background", by: "system", wide: [29.5, 50], tall: [50, 29] },
    { text: "Decide", note: "The manager sees everything needed", by: "person", wide: [50, 50], tall: [50, 50] },
    { text: "Place the order", note: "Nothing is typed twice", by: "system", wide: [70.5, 50], tall: [50, 71] },
    { text: "Tell everyone", note: "No chasing for news", by: "system", wide: [91, 50], tall: [50, 92] },
  ] satisfies After[] as After[],
  said: {
    before: "Ten steps. The request waits, goes back twice, and is typed in again.",
    after: "Five steps. A person still makes the decision, and the routine work runs by itself.",
  },
};

/** The words around the growing tree in "The road so far". The stops themselves come from the admin. */

/** One line for each part of the tree's life, spread over the stops */
export const growth = [
  "It begins with a seed.",
  "Two small leaves, turning to the light.",
  "Rain comes. The roots go deeper.",
  "Growing at night, when it is quiet.",
  "Tall enough now to give some shade.",
];

/** Moments of growing up, which pass on the way and are lights in the tree at the end.
 *  `stop` counts from 0, and `on` is how far to the next one. */
export const treeMoments = [
  { text: "First steps", stop: 0, on: 0.42 },
  { text: "First birthday", stop: 0, on: 0.6 },
  { text: "First bicycle", stop: 1, on: 0.5 },
  { text: "Exams", stop: 2, on: 0.42 },
  { text: "Friends", stop: 2, on: 0.6 },
  { text: "Late nights", stop: 3, on: 0.5 },
];

/** Change this each year */
export const treeEnd = { years: "21 years", after: "and still growing." };

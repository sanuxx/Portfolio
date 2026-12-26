export const technologyGroups = ["AI", "Back end", "Front end", "Data", "Infrastructure"] as const;

/** The ink colour of each group. The first four are the site's own accents. */
export const pigments: Record<(typeof technologyGroups)[number], string> = {
  AI: "#d4f05c",
  "Back end": "#c3b2f7",
  "Front end": "#ffb285",
  Data: "#a9dcf5",
  Infrastructure: "#ff86a8",
};

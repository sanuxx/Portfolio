/** Runs once when the server starts. Loads the content system early, so the first visitor who sends something does not wait for it. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  // Not awaited: pages are ready before this is.
  void (async () => {
    const [{ getPayload }, { default: config }] = await Promise.all([import("payload"), import("@payload-config")]);
    const payload = await getPayload({ config });
    await payload.count({ collection: "messages" });
  })().catch((error) => console.error("The content system did not load early:", error instanceof Error ? error.name : "unknown error"));
}

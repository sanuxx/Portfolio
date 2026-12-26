"use server";
import config from "@payload-config";
import { getPayload } from "payload";
import { starLimits } from "@/content/contact";
import { HOUR, hourly } from "./limit";

export type StarState = { sent?: string; error?: string; values?: { question: string; name: string } };

const PER_SITE = 60;
const tooMany = hourly(5);

/** Keeps a visitor's question. It is shown only after it was approved at /admin. */
export async function sendStar(_: StarState, form: FormData): Promise<StarState> {
  const read = (key: string) => {
    const value = form.get(key);
    return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  };
  const values = { question: read("question"), name: read("name") };
  if (values.question.length < 8) return { error: "Please write a little more.", values };
  if (values.question.length > starLimits.question || values.name.length > starLimits.name) return { error: "Please make it a little shorter.", values };
  if (form.get("agree") !== "on") return { error: "Please tick the box, so I may show your question.", values };
  // People never see this field, so only an automated sender fills it in.
  if (read("company_website")) return { sent: values.question };
  const busy = { error: "Many questions arrived at once. Please try again in an hour.", values };
  if (await tooMany()) return busy;
  try {
    const payload = await getPayload({ config });
    const { totalDocs } = await payload.count({ collection: "stars", where: { createdAt: { greater_than: new Date(Date.now() - HOUR).toISOString() } } });
    if (totalDocs >= PER_SITE) return busy;
    // Nothing changes on the site yet, so the pages are not rebuilt.
    await payload.create({ collection: "stars", data: { question: values.question, name: values.name || null, visible: false }, context: { seeding: true } });
    return { sent: values.question };
  } catch (error) {
    console.error("A question could not be saved:", error instanceof Error ? error.name : "unknown error");
    return { error: "That did not work. Please try again in a moment.", values };
  }
}

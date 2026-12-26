"use server";
import config from "@payload-config";
import { getPayload } from "payload";
import { limits } from "@/content/contact";
import { topics } from "@/content/library";
import { fullNumber } from "@/content/phone";
import { HOUR, hourly } from "./limit";

type Field = keyof typeof limits;

export type ContactState = {
  sent?: { name: string; phone: string };
  error?: string;
  fields?: Partial<Record<Field, string>>;
  /** Given back after a problem, so nothing has to be typed again. */
  values?: Record<Field, string>;
  topic?: string;
};

const PER_SITE = 60;
const tooMany = hourly(5);

export async function sendMessage(_: ContactState, form: FormData): Promise<ContactState> {
  const read = (key: string) => {
    const value = form.get(key);
    return typeof value === "string" ? value.replace(/\r\n/g, "\n").trim() : "";
  };
  const values = { name: read("name").replace(/\s+/g, " "), phone: read("phone"), message: read("message") };
  const topic = topics.find((t) => t === read("topic")) ?? null;
  const phone = fullNumber(values.phone);
  const sent = { name: values.name, phone: phone ?? "" };

  const fields: ContactState["fields"] = {};
  if (!values.name) fields.name = "Please add your name.";
  if (!phone) fields.phone = "Please check this number. Start with + and your country code if you are outside Sri Lanka.";
  if (values.message.length < 10) fields.message = "Please write a little more.";
  for (const key of Object.keys(limits) as Field[]) if (values[key].length > limits[key]) fields[key] = `Please keep this under ${limits[key]} characters.`;
  if (!phone || Object.keys(fields).length) return { fields, values, topic: topic ?? undefined };

  // People never see this field, so only an automated sender fills it in.
  if (read("company_website")) return { sent };

  const busy = { error: "The form has had a lot of messages. Please try again in an hour.", values, topic: topic ?? undefined };
  if (await tooMany()) return busy;

  try {
    const payload = await getPayload({ config });
    const { totalDocs } = await payload.count({ collection: "messages", where: { createdAt: { greater_than: new Date(Date.now() - HOUR).toISOString() } } });
    if (totalDocs >= PER_SITE) return busy;
    await payload.create({ collection: "messages", data: { ...values, phone, topic, status: "New" } });
    return { sent };
  } catch (error) {
    console.error("A contact message could not be saved:", error instanceof Error ? error.name : "unknown error");
    return { error: "Your message could not be sent. Please try again in a moment.", values, topic: topic ?? undefined };
  }
}

"use client";
import { filesOnly } from "@/lib/hosting";
import { useActionState, useEffect, useRef } from "react";
import { limits } from "@/content/contact";
import { topics } from "@/content/library";
import { type ContactState, sendMessage } from "@/lib/contact";

const inputs = [
  { name: "name", label: "Your name", autoComplete: "name" },
  { name: "phone", label: "Your WhatsApp number", autoComplete: "tel", type: "tel", placeholder: "077 123 4567" },
] as const;

/** Messages arrive in the admin, with a WhatsApp number to reply to. page is where the form sits, for visitors without JavaScript. topic is chosen in advance. */
export function ContactForm({ page = "/", topic, ask = "Your idea, problem or question" }: { page?: string; topic?: (typeof topics)[number]; ask?: string }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendMessage, {}, `${page}#contact`);
  const root = useRef<HTMLDivElement>(null);

  // Takes keyboard and screen reader users to the result.
  useEffect(() => {
    root.current?.querySelector<HTMLElement>("[aria-invalid=true], [data-result]")?.focus();
  }, [state]);

  if (filesOnly) return <p className="contact-form contact-soon">Messages open soon. This is an early version of my site.</p>;

  if (state.sent) {
    return (
      <div ref={root} className="contact-form">
        <div className="contact-sent" data-result tabIndex={-1} role="status">
          <h3>And <em>cut.</em></h3>
          <p>Thank you, {state.sent.name}. Your message has arrived, and I&rsquo;ll text you on WhatsApp{state.sent.phone && ` at +${state.sent.phone}`}.</p>
        </div>
      </div>
    );
  }

  const help = (name: keyof typeof limits) => ({
    id: `contact-${name}`,
    name,
    required: true,
    maxLength: limits[name],
    defaultValue: state.values?.[name],
    "aria-invalid": state.fields?.[name] ? true : undefined,
    "aria-describedby": state.fields?.[name] ? `contact-${name}-error` : undefined,
  });
  const error = (name: keyof typeof limits) => state.fields?.[name] && <span id={`contact-${name}-error`} className="contact-error">{state.fields[name]}</span>;

  return (
    <div ref={root} className="contact-form">
      <form action={action}>
        {inputs.map(({ label, ...input }) => (
          <div key={input.name}>
            <label htmlFor={`contact-${input.name}`}>{label}</label>
            <input {...input} {...help(input.name)} />
            {error(input.name)}
          </div>
        ))}
        <fieldset className="contact-wide contact-topics">
          <legend>What is it about?</legend>
          {topics.map((t) => (
            <label key={t} data-cursor><input type="radio" name="topic" value={t} defaultChecked={t === (state.topic ?? topic)} /><span>{t}</span></label>
          ))}
        </fieldset>
        <div className="contact-wide">
          <label htmlFor="contact-message">{ask}</label>
          <textarea {...help("message")} minLength={10} rows={3} />
          {error("message")}
        </div>
        {/* A trap for automated senders. Hidden from people and screen readers. */}
        <div className="contact-trap" aria-hidden="true">
          <label>Leave this empty<input name="company_website" tabIndex={-1} autoComplete="off" /></label>
        </div>
        <div className="contact-wide contact-send">
          <button className="button" disabled={pending} data-cursor>{pending ? "Sending…" : "Send message"} <span aria-hidden="true">→</span></button>
          <p>I reply on WhatsApp. Your number is used for nothing else.</p>
        </div>
        {state.error && <p className="contact-wide contact-error" data-result tabIndex={-1} role="alert">{state.error}</p>}
      </form>
    </div>
  );
}

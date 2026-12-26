"use client";
import { useFormFields } from "@payloadcms/ui";

/** A button on each message that opens a WhatsApp chat with the sender. */
export function WhatsAppButton() {
  const phone = useFormFields(([fields]) => fields.phone?.value as string | undefined);
  const name = useFormFields(([fields]) => fields.name?.value as string | undefined);
  if (!phone) return null;
  const text = `Hi ${name ?? ""}, thank you for writing to me on my website.`;
  return (
    <p style={{ margin: "0 0 24px" }}>
      <a className="btn btn--style-primary btn--size-medium" style={{ display: "inline-block", margin: 0, textDecoration: "none" }} href={`https://wa.me/${phone}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">Reply on WhatsApp</a>
    </p>
  );
}

/** The number in the list of messages, as a link to the chat */
export function WhatsAppCell({ cellData }: { cellData?: string }) {
  return cellData ? <a href={`https://wa.me/${cellData}`} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>+{cellData}</a> : null;
}

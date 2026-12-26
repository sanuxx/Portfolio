"use client";

/** What the last link put at the beginning of the message */
let before = "";

/** Goes to the form and begins the message, with a question ("about") or a few words ("start"). Keeps what was already written. */
export function AskLink({ about, start = `About “${about?.replace(/[“”]/g, "")}”\n\n`, className = "ask", style, children }: { about?: string; start?: string; className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
  const fill = () => {
    const field = document.querySelector<HTMLTextAreaElement>("#contact-message");
    if (!field) return;
    field.value = start + (field.value.startsWith(before) ? field.value.slice(before.length) : field.value);
    before = start;
    field.dispatchEvent(new Event("input", { bubbles: true }));
    document.querySelector<HTMLInputElement>('.contact-topics input[value="Research together"]')?.click();
    // Focus waits for the jump to the form, which would otherwise stop halfway.
    setTimeout(() => {
      field.focus({ preventScroll: true });
      field.setSelectionRange(field.value.length, field.value.length);
    }, 50);
  };
  return <a href="#contact" className={className} style={style} onClick={fill} data-cursor>{children}</a>;
}

import Link from "next/link";

/** The way on to the next page. */
export function NextPage({ href, title, text }: { href: string; title: [string, string]; text: string }) {
  return (
    <Link href={href} className="onward" data-cursor>
      <span className="onward-text">{text}</span>
      <span className="onward-title">{title[0]} <em>{title[1]}</em> <i aria-hidden="true">→</i></span>
    </Link>
  );
}

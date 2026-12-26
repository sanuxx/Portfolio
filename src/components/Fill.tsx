import { preview } from "@/lib/preview";

/** Shows a real value, or a clearly marked placeholder in preview only. */
export function Fill({ value, label }: { value: string | null; label: string }) {
  if (value) return <>{value}</>;
  return preview ? <span className="fill">{label}</span> : null;
}

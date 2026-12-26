/** Turns what people type into a full number for WhatsApp, digits only. Null when it cannot be one.
 *  Numbers without a country code are read as Sri Lankan: 077 123 4567 becomes 94771234567. */
export function fullNumber(typed: string) {
  if (!/^[\d\s()+.-]+$/.test(typed)) return null;
  let digits = typed.replace(/\D/g, "");
  if (typed.trim().startsWith("+")) return /^[1-9]\d{7,14}$/.test(digits) ? digits : null;
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (/^0\d{9}$/.test(digits)) digits = `94${digits.slice(1)}`;
  else if (/^7\d{8}$/.test(digits)) digits = `94${digits}`;
  return /^[1-9]\d{9,14}$/.test(digits) ? digits : null;
}

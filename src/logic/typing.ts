export const BACKSPACE = "Backspace";

export function editAnswer(value: string, key: string): string {
  if (key === BACKSPACE) return [...value].slice(0, -1).join("");
  if (key === " ") return value === "" || value.endsWith(" ") ? value : value + " ";
  if ([...key].length !== 1 || !/^[\p{L}-]$/u.test(key)) return value;
  return value + key.toLowerCase();
}

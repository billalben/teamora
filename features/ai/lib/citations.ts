/**
 * Turns the "[3]" an AI writes into links to its sources, by position. The AI
 * never writes the addresses, and numbers without a source are removed.
 */
export function linkCitations(text: string, hrefs: string[]) {
  return text.replace(/ ?\[(\d+(?:\s*,\s*\d+)*)\](?!\()/g, (_match, numbers: string) =>
    numbers
      .split(",")
      .map(Number)
      .filter((number) => hrefs[number - 1])
      .map((number) => ` [${number}](${hrefs[number - 1]})`)
      .join("")
  );
}

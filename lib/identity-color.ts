/** All dark enough for white text. */
const COLORS = [
  "bg-blue-600",
  "bg-emerald-700",
  "bg-violet-600",
  "bg-amber-700",
  "bg-pink-700",
  "bg-cyan-700",
  "bg-red-700",
  "bg-lime-700",
];

/** A stable background colour for a user or workspace without a picture. */
export function getIdentityColor(id: string) {
  let hash = 0;

  for (const char of id) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;

  return COLORS[hash % COLORS.length];
}

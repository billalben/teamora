const COLORS = [
  "bg-blue-600",
  "bg-emerald-600",
  "bg-purple-600",
  "bg-amber-700",
  "bg-pink-600",
  "bg-cyan-700",
  "bg-indigo-600",
  "bg-rose-600",
];

/** A stable background colour for a user or workspace without a picture. */
export function getIdentityColor(id: string) {
  let sum = 0;

  for (const char of id) sum += char.charCodeAt(0);

  return COLORS[sum % COLORS.length];
}

const AVATAR_COLORS = [
  "bg-primary",
  "bg-purple-600",
  "bg-green-600",
  "bg-amber-600",
  "bg-pink-600",
  "bg-cyan-600",
  "bg-indigo-600",
];

export function getInitials(name: string): string {
  const cleaned = name.replace(/^Dr\.?\s+/i, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return (parts[0]?.slice(0, 2) ?? "??").toUpperCase();
}

export function avatarColorClass(seed: string | number): string {
  const n =
    typeof seed === "number"
      ? seed
      : [...String(seed)].reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return AVATAR_COLORS[n % AVATAR_COLORS.length];
}

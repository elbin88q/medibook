import { getInitials, avatarColorClass } from "../lib/initials";

type Size = "sm" | "md" | "lg";

const SIZE: Record<Size, string> = {
  sm: "w-10 h-10 text-xs rounded-full",
  md: "w-16 h-16 text-sm rounded-xl",
  lg: "w-20 h-20 text-base rounded-xl",
};

export default function PersonAvatar({
  name,
  seed,
  size = "md",
  className = "",
}: {
  name: string;
  seed?: string | number;
  size?: Size;
  className?: string;
}) {
  const colorSeed = seed ?? name;

  return (
    <div
      className={`flex items-center justify-center text-white font-semibold shrink-0 ${SIZE[size]} ${avatarColorClass(colorSeed)} ${className}`}
      aria-hidden
    >
      {getInitials(name)}
    </div>
  );
}

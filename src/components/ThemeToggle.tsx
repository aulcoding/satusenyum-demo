import { Moon, Sun } from "lucide-react";
import { toggleTheme, useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

function label(dark: boolean) {
  if (dark) return "Ganti ke mode terang";

  return "Ganti ke mode gelap";
}

/** The light and dark switch: one icon button that names the mode it will switch to. */
export function ThemeToggle({ className }: { className?: string }) {
  const theme = useTheme();
  const dark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label(dark)}
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors duration-(--duration-hover) ease-snappy focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
        className,
      )}
    >
      {dark && <Sun size={20} strokeWidth={1.75} aria-hidden />}
      {!dark && <Moon size={20} strokeWidth={1.75} aria-hidden />}
    </button>
  );
}

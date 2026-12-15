import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { copy } from "@/lib/copy";

/**
 * Copies `text` and says "Tersalin" for two seconds; the label says what it copies.
 * Where the clipboard is refused (some in-app browsers), it stays as it was: the text
 * is on the page beside it, and claiming a copy that never happened is worse.
 */
export function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function copyText() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  // DESIGN.md §5 Motion: "Tersalin" fades in, micro. Keyed, so each face fades on swap.
  function face() {
    if (copied) {
      return (
        <span
          key="copied"
          className="flex items-center gap-2 animate-in fade-in duration-(--duration-micro)"
        >
          <Check strokeWidth={2} aria-hidden /> {copy.transfer.copied}
        </span>
      );
    }

    return (
      <span
        key="idle"
        className="flex items-center gap-2 animate-in fade-in duration-(--duration-micro)"
      >
        <Copy strokeWidth={1.75} aria-hidden /> {label}
      </span>
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      className="shrink-0"
      onClick={copyText}
      aria-live="polite"
    >
      {face()}
    </Button>
  );
}

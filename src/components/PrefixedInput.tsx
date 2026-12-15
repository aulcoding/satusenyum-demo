import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type PrefixedInputProps = ComponentProps<"input"> & {
  /** The fixed text before the value: "Rp", "/kampanye/". */
  prefix: string;
};

/**
 * An input with fixed text in front. The border sits on the wrapper, so the focus
 * ring and the error border go there too; a tap on the prefix focuses the input.
 */
export function PrefixedInput({ prefix, id, className, ...props }: PrefixedInputProps) {
  return (
    <label
      htmlFor={id}
      className="flex h-12 items-center rounded-full border border-input bg-card pr-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-ring has-[[aria-invalid=true]]:border-destructive"
    >
      <span className="pl-5 text-body text-muted-foreground">{prefix}</span>
      <input
        id={id}
        className={cn(
          "h-full min-w-0 flex-1 bg-transparent px-2 text-body text-foreground outline-none",
          className,
        )}
        {...props}
      />
    </label>
  );
}

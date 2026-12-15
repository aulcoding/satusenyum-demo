import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// The type scale of styles/globals.css. Unknown to tailwind-merge, `text-small`
// reads as a colour, and the colour after it (`text-accent-foreground`) silently
// removes it. A size added to globals.css belongs here too.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        { text: ["display", "headline", "title", "subtitle", "body", "small", "eyebrow"] },
      ],
    },
  },
});

/**
 * The class joiner every shadcn component imports. Two jobs, and the second one
 * is why `clsx` alone is not enough:
 *
 *   clsx     — flattens conditionals and arrays into a class string.
 *   twMerge  — resolves CONFLICTS inside that string, last-one-wins by Tailwind's
 *              own grouping. `cn("px-4", "px-6")` is `px-6`, not both.
 *
 * That second job is what makes `<Button className="h-11">` work at all. Without
 * it the component's own `h-9` and the caller's `h-11` both land in the class
 * attribute and the winner is decided by stylesheet order — which for two
 * utilities of equal specificity is whichever Tailwind emitted first, i.e. not
 * the caller. Overrides would work or not work depending on the class name.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

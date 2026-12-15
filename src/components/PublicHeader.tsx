import { Link, useRouterState } from "@tanstack/react-router";
import { HandHeart } from "lucide-react";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { copy } from "@/lib/copy";
import { cn } from "@/lib/utils";

const MORPH_AFTER_PX = 500;

/**
 * The public header, floating over the page. "Donasi" leads to the open campaigns, from
 * whichever page.
 *
 * On the home it sits clear over the hero. Past 500px of scroll it morphs into a taller dark
 * glass pill (IBM motion doc, header morph: outer padding 24 to 16px, nav 48 to 72px, inner
 * padding 0 to 32px): 400ms on the snappy ease, off under reduced motion. Its edges are the
 * 12-column grid's edges in both states. Every other page has no photo under it, so there it
 * is a solid pill, as before.
 */
export function PublicHeader() {
  const onHome = useRouterState({ select: (state) => state.location.pathname === "/" });
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (!onHome) return;
    let frame = 0;

    function check() {
      frame = 0;
      setScrolled(window.scrollY >= MORPH_AFTER_PX);
    }

    function onScroll() {
      if (!frame) frame = requestAnimationFrame(check);
    }

    check();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [onHome]);

  function look() {
    if (!onHome) {
      return "top-3 h-14 border border-border bg-card/90 pr-2 pl-3 shadow-overlay backdrop-blur";
    }
    if (scrolled) {
      return "top-3 h-14 border border-white/15 bg-black/40 px-4 shadow-[0_20px_48px_-12px_rgba(0,0,0,0.5)] backdrop-blur-[20px] backdrop-saturate-[1.8] md:top-4 md:h-18 md:px-8";
    }

    return "top-2.5 h-14 border border-transparent bg-transparent px-0 md:top-6 md:h-12";
  }

  function toggleTone() {
    if (onHome) return "text-white hover:bg-white/15";

    return "text-foreground hover:bg-accent";
  }

  return (
    <header
      className={cn(
        "fixed inset-x-(--grid-margin) z-40 mx-auto flex max-w-(--page-max) items-center justify-between rounded-full transition-[top,height,padding,background-color,border-color,box-shadow,backdrop-filter] duration-400 ease-snappy motion-reduce:transition-none",
        look(),
      )}
    >
      <Link to="/" className="flex h-11 items-center">
        <Logo />
      </Link>
      <div className="flex items-center gap-1">
        <ThemeToggle className={toggleTone()} />
        <Button asChild variant="cta" size="lg" className="h-11 px-4">
          <Link to="/" hash="kampanye">
            <HandHeart strokeWidth={1.75} aria-hidden /> {copy.home.donasi}
          </Link>
        </Button>
      </div>
    </header>
  );
}

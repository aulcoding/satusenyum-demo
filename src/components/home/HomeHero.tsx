import { Link } from "@tanstack/react-router";
import { ArrowRight, MessageCircle, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CampaignCover } from "@/components/campaigns/CampaignCover";
import { Button } from "@/components/ui/button";
import { WordRise } from "@/components/WordRise";
import { copy } from "@/lib/copy";
import { institution } from "@/lib/institution";
import { reducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { Campaign } from "@/services/generated/api.schemas";
import { arrowNudge } from "./rows";

const CHANGE_EVERY_MS = 6000;

function clamp01(value: number) {
  return Math.min(Math.max(value, 0), 1);
}

/** The card's top inset once fully narrowed: 12px on phones, 24px from the tablet up. */
function topInset() {
  if (window.innerWidth < 768) return 12;

  return 24;
}

/** How far the hero has scrolled through its travel, 0 to 1. */
function scrollProgress(sectionTop: number, travel: number) {
  if (travel <= 0) return 0;

  return clamp01(-sectionTop / travel);
}

/**
 * The first screen: the newest campaigns' covers, one at a time, behind the client's
 * tagline. The photos change every 6 s and cross-fade; the button pauses them (an
 * auto-changing image needs one). With no campaign it is the deep green alone.
 *
 * Motion (IBM motion doc): the section is 145svh with a sticky 100svh stage. As it scrolls the
 * photos narrow to a rounded card (inset 0 to 24px, 12px on phones; radius 0 to 28px; scale 1.06
 * to 1) on easeOutCubic, ending on the grid's edges; then the copy lifts 60px and fades
 * (progress .45 to 1). It follows the scroll position, so it reverses with it. The copy rises and
 * fades in once on load. Reduced motion: the first photo, still, no button, no scroll effect.
 */
export function HomeHero({ photos }: { photos: Campaign[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const still = reducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const [entered, setEntered] = useState(still);
  // The list can shrink under a visitor (a campaign closed): never point past its end.
  const shown = index % Math.max(photos.length, 1);

  useEffect(() => {
    if (entered) return;
    const frame = requestAnimationFrame(() => setEntered(true));

    return () => cancelAnimationFrame(frame);
  }, [entered]);

  useEffect(() => {
    const section = sectionRef.current;
    const media = mediaRef.current;
    const copyBlock = copyRef.current;
    if (still || !section || !media || !copyBlock) return;
    const grid = section.querySelector(".page-container");
    let frame = 0;

    function gridEdge() {
      if (!grid) return 0;

      return grid.getBoundingClientRect().left + parseFloat(getComputedStyle(grid).paddingLeft);
    }

    function insetWithScroll() {
      frame = 0;
      const travel = (section as HTMLElement).offsetHeight - window.innerHeight;
      const progress = scrollProgress((section as HTMLElement).getBoundingClientRect().top, travel);
      const eased = 1 - Math.pow(1 - progress, 3);
      const top = topInset() * eased;
      (media as HTMLElement).style.clipPath =
        `inset(${top}px ${gridEdge() * eased}px round ${28 * eased}px)`;
      (media as HTMLElement).style.transform = `scale(${1.06 - 0.06 * eased})`;
      const fade = clamp01((progress - 0.45) / 0.55);
      (copyBlock as HTMLElement).style.opacity = String(1 - fade);
      (copyBlock as HTMLElement).style.translate = `0 ${-60 * fade}px`;
    }

    function onScroll() {
      if (!frame) frame = requestAnimationFrame(insetWithScroll);
    }

    insetWithScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [still]);

  useEffect(() => {
    if (paused || still || photos.length < 2) return;
    const timer = window.setInterval(
      () => setIndex((current) => (current + 1) % photos.length),
      CHANGE_EVERY_MS,
    );

    return () => window.clearInterval(timer);
  }, [paused, still, photos.length]);

  function pauseLabel() {
    if (paused) return copy.home.play;

    return copy.home.pause;
  }

  function pauseButton() {
    if (photos.length < 2 || still) return null;

    return (
      <button
        type="button"
        onClick={() => setPaused((current) => !current)}
        aria-label={pauseLabel()}
        className="absolute top-24 right-4 z-10 flex size-11 items-center justify-center rounded-full bg-inverse-foreground/85 text-inverse shadow-overlay md:static md:col-span-2 md:col-start-7 md:self-end md:justify-self-end lg:col-span-1 lg:col-start-12"
      >
        {paused && <Play size={18} aria-hidden />}
        {!paused && <Pause size={18} aria-hidden />}
      </button>
    );
  }

  function contactButton() {
    if (!institution.contactUrl) return null;

    return (
      <Button variant="ghost-inverse" asChild>
        <a href={institution.contactUrl} target="_blank" rel="noopener noreferrer">
          <MessageCircle strokeWidth={1.75} aria-hidden /> {copy.home.contact}
        </a>
      </Button>
    );
  }

  function heroStyle() {
    if (still) return { minHeight: "100svh" };

    return { height: "145svh" };
  }

  return (
    <section ref={sectionRef} className="relative" style={heroStyle()}>
      <div className="sticky top-0 isolate flex h-svh flex-col justify-end overflow-hidden pt-28 pb-10 text-inverse-foreground lg:pb-20">
        <div ref={mediaRef} className="inverse-ground absolute inset-0 -z-10">
          {photos.map((campaign, position) => (
            <div
              key={campaign.id}
              aria-hidden
              className={cn(
                "absolute inset-0 transition-opacity duration-(--duration-hero) ease-out",
                position === shown && "opacity-100",
                position !== shown && "opacity-0",
              )}
            >
              <CampaignCover
                url={campaign.cover_url}
                title={campaign.title}
                decorative
                className="h-full w-full"
              />
            </div>
          ))}
          <div className="photo-scrim absolute inset-0" />
        </div>
        <div className="page-container page-grid">
          <div ref={copyRef} className="col-span-full md:col-span-6 lg:col-span-7">
            <div
              className={cn(
                "space-y-4 transition-[opacity,translate] duration-(--duration-reveal) ease-out",
                entered && "translate-y-0 opacity-100",
                !entered && "translate-y-(--reveal-distance) opacity-0",
              )}
            >
              <h1 className="font-display text-[40px] leading-[1.04] font-bold tracking-[-0.03em] lg:text-[64px]">
                <WordRise text={copy.home.heroHeading} />
              </h1>
              <p className="text-body text-inverse-muted-foreground">{copy.home.heroText}</p>
              <div className="grid gap-3 pt-2 sm:flex">
                <Button asChild variant="cta">
                  <Link to="/" hash="kampanye">
                    {copy.home.donate}
                    <ArrowRight strokeWidth={1.75} className={arrowNudge} aria-hidden />
                  </Link>
                </Button>
                {contactButton()}
              </div>
            </div>
          </div>
          {pauseButton()}
        </div>
      </div>
    </section>
  );
}

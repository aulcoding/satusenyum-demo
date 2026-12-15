import { Link } from "@tanstack/react-router";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Reveal } from "@/components/Reveal";
import { Button } from "@/components/ui/button";
import { copy } from "@/lib/copy";
import { FUND_ICON, FUND_ORDER } from "./fund-icons";
import { HomeSectionHead } from "./HomeSectionHead";
import { arrowNudge } from "./rows";

/**
 * The four fund types, each folded with its line of copy and a link to its campaigns. A native
 * exclusive accordion: `<details name>` opens one at a time with no script. Zakat starts open.
 */
export function HomeFundTypes() {
  return (
    <section className="py-16 lg:py-24">
      <div className="page-container page-grid gap-y-8">
        <div className="col-span-full lg:col-span-5">
          <HomeSectionHead eyebrow={copy.home.fundsEyebrow} title={copy.home.fundsHeading}>
            <p className="text-body text-muted-foreground">{copy.home.fundsText}</p>
          </HomeSectionHead>
        </div>
        <div className="col-span-full space-y-3 lg:col-span-7">
          {FUND_ORDER.map((type, position) => {
            const Icon = FUND_ICON[type];

            return (
              <Reveal key={type} step={position}>
                <details
                  name="jenis-dana"
                  open={position === 0}
                  className="group inverse-ground overflow-hidden rounded-2xl text-inverse-foreground"
                >
                  <summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 px-5 py-4 [&::-webkit-details-marker]:hidden">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-inverse-foreground/30 bg-inverse-foreground/10">
                      <Icon size={20} strokeWidth={1.75} aria-hidden />
                    </span>
                    <span className="flex-1 font-display text-subtitle font-bold">
                      {copy.fundLabel[type]}
                    </span>
                    <ChevronDown
                      size={20}
                      aria-hidden
                      className="transition-transform duration-(--duration-hover) ease-snappy group-open:rotate-180"
                    />
                  </summary>
                  <div className="space-y-4 px-5 pb-6">
                    <p className="text-body text-inverse-muted-foreground">
                      {copy.home.fundLine[type]}
                    </p>
                    <Button asChild>
                      <Link to="/" search={{ jenis: type }} hash="kampanye">
                        {copy.home.seeType(copy.fundLabel[type].toLowerCase())}
                        <ArrowRight strokeWidth={1.75} className={arrowNudge} aria-hidden />
                      </Link>
                    </Button>
                  </div>
                </details>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

import { Link } from "@tanstack/react-router";
import { ArrowRight, MessageCircle } from "lucide-react";
import { CampaignCover } from "@/components/campaigns/CampaignCover";
import { Reveal } from "@/components/Reveal";
import { Button } from "@/components/ui/button";
import { copy } from "@/lib/copy";
import { institution } from "@/lib/institution";
import { cn } from "@/lib/utils";
import type { Campaign } from "@/services/generated/api.schemas";
import { arrowNudge } from "./rows";

/** The closing call on the deep green, beside the featured campaign's cover when there is one. */
export function HomeClosing({ photo }: { photo?: Campaign }) {
  function photoBlock() {
    if (!photo) return null;

    return (
      <div className="col-span-full overflow-hidden rounded-2xl lg:col-span-6">
        <CampaignCover
          url={photo.cover_url}
          title={photo.title}
          className="aspect-[16/10] w-full"
        />
      </div>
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

  return (
    <section className="inverse-ground py-16 text-inverse-foreground lg:py-24">
      <Reveal className="page-container page-grid items-center gap-y-6">
        {photoBlock()}
        <div
          className={cn(
            "col-span-full space-y-5",
            photo && "lg:col-span-5 lg:col-start-8",
            !photo && "lg:col-span-8 lg:col-start-3",
          )}
        >
          <h2 className="font-display text-headline font-bold">{copy.home.closingHeading}</h2>
          <p className="text-body text-inverse-muted-foreground">{copy.home.closingText}</p>
          <div className="grid gap-3 sm:flex">
            <Button asChild variant="cta">
              <Link to="/" hash="kampanye">
                {copy.home.donate}
                <ArrowRight strokeWidth={1.75} className={arrowNudge} aria-hidden />
              </Link>
            </Button>
            {contactButton()}
          </div>
        </div>
      </Reveal>
    </section>
  );
}

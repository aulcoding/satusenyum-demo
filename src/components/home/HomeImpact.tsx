import { Counter } from "@/components/Counter";
import { Reveal } from "@/components/Reveal";
import { copy } from "@/lib/copy";
import { useGetImpact } from "@/services/generated/campaigns/campaigns";
import { eyebrowClass } from "./eyebrow";

function Stat({
  value,
  label,
  money = false,
  step,
}: {
  value: number;
  label: string;
  money?: boolean;
  step: number;
}) {
  return (
    <Reveal
      step={step}
      className="h-full rounded-xl border border-brand-glow/20 bg-inverse-foreground/5 p-5"
    >
      <p
        className="tabular font-display text-[36px] leading-none font-bold tracking-[-0.03em] data-[money]:text-[30px]"
        data-money={money || undefined}
      >
        {money && "Rp"}
        <Counter value={value} />
      </p>
      <p className="mt-2 text-small text-inverse-muted-foreground">{label}</p>
    </Reveal>
  );
}

/**
 * The numbers on the deep green: open campaigns, confirmed donations and the rupiah raised, all
 * fund types together. Left out, with no message, while loading, when it failed, or before the
 * first confirmed donation.
 */
export function HomeImpact() {
  const impact = useGetImpact();
  const figures = impact.data;
  if (!figures || figures.confirmed_donations === 0) return null;

  return (
    <section
      aria-label={copy.home.impactEyebrow}
      className="inverse-ground py-16 text-inverse-foreground lg:py-24"
    >
      <Reveal className="page-container page-grid gap-y-6">
        <div className="col-span-full space-y-3 text-center lg:col-span-4 lg:text-left">
          <p className={eyebrowClass(true)}>{copy.home.impactEyebrow}</p>
          <p className="text-subtitle text-inverse-foreground">{copy.home.impactText}</p>
        </div>
        <div className="col-span-full grid grid-cols-2 gap-3 lg:col-span-8 lg:grid-cols-3 lg:gap-(--grid-gutter)">
          <Stat value={figures.open_campaigns} label={copy.home.openCampaigns} step={0} />
          <Stat value={figures.confirmed_donations} label={copy.home.confirmedDonations} step={1} />
          <div className="col-span-2 h-full lg:col-span-1">
            <Stat value={figures.raised_amount} label={copy.home.rupiahRaised} money step={2} />
          </div>
        </div>
      </Reveal>
    </section>
  );
}

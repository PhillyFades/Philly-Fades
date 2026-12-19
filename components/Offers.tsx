import { formatDollars, memberships } from "@/content/pricing";
import { Button, Card, Eyebrow, cn } from "@/components/ui";

export function MembershipGrid({
  plans = memberships,
  swipe,
}: {
  plans?: Array<{
    id: string;
    name: string;
    priceMonthlyCents: number;
    cuts: string;
    summary: string;
    perks: string[];
    featured?: boolean;
  }>;
  /** On phones, show the plans as one swipeable row instead of a tall stack. */
  swipe?: boolean;
}) {
  return (
    <>
      <div
        className={cn(
          "grid gap-5 md:grid-cols-3",
          swipe && "max-md:-mx-5 max-md:flex max-md:snap-x max-md:snap-mandatory max-md:gap-4 max-md:overflow-x-auto max-md:px-5 max-md:pb-2",
        )}
      >
        {plans.map((tier) => (
          <Card
            key={tier.id}
            id={tier.id}
            className={cn("flex flex-col", swipe && "max-md:w-[85%] max-md:shrink-0 max-md:snap-center", tier.featured && "border-sun/60")}
          >
            <Eyebrow className={tier.featured ? undefined : "text-muted"}>{tier.featured ? "Most requested" : "Monthly care plan"}</Eyebrow>
            <h3 className="type-h3 mt-4 text-white">{tier.name}</h3>
            <p className="mt-3 font-display text-4xl leading-none text-white">
              {formatDollars(tier.priceMonthlyCents)}
              <span className="ml-1 font-sans text-base font-medium text-muted">/month</span>
            </p>
            <p className="mt-3 text-sm font-medium text-sun">{tier.cuts}</p>
            <p className="mt-4 text-base leading-7 text-soft">{tier.summary}</p>
            <ul className="mt-5 space-y-2 border-t border-white/10 pt-5 text-[0.95rem] leading-6 text-white">
              {tier.perks.map((perk) => (
                <li key={perk} className="flex gap-3">
                  <span aria-hidden className="text-sun">
                    ✓
                  </span>
                  <span>{perk}</span>
                </li>
              ))}
            </ul>
            <div className="mt-auto pt-7">
              <Button href={`/memberships/request?plan=${tier.id}`} variant={tier.featured ? "solid" : "ghost"} className="w-full">
                Request {tier.name}
              </Button>
            </div>
          </Card>
        ))}
      </div>
      {swipe && plans.length > 1 ? <p className="mt-3 text-sm text-muted md:hidden">Swipe to compare all {plans.length} plans.</p> : null}
    </>
  );
}

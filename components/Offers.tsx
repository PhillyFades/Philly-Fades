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
  // Phone-only jump links to each card: below a swipe row (one card shows at a time), above a tall stack.
  const jump =
    plans.length > 1 ? (
      <nav aria-label="Compare care plans" className={cn("flex flex-wrap items-center gap-2 text-sm md:hidden", swipe ? "mt-3" : "mb-5")}>
        <span className="text-muted">{swipe ? "Swipe or tap to compare:" : "Jump to a plan:"}</span>
        {plans.map((tier) => (
          <a key={tier.id} href={`#${tier.id}`} className="inline-flex min-h-9 items-center rounded-full border border-white/20 px-3 font-medium text-white hover:border-sun">
            {tier.name} · {formatDollars(tier.priceMonthlyCents)}
          </a>
        ))}
      </nav>
    ) : null;
  return (
    <>
      {swipe ? null : jump}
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
      {swipe ? jump : null}
    </>
  );
}

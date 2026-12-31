import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { site } from "@/content/site";
import { complianceStatement, complianceTitle, eligibilityStatement } from "@/content/compliance";

export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("eyebrow", className)}>{children}</p>;
}

const buttonClass = {
  solid: "min-h-12 rounded-full border border-transparent bg-sun px-6 text-ink hover:bg-[#ffd633]",
  ghost: "glass min-h-12 rounded-full border border-white/20 px-6 text-white hover:border-gold/70",
  link: "min-h-11 text-sun underline-offset-4 hover:underline",
};

// Screen readers hear that a target="_blank" link leaves the page; sighted users see the browser open a tab.
export function NewTabNote() {
  return <span className="sr-only"> (opens in a new tab)</span>;
}

// One button for every call to action. tel:, mailto: and outside links render as plain anchors.
export function Button({
  href,
  children,
  variant = "solid",
  className,
  external,
}: {
  href: string;
  children: ReactNode;
  variant?: keyof typeof buttonClass;
  className?: string;
  external?: boolean;
}) {
  const classNames = cn(
    "inline-flex items-center justify-center gap-2 text-center text-[0.95rem] font-semibold leading-none tracking-tight transition-colors duration-200",
    buttonClass[variant],
    className,
  );
  const content = (
    <>
      {children}
      {variant === "link" ? <span aria-hidden>→</span> : null}
    </>
  );
  if (external) {
    return (
      <a href={href} className={classNames} target="_blank" rel="noreferrer">
        {content}
        <NewTabNote />
      </a>
    );
  }
  if (/^(tel:|mailto:)/.test(href)) {
    return (
      <a href={href} className={classNames}>
        {content}
      </a>
    );
  }
  return (
    <Link href={href} className={classNames}>
      {content}
    </Link>
  );
}

export function Actions({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-wrap items-center gap-3", className)}>{children}</div>;
}

export function Card({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <article id={id} className={cn("lift rounded-2xl border border-white/10 bg-card p-6 md:p-8", className)}>
      {children}
    </article>
  );
}

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-6xl px-5", className)}>{children}</div>;
}

// The one section rhythm: 64px on phones, 112px on desktop. `ruled` adds a hairline on top.
export function Section({
  children,
  className,
  id,
  ruled,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  ruled?: boolean;
}) {
  return (
    <section id={id} className={cn("scroll-mt-24 py-16 md:py-28", ruled && "border-t border-white/10", className)}>
      <Container>{children}</Container>
    </section>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  children,
  action,
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap content-start items-end justify-between gap-6 self-start", className)}>
      <div className="max-w-2xl">
        {eyebrow ? <Eyebrow className="mb-4">{eyebrow}</Eyebrow> : null}
        <h2 className="type-h2 text-white">{title}</h2>
        {children ? <div className="inline-links mt-5 text-lg leading-[1.6] text-soft">{children}</div> : null}
      </div>
      {action}
    </div>
  );
}

export function PageHero({
  eyebrow,
  title,
  children,
  actions,
  media,
  display,
}: {
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  media?: ReactNode;
  /** The larger home-page size. */
  display?: boolean;
}) {
  return (
    <section className="pb-12 pt-32 md:pb-20 md:pt-44">
      <Container className={cn("grid gap-10", Boolean(media) && "lg:grid-cols-2 lg:items-center")}>
        <div>
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className={cn("mt-5 max-w-4xl text-white", display ? "type-display" : "type-h1")}>{title}</h1>
          {children ? <div className="inline-links type-lead mt-6 max-w-2xl space-y-4">{children}</div> : null}
          {actions ? <Actions className="mt-9">{actions}</Actions> : null}
        </div>
        {media}
      </Container>
    </section>
  );
}

export function Photo({ src, alt, className, sizes }: { src: string; alt: string; className?: string; sizes: string }) {
  return (
    <div className={cn("relative overflow-hidden rounded-2xl border border-white/10", className)}>
      <Image src={src} alt={alt} fill className="object-cover" sizes={sizes} />
    </div>
  );
}

// One list style for every short list of things: ruled rows, a title and a sentence.
export function RuledList({
  items,
  numbered,
}: {
  items: ReadonlyArray<{ title: ReactNode; body?: ReactNode; href?: string }>;
  numbered?: boolean;
}) {
  return (
    <ol className="divide-y divide-white/10 border-y border-white/10">
      {items.map((item, index) => {
        const inner = (
          <>
            {numbered ? <span className="pt-1 font-mono text-xs text-gold">{String(index + 1).padStart(2, "0")}</span> : null}
            <span className="min-w-0">
              <span className={cn("type-h3 block text-white", item.href && "group-hover:text-sun")}>
                {item.title}
                {item.href ? <span aria-hidden className="text-gold sm:hidden">{"\u00a0"}→</span> : null}
              </span>
              {item.body ? <span className="mt-2 block text-base leading-7 text-soft">{item.body}</span> : null}
            </span>
            {item.href ? (
              <span aria-hidden className="self-center text-gold max-sm:hidden">
                →
              </span>
            ) : null}
          </>
        );
        const grid = cn(
          "grid gap-4 py-6",
          // Phones drop the arrow column so every row's text gets the same full width.
          numbered && item.href && "grid-cols-[2.5rem_1fr] sm:grid-cols-[2.5rem_1fr_auto]",
          numbered && !item.href && "grid-cols-[2.5rem_1fr]",
          !numbered && item.href && "sm:grid-cols-[1fr_auto]",
        );
        return (
          <li key={index}>
            {item.href ? (
              <Link href={item.href} className={cn("group", grid)}>
                {inner}
              </Link>
            ) : (
              <div className={grid}>{inner}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

// Numbered "how it works" steps, side by side from md up.
export function Steps({ items }: { items: ReadonlyArray<{ title: string; body: ReactNode }> }) {
  return (
    <ol className={cn("grid gap-4", items.length === 4 ? "md:grid-cols-2 lg:grid-cols-4" : "md:grid-cols-3")}>
      {items.map((item, index) => (
        <li key={item.title} className="panel grid grid-cols-[auto_1fr] gap-x-4 rounded-2xl border border-white/10 p-5 md:block md:p-6">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-gold/60 font-mono text-sm text-gold">
            {index + 1}
          </span>
          <h3 className="type-h3 self-center text-white md:mt-5">{item.title}</h3>
          <p className="col-span-2 mt-3 md:mt-2 text-base leading-7 text-soft">{item.body}</p>
        </li>
      ))}
    </ol>
  );
}

export function Faq({ items }: { items: ReadonlyArray<{ q: string; a: ReactNode }> }) {
  return (
    <div className="divide-y divide-white/10 border-y border-white/10">
      {items.map((item) => (
        <details key={item.q} className="group py-2">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-3 text-lg font-medium text-white [&::-webkit-details-marker]:hidden">
            {item.q}
            <span aria-hidden className="text-2xl leading-none text-gold transition-transform group-open:rotate-45">
              +
            </span>
          </summary>
          <div className="max-w-3xl pb-5 text-base leading-7 text-soft [&_a]:text-sun [&_a:hover]:underline">{item.a}</div>
        </details>
      ))}
    </div>
  );
}

// The same closing block at the bottom of every public page.
// lede and bookLabel let a page point the closing block at its own form (care plans → the plan intake).
export function CtaBand({
  partnership = false,
  partnerHref = "/request",
  bookHref = "/book",
  bookLabel = "Book a visit",
  lede,
}: {
  partnership?: boolean;
  partnerHref?: string;
  bookHref?: string;
  bookLabel?: string;
  lede?: string;
}) {
  return (
    <section className="pb-16 md:pb-24">
      <Container>
        <div className="panel grid gap-8 rounded-2xl border border-white/10 p-7 md:grid-cols-[1fr_auto] md:items-center md:p-12">
          <div className="max-w-xl">
            <h2 className="type-h2 text-white">
              {partnership ? "Bring Mike in for the people you serve." : "Ready when the person you care for is."}
            </h2>
            <p className="mt-4 text-lg leading-[1.6] text-soft">
              {partnership
                ? "Tell us the organization, the room and the headcount. Mike replies to plan the day and agree the price in writing."
                : (lede ?? `Start the short intake, or call and Mike will walk you through it. Home visits start at ${site.houseCallFrom}.`)}
            </p>
          </div>
          <Actions>
            {partnership ? (
              <>
                <Button href={partnerHref}>Partnership inquiry</Button>
                <Button href={`mailto:${site.email}`} variant="ghost">
                  Email Mike
                </Button>
              </>
            ) : (
              <>
                <Button href={bookHref}>{bookLabel}</Button>
                <Button href={site.phoneHref} variant="ghost">
                  Call {site.phone}
                </Button>
              </>
            )}
          </Actions>
        </div>
      </Container>
    </section>
  );
}

export function ComplianceNotice({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <aside
      aria-labelledby="compliance-title"
      className={cn("rounded-2xl border border-white/10 p-6 md:p-8", className)}
    >
      <h2 id="compliance-title" className="type-h3 text-white">
        {complianceTitle}
      </h2>
      <p className="mt-3 text-base leading-7 text-soft">{complianceStatement()}</p>
      {compact ? null : <p className="mt-3 text-base leading-7 text-muted">{eligibilityStatement}</p>}
    </aside>
  );
}

// Long-form text pages (terms, privacy, confirmations).
export function Prose({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "max-w-3xl space-y-6 text-lg leading-[1.7] text-soft [&_a]:text-sun [&_a:hover]:underline [&_strong]:text-white",
        className,
      )}
    >
      {children}
    </div>
  );
}

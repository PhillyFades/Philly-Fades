import Link from "next/link";
import { Suspense } from "react";
import { AdminForm } from "@/components/admin/Form";
import { EditDrawer } from "@/components/admin/drawer";
import { AdminField, PageHeading, RecordCard, RecordGrid } from "@/components/admin/fields";
import { Warning } from "@/components/admin/ui";
import { saveCopy } from "@/lib/admin/actions";
import { loadCopy, type CopyRow } from "@/lib/admin/data";

// Which public page each copy key shows on, and a plain name for each part, so Mike never sees a raw key.
const pages: Record<string, { name: string; href: string }> = {
  home: { name: "Home page", href: "/" },
  about: { name: "About", href: "/about" },
  programs: { name: "Partnerships", href: "/programs" },
  events: { name: "Community events", href: "/events" },
};
const parts: Record<string, string> = {
  "hero.lead": "Headline, start",
  "hero.accent": "Headline, last word",
  "hero.subheadline": "Under the headline",
  "memberships.intro": "Care plans intro",
  "events.intro": "Partnerships intro",
  intro: "Intro",
};

function place(row: CopyRow) {
  const [page, ...rest] = row.key.split(".");
  const part = rest.join(".");
  return { page, title: parts[part] ?? (row.label && row.label !== row.key ? row.label : part || row.key) };
}

export default function CopyPage() {
  return (
    <Suspense fallback={<p className="text-muted">Loading copy…</p>}>
      <CopyList />
    </Suspense>
  );
}

async function CopyList() {
  const { rows, warning } = await loadCopy();
  const byKey = new Map(rows.map((row) => [row.key, row.value]));
  const groups = [...new Set(rows.map((row) => place(row).page))];
  return (
    <>
      <PageHeading title="Site copy" lede="Headlines and section intros, grouped by the page they show on. A headline is saved in two parts: the start and its last word." />
      <Warning message={warning} />
      {groups.map((page) => (
        <section key={page} className="mb-6">
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <h2 className="font-display text-xl leading-none">{pages[page]?.name ?? page}</h2>
            {pages[page] ? (
              <Link href={pages[page].href} target="_blank" className="inline-flex min-h-9 items-center text-xs text-sun hover:underline">
                View page
              </Link>
            ) : null}
          </div>
          <RecordGrid>
            {rows
              .filter((row) => place(row).page === page)
              .map((row) => (
                <CopyCard key={row.key} row={row} accent={row.key.endsWith(".hero.lead") ? byKey.get(row.key.replace(".lead", ".accent")) : undefined} />
              ))}
          </RecordGrid>
        </section>
      ))}
    </>
  );
}

function CopyCard({ row, accent }: { row: CopyRow; accent?: string }) {
  const { title } = place(row);
  return (
    <RecordCard>
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-semibold text-white">{title}</h3>
        <EditDrawer title={title}>
          <AdminForm action={saveCopy}>
            <input type="hidden" name="key" value={row.key} />
            <input type="hidden" name="label" value={row.label} />
            <AdminField label={title} name="value" defaultValue={row.value} rows={4} />
          </AdminForm>
        </EditDrawer>
      </div>
      <p className="mt-2 line-clamp-3 text-sm leading-5 text-soft">{row.value}</p>
      {accent ? (
        <p className="mt-3 border-t border-line pt-3 text-xs leading-5 text-muted">
          Reads as: <span className="text-white">{`${row.value} ${accent}.`}</span>
        </p>
      ) : null}
    </RecordCard>
  );
}

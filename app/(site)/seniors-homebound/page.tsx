import { ProgramView } from "@/components/ProgramView";
import { programs } from "@/content/programs";
import { pageMeta } from "@/lib/seo";

const program = programs.seniors;

export const metadata = pageMeta(
  "Homebound senior grooming in Pennsylvania",
  "Licensed barber visits for homebound seniors in Philadelphia, Montgomery, and Chester Counties. Caregiver scheduling, a closed sanitized kit, and an eligibility intake for every visit.",
  program.path,
);

export default function SeniorsPage() {
  return <ProgramView {...program} bookHref={`/book?demographic=${program.bookDemographic}`} />;
}

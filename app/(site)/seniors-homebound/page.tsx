import { ProgramView } from "@/components/ProgramView";
import { programs } from "@/content/programs";
import { pageMeta } from "@/lib/seo";

const program = programs.seniors;

export const metadata = pageMeta(
  "Homebound senior grooming in Pennsylvania",
  "Homebound senior grooming in Pennsylvania. Caregiver scheduling and in-home cuts from a Philadelphia mobile barber.",
  program.path,
);

export default function SeniorsPage() {
  return <ProgramView {...program} bookHref={`/book?demographic=${program.bookDemographic}`} />;
}

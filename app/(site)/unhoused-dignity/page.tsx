import { ProgramView } from "@/components/ProgramView";
import { programs } from "@/content/programs";
import { pageMeta } from "@/lib/seo";

const program = programs.unhoused;

export const metadata = pageMeta(
  "Shelter dignity days and Adopt-a-Box",
  "Sponsored barber days at Philadelphia shelters, food pantries, and behavioral health centers, arranged under a sponsorship agreement. Adopt-a-Box and Sponsor a Cut.",
  program.path,
);

export default function UnhousedPage() {
  return <ProgramView {...program} bookHref={`/book?demographic=${program.bookDemographic}`} />;
}

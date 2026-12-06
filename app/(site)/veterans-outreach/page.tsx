import { ProgramView } from "@/components/ProgramView";
import { programs } from "@/content/programs";
import { pageMeta } from "@/lib/seo";

const program = programs.veterans;

export const metadata = pageMeta(
  "Veteran and National Guard partnership days",
  "Trauma-informed grooming days for veteran groups, National Guard units, and VA or SSVF programs, arranged under an organizational or sponsorship agreement.",
  program.path,
);

export default function VeteransPage() {
  return <ProgramView {...program} bookHref={`/book?demographic=${program.bookDemographic}`} />;
}

import { ProgramView } from "@/components/ProgramView";
import { programs } from "@/content/programs";
import { pageMeta } from "@/lib/seo";

const program = programs.youth;

export const metadata = pageMeta(
  "School and youth partnership days",
  "Back-to-school and rec center barber days with Mike Webb Jr., arranged with schools and youth programs under an organizational agreement.",
  program.path,
);

export default function YouthPage() {
  return <ProgramView {...program} bookHref={`/book?demographic=${program.bookDemographic}`} />;
}

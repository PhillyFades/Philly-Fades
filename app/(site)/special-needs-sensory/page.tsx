import { ProgramView } from "@/components/ProgramView";
import { programs } from "@/content/programs";
import { pageMeta } from "@/lib/seo";

const program = programs.sensory;

export const metadata = pageMeta(
  "Sensory-safe haircuts in Philadelphia",
  "Sensory-safe barber visits at home for neurodivergent clients who cannot manage a barbershop. Quiet clippers, visual schedules, and a patience-first pace from Mike Webb Jr.",
  program.path,
);

export default function SensoryPage() {
  return <ProgramView {...program} bookHref={`/book?demographic=${program.bookDemographic}`} />;
}

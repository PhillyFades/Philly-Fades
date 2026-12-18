import { Actions, Button, Container } from "@/components/ui";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <Container className="py-40">
      <p className="eyebrow">Page not found</p>
      <h1 className="type-h1 mt-5 text-white">That page is not here.</h1>
      <p className="type-lead mt-6 max-w-lg">Start from the home page, or go straight to booking a visit.</p>
      <Actions className="mt-9">
        <Button href="/">Back home</Button>
        <Button href="/book" variant="ghost">
          Book a visit
        </Button>
      </Actions>
    </Container>
  );
}

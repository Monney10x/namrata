import { createFileRoute } from "@tanstack/react-router";
import { LibrarySite } from "@/components/library-site";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  return <LibrarySite />;
}

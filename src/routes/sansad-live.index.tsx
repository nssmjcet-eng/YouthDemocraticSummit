import { createFileRoute } from "@tanstack/react-router";
import { Entrance } from "@/components/sansad/DigitalParliament";
export const Route = createFileRoute("/sansad-live/")({
  component: Entrance,
  head: () => ({ meta: [{ title: "Digital Parliament | Sansad Live · YDS" }] }),
});

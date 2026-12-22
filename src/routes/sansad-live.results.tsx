import { createFileRoute } from "@tanstack/react-router";
import { Results } from "@/components/sansad/ParliamentRecords";
export const Route = createFileRoute("/sansad-live/results")({
  component: Results,
  head: () => ({ meta: [{ title: "Results | Sansad Live · YDS" }] }),
});

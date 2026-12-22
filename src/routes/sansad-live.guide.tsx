import { createFileRoute } from "@tanstack/react-router";
import { Guide } from "@/components/sansad/ParliamentRecords";
export const Route = createFileRoute("/sansad-live/guide")({
  component: Guide,
  head: () => ({ meta: [{ title: "Guide | Sansad Live · YDS" }] }),
});

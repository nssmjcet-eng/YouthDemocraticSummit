import { createFileRoute } from "@tanstack/react-router";
import { Chamber } from "@/components/sansad/ParliamentRecords";
export const Route = createFileRoute("/sansad-live/chamber")({
  component: Chamber,
  head: () => ({ meta: [{ title: "Chamber | Sansad Live · YDS" }] }),
});

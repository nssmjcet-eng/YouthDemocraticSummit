import { createFileRoute } from "@tanstack/react-router";
import { Proceedings } from "@/components/sansad/Proceedings";
export const Route = createFileRoute("/sansad-live/proceedings")({
  component: Proceedings,
  head: () => ({ meta: [{ title: "Proceedings | Sansad Live · YDS" }] }),
});

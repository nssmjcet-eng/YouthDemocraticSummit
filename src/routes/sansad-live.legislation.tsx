import { StaffWorkspace } from "@/components/sansad/StaffWorkspace";
import { createFileRoute } from "@tanstack/react-router";
import { Legislation } from "@/components/sansad/ParliamentRecords";
export const Route = createFileRoute("/sansad-live/legislation")({
  ssr: false,
  component: () => (
    <StaffWorkspace>
      <Legislation />
    </StaffWorkspace>
  ),
  head: () => ({ meta: [{ title: "Legislation | Sansad Live · YDS" }] }),
});

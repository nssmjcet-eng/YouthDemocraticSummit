import { StaffWorkspace } from "@/components/sansad/StaffWorkspace";
import { createFileRoute } from "@tanstack/react-router";
import { Archives } from "@/components/sansad/ParliamentRecords";
export const Route = createFileRoute("/sansad-live/archives")({
  ssr: false,
  component: () => (
    <StaffWorkspace>
      <Archives />
    </StaffWorkspace>
  ),
  head: () => ({ meta: [{ title: "Archives | Sansad Live · YDS" }] }),
});

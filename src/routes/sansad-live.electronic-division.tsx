import { StaffWorkspace } from "@/components/sansad/StaffWorkspace";
import { createFileRoute } from "@tanstack/react-router";
import { Division } from "@/components/sansad/ParliamentRecords";
export const Route = createFileRoute("/sansad-live/electronic-division")({
  ssr: false,
  component: () => (
    <StaffWorkspace>
      <Division />
    </StaffWorkspace>
  ),
  head: () => ({ meta: [{ title: "Electronic Division | Sansad Live · YDS" }] }),
});

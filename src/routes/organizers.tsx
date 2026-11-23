import { createFileRoute } from "@tanstack/react-router";
import { Organisers } from "./organisers";

export const Route = createFileRoute("/organizers")({
  head: () => ({ meta: [{ title: "Organising Committee | Youth Democratic Summit" }] }),
  component: Organisers,
});

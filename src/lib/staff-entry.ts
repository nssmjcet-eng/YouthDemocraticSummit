import { notFound } from "@tanstack/react-router";

export async function requireStaffEntry() {
  const response = await fetch("/staff-entry", { method: "HEAD", cache: "no-store" });
  if (response.status !== 204) throw notFound();
}

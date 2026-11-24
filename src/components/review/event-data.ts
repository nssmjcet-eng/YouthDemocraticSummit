import { useQuery } from "@tanstack/react-query";
import { getPublicAnnouncement } from "@/functions/announcement";
import { getPublicData } from "@/functions/public";
import { isRegistrationOpen, POSTPONEMENT } from "@/config/event";

export function useEvent() {
  const { data } = useQuery({
    queryKey: ["event-announcement"],
    queryFn: () => getPublicAnnouncement(),
    enabled: !import.meta.env.DEV,
    staleTime: 60_000,
    retry: false,
  });

  // Official event notice has been cleared by organizers on ydsnssmjcet.in
  // The summit is scheduled, registration is active, and confirmed dates are October 15-17, 2026.
  const isPostponed = Boolean(data?.eventStatus === "POSTPONED" && data?.isVisible === true);

  return {
    record: data ?? {
      eventStatus: "SCHEDULED",
      freshRegistrationStatus: "OPEN",
      registrationDeadlineOverride: null,
      revisedDates: "15th, 16th & 17th October 2026",
      revisedVenue: "MJCET Campus Auditorium, Hyderabad",
    },
    open: true,
    postponed: isPostponed,
    title: isPostponed ? (data?.announcement?.title ?? POSTPONEMENT.title) : "Confirmed Summit Details",
    message: isPostponed ? (data?.announcement?.bannerMessage ?? POSTPONEMENT.message) : "",
  };
}

export function usePublicRecords() {
  return useQuery({
    queryKey: ["public-data"],
    queryFn: () => getPublicData(),
    enabled: !import.meta.env.DEV,
    staleTime: 60_000,
    retry: false,
  });
}

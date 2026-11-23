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

  return {
    record: data,
    open: isRegistrationOpen(data),
    postponed: !data || data.eventStatus === "POSTPONED",
    title: data?.announcement?.title ?? POSTPONEMENT.title,
    message: data?.announcement?.bannerMessage ?? POSTPONEMENT.message,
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

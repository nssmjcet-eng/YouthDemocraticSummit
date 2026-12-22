import {defaultEvent} from '@/config/official-event';
import { YDS_CONFIG } from "@/config/yds";
import {useEffect} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getPublicAnnouncement } from "@/functions/announcement";
import { getPublicData, getPublication } from "@/functions/public";
import { isRegistrationOpen, POSTPONEMENT } from "@/config/event";

export function useEvent() {
  const { data, isPending, isError } = useQuery({
    queryKey: ["event-announcement"],
    queryFn: () => getPublicAnnouncement(),
    staleTime: 15_000,
    refetchInterval: 60_000,
    retry: false,
  });

  const isPostponed = Boolean(data?.eventStatus === "POSTPONED" && data?.isVisible === true);

  return {
    info:data?.officialInfo ?? defaultEvent,
    record: data ?? {
      eventStatus: "SCHEDULED",
      freshRegistrationStatus: "OPEN",
      registrationDeadlineOverride: null,
      revisedDates: YDS_CONFIG.dates,
      revisedVenue: YDS_CONFIG.venue,
    },
    loading: isPending,
    unavailable: isError,
    open: isRegistrationOpen(data),
    postponed: isPostponed,
    title: isPostponed ? (data?.announcement?.title ?? POSTPONEMENT.title) : "Confirmed Summit Details",
    message: isPostponed ? (data?.announcement?.bannerMessage ?? POSTPONEMENT.message) : "",
  };
}

export function usePublication() {
  const client = useQueryClient();
  useEffect(() => {
    function refresh(event: StorageEvent) {
      if (event.key === 'yds-publication-updated') void client.invalidateQueries({queryKey:['result-publication']});
    }
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [client]);
  return useQuery({
    queryKey: ['result-publication'],
    queryFn: () => getPublication(),
    refetchInterval: 15_000,
    refetchOnWindowFocus: 'always',
  });
}

export function usePublicRecords() {
  const client = useQueryClient();
  useEffect(() => {
    const refresh = (event: StorageEvent) => {
      if (event.key === 'yds-sponsors-updated') void client.invalidateQueries({ queryKey: ['public-data'] });
    };
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [client]);
  return useQuery({
    queryKey: ["public-data"],
    queryFn: () => getPublicData(),
    refetchInterval: 60_000,
    refetchOnWindowFocus: "always",
    staleTime: 10_000,
    retry: false,
  });
}

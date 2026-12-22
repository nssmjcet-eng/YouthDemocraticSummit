import {defaultEvent} from '@/config/official-event';
import { YDS_CONFIG } from "@/config/yds";
import {useEffect, useState} from "react";
import { useLocation } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getPublicAnnouncement } from "@/functions/announcement";
import { getPublicData, getPublication } from "@/functions/public";
import { isRegistrationOpen, POSTPONEMENT, registrationDeadline } from "@/config/event";

export function useEvent() {
  const { data, isPending, isError } = useQuery({
    queryKey: ["event-announcement"],
    queryFn: () => getPublicAnnouncement(),
    staleTime: 15_000,
    refetchInterval: 60_000,
    retry: false,
  });

  // A scheduled boundary can pass without any change to the fetched document.
  const [, updateClock] = useState(0);
  useEffect(() => {
    if (!data || data.freshRegistrationStatus !== "OPEN") return;
    const now = Date.now();
    const timers = [data.officialInfo?.opensAt, registrationDeadline(data)].map(value => {
      const delay = value ? Date.parse(value) - now + 1 : 0;
      if (delay > 0 && delay < 2_147_483_647) {
        return window.setTimeout(() => updateClock(count => count + 1), delay);
      }
      return undefined;
    });
    return () => timers.forEach(timer => window.clearTimeout(timer));
  }, [data]);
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
  const resultsPage = useLocation({select: location => location.pathname === "/results"});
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
    staleTime: 10_000,
    refetchInterval: resultsPage ? 15_000 : 180_000,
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
    refetchInterval: 180_000,
    refetchOnWindowFocus: true,
    staleTime: 10_000,
    retry: false,
  });
}

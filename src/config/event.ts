import { YDS_CONFIG } from "./yds";

export type EventRecord = {
  officialInfo?: {opensAt:string|null;deadline:string};
  eventStatus: string;
  freshRegistrationStatus: string;
  registrationDeadlineOverride: string | null;
  revisedDates: string | null;
  revisedVenue: string | null;
};

export function registrationDeadline(record?: EventRecord) {
  return record?.registrationDeadlineOverride ?? record?.officialInfo?.deadline ?? YDS_CONFIG.registrationDeadlineDate;
}

export function isRegistrationOpen(record?: EventRecord, now = Date.now()) {
  return (
    record?.freshRegistrationStatus === "OPEN" &&
    ["SCHEDULED", "REGISTRATION_OPEN"].includes(record.eventStatus) &&
    (!record?.officialInfo?.opensAt || now >= Date.parse(record.officialInfo.opensAt)) &&
    now <= Date.parse(registrationDeadline(record))
  );
}

export const POSTPONEMENT = {
  title: "YDS 2026 has been postponed",
  message:
    "The summit was postponed due to venue-related issues. NSS MJCET will announce revised dates, venue details and fresh registration instructions once confirmed.",
};

export function eventDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

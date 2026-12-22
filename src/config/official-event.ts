import { z } from 'zod';
import { YDS_CONFIG } from './yds';

const instant = z.string().datetime({offset:true});
export const officialEventSchema = z.object({
  name:z.string().trim().min(1).max(120), edition:z.string().trim().min(1).max(40),
  venue:z.string().trim().min(1).max(220), contact:z.string().email().max(254),
  reporting:z.string().trim().max(600), startsAt:instant, endsAt:instant,
  opensAt:instant.nullable(), deadline:instant, resultsAt:instant,
  countdown:z.boolean(),
}).refine(e => Date.parse(e.startsAt)<Date.parse(e.endsAt) &&
  Date.parse(e.deadline)<=Date.parse(e.resultsAt) && Date.parse(e.resultsAt)<=Date.parse(e.startsAt) &&
  (!e.opensAt || Date.parse(e.opensAt)<Date.parse(e.deadline)),
  'Registration must close before results, followed by the opening and closing sittings.');
export type OfficialEvent = z.infer<typeof officialEventSchema>;
export const defaultEvent: OfficialEvent = {
  name:YDS_CONFIG.eventName, edition:YDS_CONFIG.edition, venue:YDS_CONFIG.venue,
  contact:'nssmjcet@mjcollege.ac.in',reporting:'',startsAt:YDS_CONFIG.startsAt, endsAt:YDS_CONFIG.endsAt,
  opensAt:null,deadline:YDS_CONFIG.registrationDeadlineDate, resultsAt:YDS_CONFIG.resultsReleaseDate,countdown:true,
};
export const displayDate = (date:string) => new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',day:'numeric',month:'long',year:'numeric'}).format(new Date(date));
export function eventRange(e:OfficialEvent) {
  return new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric'}).formatRange(new Date(e.startsAt),new Date(e.endsAt));
}

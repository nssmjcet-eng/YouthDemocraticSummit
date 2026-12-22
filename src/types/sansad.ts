export type SansadPublicVisibility =
  | 'COMING_SOON'
  | 'LIVE'
  | 'SUSPENDED'
  | 'CONCLUDED'
  | 'ARCHIVED';

export type HouseAccessMode =
  | 'LOCKED'
  | 'DAY_01_ORIENTATION'
  | 'DAY_02_LOK_SABHA'
  | 'DAY_03_RAJYA_SABHA'
  | 'JOINT_SITTING'
  | 'EVENT_CONCLUDED';

export type HouseType = 'LOK_SABHA' | 'RAJYA_SABHA' | 'JOINT_SITTING';
export type MemberHouseType = 'LOK_SABHA' | 'RAJYA_SABHA';
export type BlocType = 'NDA' | 'INDIA' | 'FEDERAL' | 'INDEPENDENT';

export const ADMIN_PERMISSIONS = [
  'PARTICIPANT_CREDENTIAL_GEN',
  'REGISTRATION_MONITORING',
  'WEBSITE_MANAGEMENT',
  'SPONSOR_MANAGEMENT',
  'PASSWORD_RESET',
  'PARTICIPANT_ACCOUNT_MGMT',
  'LOGIN_MONITORING',
  'ATTENDANCE_MGMT',
  'MP_SEARCH',
  'LIVE_SPEAKER_UPDATE',
  'PARLIAMENTARY_ACTIVITY_UPDATE',
  'MOTION_PREPARATION',
  'AMENDMENT_MGMT',
  'ANNOUNCEMENTS',
  'VOTING_RESULT_VERIFICATION',
  'EVALUATION_SCORE_MGMT',
  'AWARD_SHORTLISTING',
  'AWARD_PUBLICATION',
  'PARLIAMENTARY_REPORTS',
  'CREDENTIAL_EXPORT',
] as const;

export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number];

export const ADMIN_PERMISSION_LABELS: Record<AdminPermission, string> = {
  PARTICIPANT_CREDENTIAL_GEN: 'Participant credential generation',
  REGISTRATION_MONITORING: 'Registration monitoring',
  WEBSITE_MANAGEMENT: 'Website directory management',
  SPONSOR_MANAGEMENT: 'Sponsor management',
  PASSWORD_RESET: 'Password resets',
  PARTICIPANT_ACCOUNT_MGMT: 'Participant account management',
  LOGIN_MONITORING: 'Login monitoring',
  ATTENDANCE_MGMT: 'Attendance management',
  MP_SEARCH: 'MP search',
  LIVE_SPEAKER_UPDATE: 'Live speaker updates',
  PARLIAMENTARY_ACTIVITY_UPDATE: 'Parliamentary activity updates',
  MOTION_PREPARATION: 'Motion preparation',
  AMENDMENT_MGMT: 'Amendment management',
  ANNOUNCEMENTS: 'Parliamentary announcements',
  VOTING_RESULT_VERIFICATION: 'Voting result verification',
  EVALUATION_SCORE_MGMT: 'Evaluation score management',
  AWARD_SHORTLISTING: 'Award shortlisting',
  AWARD_PUBLICATION: 'Approved award publication',
  PARLIAMENTARY_REPORTS: 'Parliamentary report access',
  CREDENTIAL_EXPORT: 'Sensitive credential export',
};

export type PresidingRole =
  | 'NONE'
  | 'SPEAKER_LOK_SABHA'
  | 'CHAIRMAN_RAJYA_SABHA'
  | 'JOINT_PRESIDING_OFFICER';

export type CredentialStatus = 'PENDING' | 'GENERATED' | 'FAILED_RECONCILE' | 'SUSPENDED';
export type AccountStatus = 'ACTIVE' | 'SUSPENDED';
export type PhysicalAttendance = 'PRESENT' | 'ABSENT';

export interface ParticipantRecord {
  id?: string;
  participantId: string; // YDS-LS-001 .. YDS-LS-075, YDS-RS-001 .. YDS-RS-050
  internalEmail: string;
  firebaseUid: string | null;
  credentialStatus: CredentialStatus;
  accountStatus: AccountStatus;
  fullName: string;
  photoId: string | null;
  house: MemberHouseType;
  seatNumber: number;
  partyId: string | null;
  partyName: string;
  partyAbbreviation: string | null;
  partyLogoId: string | null;
  bloc: BlocType;
  portfolio: string;
  constituency: string;
  state: string;
  applicationId: string | null;
  teamName: string | null;
  roleInTeam: 'LEADER' | 'MEMBER';
  physicalAttendance: PhysicalAttendance;
  attendanceUpdatedAt: string | null;
  attendanceUpdatedBy: string | null;
  firstLoginAt: string | null;
  lastLoginAt: string | null;
  loginCount: number;
  lastLogoutAt: string | null;
  lastActiveAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type SessionStatus =
  | 'NOT_STARTED'
  | 'CALLED_TO_ORDER'
  | 'IN_SESSION'
  | 'ADJOURNED'
  | 'CONCLUDED';

export type BusinessType =
  | 'ORIENTATION'
  | 'QUESTION_HOUR'
  | 'ZERO_HOUR'
  | 'LEGISLATIVE_BUSINESS'
  | 'MOTION_DEBATE'
  | 'DIVISION';

export interface SpeakerState {
  participantId: string;
  fullName: string;
  photoId: string | null;
  partyName: string;
  partyAbbreviation: string | null;
  partyLogoId: string | null;
  bloc: BlocType;
  portfolio: string;
  constituency: string;
  state: string;
  house: MemberHouseType;
  seatNumber: number;
  topic: string;
  startedAtMs: number;
  durationSec: number;
  pausedAtMs: number | null;
  remainingSecOnPause: number | null;
  status: 'IDLE' | 'SPEAKING' | 'PAUSED' | 'ENDED';
}

export type MotionStatus =
  | 'DRAFT'
  | 'READY_FOR_APPROVAL'
  | 'APPROVED'
  | 'VOTING_OPEN'
  | 'VOTING_CLOSED'
  | 'VERIFIED'
  | 'OFFICIALLY_DECLARED'
  | 'ARCHIVED'
  | 'CANCELLED';

export type VoteChoice = 'AYE' | 'NO' | 'ABSTAIN';

export type MotionType =
  | 'ORDINARY_BILL'
  | 'AMENDMENT'
  | 'CLAUSE'
  | 'CONSIDERATION'
  | 'RESOLUTION'
  | 'OTHER';

export type MajorityType = 'SIMPLE_PRESENT_AND_VOTING' | 'ABSOLUTE' | 'SPECIAL_TWO_THIRDS';

export type AmendmentStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'ADMISSIBLE'
  | 'INADMISSIBLE'
  | 'SCHEDULED'
  | 'CONSIDERED'
  | 'ADOPTED'
  | 'REJECTED';

export type SpeakingRequestCategory =
  | 'PARLIAMENTARY_QUESTION'
  | 'SUPPLEMENTARY_QUESTION'
  | 'MINISTERIAL_RESPONSE'
  | 'ZERO_HOUR_INTERVENTION'
  | 'LEGISLATIVE_DISCUSSION'
  | 'AMENDMENT_EXPLANATION'
  | 'POINT_OF_ORDER';

export const PARTICIPANT_INTERNAL_DOMAIN = 'mp.yds-sansad.internal';

export function participantIdToInternalEmail(participantId: string): string {
  return `${participantId.trim().toLowerCase()}@${PARTICIPANT_INTERNAL_DOMAIN}`;
}

export function normalizeParticipantId(raw: string): string {
  return raw.trim().toUpperCase();
}

export function normalizeBloc(classification?: string | null): BlocType {
  const upper = (classification || '').trim().toUpperCase();
  if (upper.includes('NDA')) return 'NDA';
  if (upper.includes('INDIA') || upper.includes('I.N.D.I.A') || upper === 'INC') return 'INDIA';
  if (upper.includes('FEDERAL')) return 'FEDERAL';
  return 'INDEPENDENT';
}

export const QUORUM_FRAMEWORK = {
  LOK_SABHA: { total: 75, required: 8, articleRef: 'Article 100(3) — 1/10th of 75 (rounded up to 8)' },
  RAJYA_SABHA: { total: 50, required: 5, articleRef: 'Article 100(3) — 1/10th of 50 (5)' },
  JOINT_SITTING: { total: 125, required: 13, articleRef: 'Article 100(3) — 1/10th of 125 (rounded up to 13)' },
} as const;

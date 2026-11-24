import { z } from "zod";
import { YDS_CONFIG } from "./yds";

export const yearOptions = [
  "1st Year",
  "2nd Year",
  "3rd Year",
  "4th Year",
  "Postgraduate",
  "Others",
] as const;
export const strongestAreas = [
  "Public Speaking",
  "Parliamentary Debate",
  "Research",
  "Policy Formulation",
  "Crisis Management & Negotiation",
  "Leadership & Strategy",
] as const;

const required = (label: string, max = 180) => z.string().trim().min(1, `Enter ${label}.`).max(max);
const optional = z.string().trim().max(240).optional();
const email = z.string().trim().max(254).email("Enter a valid email address.").toLowerCase();
const phone = z
  .string()
  .trim()
  .max(32)
  .refine(
    (value) =>
      /^[+\d.()\s-]+$/.test(value) &&
      value.replace(/\D/g, "").length >= 8 &&
      value.replace(/\D/g, "").length <= 15,
    "Enter a valid phone number.",
  );

export const leaderDetails = z.object({
  temporaryTeamName: required("a temporary team name"),
  applicationEmail: email,
  teamLeader: z
    .object({
      fullName: required("the leader’s name"),
      email,
      contactNumber: phone,
      collegeName: required("the leader’s college"),
      yearOfStudy: z.enum(yearOptions),
      yearOfStudyOther: optional,
      courseBranch: optional,
    })
    .refine((person) => person.yearOfStudy !== "Others" || Boolean(person.yearOfStudyOther), {
      path: ["yearOfStudyOther"],
      message: "Specify your year or category.",
    }),
});

const memberEmail = z.union([email, z.literal("")]).optional();
export const memberDetails = z.object({
  members: z
    .array(
      z.object({
        fullName: required("the member’s name"),
        contactNumber: phone,
        email: memberEmail,
        college: optional,
        yearOfStudy: optional,
        courseBranch: optional,
      }),
    )
    .length(YDS_CONFIG.teamSize - 1),
});

export const platformDetails = z.object({
  experience: z.object({
    hasNssMjcetMun: z.boolean({ invalid_type_error: "Choose Yes or No." }),
    munEventDetails: optional,
    strongestAreas: z
      .array(z.enum(strongestAreas))
      .min(1, "Choose at least one team strength.")
      .max(strongestAreas.length),
    otherExperience: optional,
  }),
  politicalAgenda: z
    .string()
    .trim()
    .max(12_000)
    .refine(
      (text) => text.split(/\s+/).length >= 30,
      "Write at least 30 words about your team’s agenda.",
    ),
  recommendation: z
    .object({
      hasRecommendation: z.boolean({ invalid_type_error: "Choose Yes or No." }),
      recommenderName: optional,
    })
    .refine((value) => !value.hasRecommendation || Boolean(value.recommenderName), {
      path: ["recommenderName"],
      message: "Enter the recommender’s name.",
    }),
});

export const declarations = z.object({
  declarations: z.object({
    teamDeclaration: z.boolean().refine(Boolean, "Confirm the team declaration."),
    teamLeaderConfirmation: z.boolean().refine(Boolean, "Confirm the team leader declaration."),
  }),
});

export const registrationSchema = leaderDetails
  .merge(memberDetails)
  .merge(platformDetails)
  .merge(declarations)
  .extend({ requestId: z.string().uuid().optional() });

export type RegistrationInput = z.input<typeof registrationSchema>;
export type RegistrationRequest = z.output<typeof registrationSchema>;

import { z } from "zod";

export const outreachToolkitRegistrationSchema = z.object({
  email: z.string().trim().max(254).toLowerCase().pipe(z.email()),
});

export type OutreachToolkitRegistration = z.infer<typeof outreachToolkitRegistrationSchema>;

export type OutreachToolkitSignupStatus =
  "idle" | "registered" | "invalid_email" | "rate_limited" | "unavailable";

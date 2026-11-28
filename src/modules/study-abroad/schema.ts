import { z } from "zod";

export const inviteSchema = z.uuidv4();

export const prospectRecordsSchema = z.object({
  records: z.array(z.object({ id: z.string().min(1) })),
  offset: z.string().optional(),
});

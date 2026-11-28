import { z } from "zod";

export const prospectRecordsSchema = z.object({
  records: z.array(z.object({ id: z.string().min(1) })),
  offset: z.string().optional(),
});

export const callRecordsSchema = z.object({
  records: z.array(
    z.object({
      fields: z.object({
        "Calendar Event ID": z.string().min(1),
        Prospect: z.tuple([z.string().min(1)]),
        "Starts At": z.iso.datetime({ offset: true }),
        Name: z.string().min(1),
        Email: z.email(),
        Note: z.string().default(""),
      }),
    }),
  ),
  offset: z.string().optional(),
});

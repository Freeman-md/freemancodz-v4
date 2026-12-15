import "server-only";

import type { PrismaClient } from "@/generated/prisma/client";

export class OutreachToolkitRepository {
  constructor(private readonly database: PrismaClient) {}

  async register(email: string): Promise<void> {
    await this.database.outreachToolkitRegistration.createMany({
      data: [{ email }],
      skipDuplicates: true,
    });
  }

  countRegistrationsBefore(cutoff: Date): Promise<number> {
    return this.database.outreachToolkitRegistration.count({
      where: { createdAt: { lt: cutoff } },
    });
  }
}

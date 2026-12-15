import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { Client } from "pg";
import { outreachToolkitRegistrationSchema } from "@/contracts/outreach-toolkit.contract";
import { createPrismaClient } from "@/infrastructure/database/prisma";
import { OutreachToolkitRepository } from "@/modules/outreach-toolkit/repository";
import { OutreachToolkitService } from "@/modules/outreach-toolkit/service";
import { RateLimitRepository } from "@/modules/rate-limit/repository";
import { RateLimitService } from "@/modules/rate-limit/service";
import { assertDisposableTarget } from "../disposable-target";

test("Public toolkit signups persist once and remain private on PostgreSQL", async () => {
  const connection = await assertDisposableTarget(process.env.PORTFOLIO_TEST_DATABASE_URL);

  const prisma = createPrismaClient(connection);

  const database = new Client({ connectionString: connection });

  const email = `toolkit-${randomUUID()}@example.org`;

  const input = outreachToolkitRegistrationSchema.parse({ email: ` ${email.toUpperCase()} ` });

  const service = new OutreachToolkitService(
    new OutreachToolkitRepository(prisma),
    new RateLimitService(new RateLimitRepository(prisma), () => "outreach-toolkit-fixture"),
  );

  const requester = randomUUID();

  try {
    assert.deepEqual(input, { email });
    assert.equal(
      outreachToolkitRegistrationSchema.safeParse({ email: "not-an-email" }).success,
      false,
    );

    const concurrent = await Promise.all(
      Array.from({ length: 4 }, () => service.register(input, requester)),
    );

    assert.deepEqual(concurrent, Array<string>(4).fill("registered"));
    assert.equal(await prisma.outreachToolkitRegistration.count({ where: { email } }), 1);

    const original = await prisma.outreachToolkitRegistration.findUniqueOrThrow({
      where: { email },
    });

    assert.equal(await service.register(input, requester), "registered");
    assert.equal(await service.register(input, requester), "registered");
    assert.equal(await service.register(input, requester), "rate_limited");
    assert.deepEqual(
      await prisma.outreachToolkitRegistration.findUniqueOrThrow({ where: { email } }),
      original,
    );

    await database.connect();
    const security = await database.query<{ enabled: boolean }>(
      "SELECT relrowsecurity AS enabled FROM pg_class WHERE oid = 'public.outreach_toolkit_registrations'::regclass",
    );

    assert.equal(security.rows[0]?.enabled, true);

    for (const role of ["anon", "authenticated", "service_role"] as const) {
      await database.query(`SET ROLE ${role}`);

      try {
        await assert.rejects(
          database.query("SELECT email FROM public.outreach_toolkit_registrations"),
          {
            code: "42501",
          },
        );
        await assert.rejects(
          database.query("INSERT INTO public.outreach_toolkit_registrations (email) VALUES ($1)", [
            `other-${email}`,
          ]),
          { code: "42501" },
        );
      } finally {
        await database.query("RESET ROLE");
      }
    }
  } finally {
    await database.end();
    await prisma.$disconnect();
  }
});

test("Toolkit signup milestones use the display baseline and the UTC day cutoff", async () => {
  const connection = await assertDisposableTarget(process.env.PORTFOLIO_TEST_DATABASE_URL);

  const prisma = createPrismaClient(connection);

  const service = new OutreachToolkitService(
    new OutreachToolkitRepository(prisma),
    new RateLimitService(new RateLimitRepository(prisma), () => "outreach-toolkit-fixture"),
  );

  const batch = randomUUID();

  const registrations = Array.from({ length: 13 }, (_, index) => ({
    email: `toolkit-milestone-${batch}-${index}@example.org`,
    createdAt: new Date(index < 2 ? "2001-02-02T23:59:59.999Z" : "2001-02-03T00:00:00.000Z"),
  }));

  const today = new Date("2001-02-03T15:00:00.000Z");

  const tomorrow = new Date("2001-02-04T00:00:00.000Z");

  try {
    assert.equal(await service.getPublishedSignupMilestone(today), 7);

    await prisma.outreachToolkitRegistration.createMany({ data: registrations.slice(0, 3) });
    assert.equal(await service.getPublishedSignupMilestone(today), 7);
    assert.equal(await service.getPublishedSignupMilestone(tomorrow), 10);

    await prisma.outreachToolkitRegistration.createMany({ data: registrations.slice(3, 12) });
    assert.equal(await service.register({ email: registrations[0].email }, batch), "registered");
    assert.equal(await service.getPublishedSignupMilestone(tomorrow), 10);

    await prisma.outreachToolkitRegistration.create({ data: registrations[12] });
    assert.equal(await service.getPublishedSignupMilestone(today), 7);
    assert.equal(await service.getPublishedSignupMilestone(tomorrow), 20);
  } finally {
    await prisma.$disconnect();
  }
});

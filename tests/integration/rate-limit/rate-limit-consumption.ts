import assert from "node:assert/strict";
import type { Client } from "pg";
import type { RateLimitRepository } from "@/modules/rate-limit/repository";
import type { RateLimitRule } from "@/modules/rate-limit/rate-limit.types";

const RATE_LIMIT_RULES = [
  { id: "short", limit: 2, windowMs: 60_000 },
  { id: "daily", limit: 4, windowMs: 24 * 60 * 60 * 1000 },
] as const satisfies readonly RateLimitRule[];

async function readRecords(database: Client, keyHash: string) {
  const records = await database.query<{
    ruleId: string;
    count: number;
    resetAt: Date;
  }>(
    `
      SELECT rule_id AS "ruleId", count, reset_at AS "resetAt"
      FROM public.rate_limits
      WHERE scope = 'chat' AND key_hash = $1
      ORDER BY rule_id
    `,
    [keyHash],
  );

  return records.rows;
}

export async function assertRateLimitConsumption(
  database: Client,
  rateLimits: RateLimitRepository,
  concurrentRateLimits: RateLimitRepository,
) {
  const now = new Date("2026-08-21T12:00:00.000Z");

  const first = await rateLimits.consume({
    scope: "chat",
    keyHash: "visitor-one-hash",
    rules: RATE_LIMIT_RULES,
    now,
  });

  assert.deepEqual(first, { allowed: true });
  assert.deepEqual(await readRecords(database, "visitor-one-hash"), [
    {
      ruleId: "daily",
      count: 1,
      resetAt: new Date(now.getTime() + RATE_LIMIT_RULES[1].windowMs),
    },
    {
      ruleId: "short",
      count: 1,
      resetAt: new Date(now.getTime() + RATE_LIMIT_RULES[0].windowMs),
    },
  ]);

  assert.deepEqual(
    await rateLimits.consume({
      scope: "chat",
      keyHash: "visitor-one-hash",
      rules: RATE_LIMIT_RULES,
      now,
    }),
    { allowed: true },
  );

  const rejected = await rateLimits.consume({
    scope: "chat",
    keyHash: "visitor-one-hash",
    rules: RATE_LIMIT_RULES,
    now,
  });

  assert.deepEqual(rejected, {
    allowed: false,
    limit: 2,
    remaining: 0,
    resetAt: now.getTime() + RATE_LIMIT_RULES[0].windowMs,
  });
  assert.deepEqual(await readRecords(database, "visitor-one-hash"), [
    {
      ruleId: "daily",
      count: 2,
      resetAt: new Date(now.getTime() + RATE_LIMIT_RULES[1].windowMs),
    },
    {
      ruleId: "short",
      count: 2,
      resetAt: new Date(now.getTime() + RATE_LIMIT_RULES[0].windowMs),
    },
  ]);

  assert.deepEqual(
    await rateLimits.consume({
      scope: "chat",
      keyHash: "expired-hash",
      rules: RATE_LIMIT_RULES,
      now,
    }),
    { allowed: true },
  );
  const afterShortExpiry = new Date(now.getTime() + RATE_LIMIT_RULES[0].windowMs + 1);

  assert.deepEqual(
    await rateLimits.consume({
      scope: "chat",
      keyHash: "expired-hash",
      rules: RATE_LIMIT_RULES,
      now: afterShortExpiry,
    }),
    { allowed: true },
  );
  assert.deepEqual(await readRecords(database, "expired-hash"), [
    {
      ruleId: "daily",
      count: 2,
      resetAt: new Date(now.getTime() + RATE_LIMIT_RULES[1].windowMs),
    },
    {
      ruleId: "short",
      count: 1,
      resetAt: new Date(afterShortExpiry.getTime() + RATE_LIMIT_RULES[0].windowMs),
    },
  ]);

  const recipient = {
    scope: "chat",
    keyHash: "shopping-recipient-hash",
    rules: RATE_LIMIT_RULES,
    now,
  };

  const global = {
    scope: "chat",
    keyHash: "shopping-global-hash",
    rules: [{ id: "hour", limit: 1, windowMs: 3_600_000 }],
    now,
  };

  const paired = await Promise.all([
    rateLimits.consumeTogether([recipient, global]),
    concurrentRateLimits.consumeTogether([global, recipient]),
  ]);

  assert.equal(paired.filter((result) => result.allowed).length, 1);
  assert.ok((await readRecords(database, recipient.keyHash)).every(({ count }) => count === 1));
  assert.equal((await readRecords(database, global.keyHash))[0].count, 1);

  const concurrentRules = [
    { id: "short", limit: 5, windowMs: 60_000 },
    { id: "daily", limit: 5, windowMs: 24 * 60 * 60 * 1000 },
  ] as const satisfies readonly RateLimitRule[];

  const concurrentRequests = Array.from({ length: 16 }, (_, index) =>
    (index % 2 === 0 ? rateLimits : concurrentRateLimits).consume({
      scope: "chat",
      keyHash: "concurrent-hash",
      rules: concurrentRules,
      now,
    }),
  );

  const concurrentResults = await Promise.all(concurrentRequests);

  assert.equal(concurrentResults.filter((result) => result.allowed).length, 5);
  assert.deepEqual(await readRecords(database, "concurrent-hash"), [
    {
      ruleId: "daily",
      count: 5,
      resetAt: new Date(now.getTime() + concurrentRules[1].windowMs),
    },
    {
      ruleId: "short",
      count: 5,
      resetAt: new Date(now.getTime() + concurrentRules[0].windowMs),
    },
  ]);
}

import assert from "node:assert/strict";
import type { Client } from "pg";

function hasPostgresCode(code: string) {
  return (error: unknown) =>
    typeof error === "object" && error !== null && "code" in error && error.code === code;
}

async function assertRoleCannotAccess(database: Client, role: "anon" | "authenticated") {
  await database.query(`SET ROLE ${role}`);

  try {
    await assert.rejects(
      database.query(`SELECT scope FROM public.rate_limits LIMIT 1`),
      hasPostgresCode("42501"),
    );
  } finally {
    await database.query(`RESET ROLE`);
  }
}

export async function assertRateLimitTableAccess(database: Client) {
  const posture = await database.query<{
    rlsEnabled: boolean;
    publicAccess: boolean;
    anonAccess: boolean;
    authenticatedAccess: boolean;
    policies: string;
  }>(`
    SELECT
      table_class.relrowsecurity AS "rlsEnabled",
      EXISTS (
        SELECT 1
        FROM aclexplode(
          COALESCE(table_class.relacl, acldefault('r', table_class.relowner))
        ) AS privilege
        WHERE privilege.grantee = 0
      ) AS "publicAccess",
      has_table_privilege('anon', 'public.rate_limits', 'SELECT,INSERT,UPDATE,DELETE') AS "anonAccess",
      has_table_privilege(
        'authenticated',
        'public.rate_limits',
        'SELECT,INSERT,UPDATE,DELETE'
      ) AS "authenticatedAccess",
      (
        SELECT COUNT(*)
        FROM pg_policy
        WHERE polrelid = 'public.rate_limits'::regclass
      ) AS policies
    FROM pg_class AS table_class
    JOIN pg_namespace AS table_namespace ON table_namespace.oid = table_class.relnamespace
    WHERE table_namespace.nspname = 'public'
      AND table_class.relname = 'rate_limits'
  `);

  assert.deepEqual(posture.rows[0], {
    rlsEnabled: true,
    publicAccess: false,
    anonAccess: false,
    authenticatedAccess: false,
    policies: "0",
  });
  await assertRoleCannotAccess(database, "anon");
  await assertRoleCannotAccess(database, "authenticated");

  const invalidInsert = (scope: string, keyHash: string, ruleId: string, count: number) =>
    database.query(
      `
        INSERT INTO public.rate_limits (scope, key_hash, rule_id, count, reset_at)
        VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
      `,
      [scope, keyHash, ruleId, count],
    );

  await assert.rejects(invalidInsert("", "hash", "short", 0), hasPostgresCode("23514"));
  await assert.rejects(invalidInsert("chat", "", "short", 0), hasPostgresCode("23514"));
  await assert.rejects(invalidInsert("chat", "hash", "", 0), hasPostgresCode("23514"));
  await assert.rejects(invalidInsert("chat", "hash", "short", -1), hasPostgresCode("23514"));
}

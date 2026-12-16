import assert from "node:assert/strict";
import { PROSPECT_ID, TEST_INVITE } from "./booking-provider-fixtures.mjs";
import { requestJson, respond } from "./booking-provider-fixtures.mjs";

export async function bookingContentProvider(state, url, request, response) {
  const { pathname } = url;

  if (pathname === "/blob/signed-token") {
    const { pathname: blobPath, validUntil } = await requestJson(request);

    const payload = Buffer.from(
      JSON.stringify({
        pathname: blobPath,
        validUntil,
        storeId: "bookingfixture",
        operations: ["get"],
      }),
    ).toString("base64url");

    return respond(response, {
      clientSigningToken: "fixture-signer",
      delegationToken: `${payload}.fixture`,
    });
  }

  if (pathname === "/blob") {
    return respond(response, {
      pathname: url.searchParams.get("url"),
      uploadedAt: new Date(0),
    });
  }

  if (pathname.startsWith("/airtable/v0/")) {
    state.airtableRequests++;
  }

  if (pathname.startsWith("/airtable/v0/") && pathname.endsWith("/tbl9pOUEmRvpyY83l")) {
    return respond(response, {
      records:
        url.searchParams.get("filterByFormula") === `{UUID} = "${TEST_INVITE}"`
          ? [{ id: PROSPECT_ID }]
          : [],
    });
  }

  if (pathname.startsWith("/airtable/v0/") && pathname.endsWith("/tblvRRJ6dw8S1HTB7")) {
    if (request.method === "PATCH") {
      const input = await requestJson(request);

      const [{ fields }] = input.records;

      assert.deepEqual(input.performUpsert.fieldsToMergeOn, ["Calendar Event ID"]);
      assert.deepEqual(fields.Prospect, [PROSPECT_ID]);
      assert.ok(state.events.has(fields["Calendar Event ID"]));
      state.writes.push("save");
      state.calls.set(fields["Calendar Event ID"], fields);

      if (state.loseAirtableAcknowledgement) {
        return respond(response, { error: "lost fixture acknowledgement" }, 503);
      }

      return respond(response, { records: [{ fields }] });
    }

    const eventId = url.searchParams.get("filterByFormula")?.match(/"([a-f0-9]+)"$/)?.[1];

    const fields = state.calls.get(eventId);

    return respond(response, { records: fields ? [{ fields }] : [] });
  }

  return respond(response, { error: "Unexpected fixture request." }, 404);
}

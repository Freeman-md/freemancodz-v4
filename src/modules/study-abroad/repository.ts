import "server-only";

import type { AirtableClient } from "@/infrastructure/airtable/client";
import { PROSPECTS_TABLE_ID, PROSPECT_CALLS_TABLE_ID } from "./constants";
import { callRecordsSchema, prospectRecordsSchema } from "./schema";

const EVENT_ID_FIELD = "Calendar Event ID";

export type ProspectCall = {
  eventId: string;
  prospectId: string;
  startsAt: string;
  name: string;
  email: string;
  note: string;
};

function readCall(data: unknown): ProspectCall | null {
  const { records, offset } = callRecordsSchema.parse(data);

  const [record, duplicate] = records;

  if (duplicate || offset) {
    throw new Error("More than one call matches the booking.");
  }

  if (!record) {
    return null;
  }

  const { fields } = record;

  return {
    eventId: fields[EVENT_ID_FIELD],
    prospectId: fields.Prospect[0],
    startsAt: new Date(fields["Starts At"]).toISOString(),
    name: fields.Name,
    email: fields.Email,
    note: fields.Note,
  };
}

export class StudyAbroadRepository {
  constructor(private readonly airtable: Pick<AirtableClient, "listRecords" | "upsertRecord">) {}

  async findProspectByUuid(uuid: string) {
    const query = new URLSearchParams({
      filterByFormula: `{UUID} = ${JSON.stringify(uuid)}`,
      maxRecords: "2",
    });

    query.append("fields[]", "UUID");

    const { records, offset } = prospectRecordsSchema.parse(
      await this.airtable.listRecords(PROSPECTS_TABLE_ID, query),
    );

    const [prospect, duplicate] = records;

    return !duplicate && !offset ? (prospect?.id ?? null) : null;
  }

  async findCall(eventId: string) {
    const query = new URLSearchParams({
      filterByFormula: `{${EVENT_ID_FIELD}} = ${JSON.stringify(eventId)}`,
      maxRecords: "2",
    });

    return readCall(await this.airtable.listRecords(PROSPECT_CALLS_TABLE_ID, query));
  }

  async saveCall(call: ProspectCall) {
    const result = await this.airtable.upsertRecord(PROSPECT_CALLS_TABLE_ID, EVENT_ID_FIELD, {
      [EVENT_ID_FIELD]: call.eventId,
      Prospect: [call.prospectId],
      "Starts At": call.startsAt,
      Name: call.name,
      Email: call.email,
      Note: call.note,
    });

    if (result.status === "rejected") {
      return false;
    }

    const saved = readCall(result.data);

    if (
      saved?.eventId !== call.eventId ||
      saved.prospectId !== call.prospectId ||
      saved.startsAt !== call.startsAt ||
      saved.name !== call.name ||
      saved.email !== call.email ||
      saved.note !== call.note
    ) {
      throw new Error("Airtable did not confirm the call that was submitted.");
    }

    return true;
  }
}

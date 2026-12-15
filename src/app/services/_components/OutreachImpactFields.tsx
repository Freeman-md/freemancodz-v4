import { CalendarDays, Clock3, Timer, UsersRound, type LucideIcon } from "lucide-react";
import { useId } from "react";
import {
  readImpactInput,
  type OutreachImpactInput,
  type OutreachImpactInputs,
} from "./outreach-impact";

export type OutreachImpactEditor = {
  inputs: OutreachImpactInputs;
  onInputChange: (input: OutreachImpactInput, value: string) => void;
};

const fields: Record<
  OutreachImpactInput,
  {
    label: string;
    accessibleLabel?: string;
    icon: LucideIcon;
    inputMode: "decimal" | "numeric";
    prefix?: string;
    suffix?: string;
  }
> = {
  weeklyProspects: {
    label: "Prospects per week",
    icon: UsersRound,
    inputMode: "numeric",
  },
  manualMinutes: {
    label: "By hand per prospect",
    accessibleLabel: "By hand per prospect, in minutes",
    icon: Timer,
    inputMode: "decimal",
    suffix: "min",
  },
  assistedMinutes: {
    label: "With system per prospect",
    accessibleLabel: "With system per prospect, in minutes",
    icon: Timer,
    inputMode: "decimal",
    suffix: "min",
  },
  hourlyRate: {
    label: "Hourly rate",
    accessibleLabel: "Hourly rate in pounds",
    icon: Clock3,
    inputMode: "decimal",
    prefix: "£",
    suffix: "/ hr",
  },
  workingWeeks: {
    label: "Working weeks",
    accessibleLabel: "Working weeks per year",
    icon: CalendarDays,
    inputMode: "numeric",
    suffix: "/ year",
  },
};

function inputHint(input: OutreachImpactInput, value: string) {
  if (!value.trim()) {
    return "Enter a value.";
  }

  if (input === "workingWeeks") {
    return "Enter a whole number from 0 to 52.";
  }

  return input === "weeklyProspects"
    ? "Enter a whole number of 0 or more."
    : "Enter 0 or a positive number.";
}

export function OutreachImpactFields({
  activeFields,
  inputs,
  onInputChange,
  onFocus,
}: OutreachImpactEditor & {
  activeFields: readonly OutreachImpactInput[];
  onFocus?: () => void;
}) {
  const fieldId = useId();

  return (
    <fieldset
      className="outreach-impact-fields"
      data-field-count={activeFields.length}
      onFocus={onFocus}
    >
      <legend className="sr-only">Your outreach inputs</legend>
      {activeFields.map((input) => {
        const { label, accessibleLabel, icon: Icon, inputMode, prefix, suffix } = fields[input];

        const value = inputs[input];

        const invalid = readImpactInput(input, value) === null;

        const id = `${fieldId}-${input}`;

        return (
          <div className="outreach-impact-field" key={input}>
            <label htmlFor={id} className="outreach-impact-label">
              <Icon size={14} aria-hidden="true" />
              {label}
            </label>
            <div className="outreach-impact-entry" data-invalid={invalid || undefined}>
              {prefix && <span aria-hidden="true">{prefix}</span>}
              <input
                id={id}
                type="text"
                inputMode={inputMode}
                value={value}
                onChange={(event) => onInputChange(input, event.currentTarget.value)}
                aria-label={accessibleLabel}
                aria-invalid={invalid || undefined}
                aria-describedby={invalid ? `${id}-hint` : undefined}
              />
              {suffix && <span aria-hidden="true">{suffix}</span>}
            </div>
            {invalid && (
              <p className="outreach-impact-hint" id={`${id}-hint`}>
                {inputHint(input, value)}
              </p>
            )}
          </div>
        );
      })}
    </fieldset>
  );
}

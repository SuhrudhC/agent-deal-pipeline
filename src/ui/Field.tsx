"use client";

import { useId, type ReactNode } from "react";

interface FieldProps {
  label: string;
  problem?: string | undefined;
  hint?: string | undefined;
  children: (props: { id: string; "aria-invalid": boolean; "aria-describedby": string | undefined }) => ReactNode;
}

export function Field({ label, problem, hint, children }: FieldProps) {
  const id = useId();
  const message = problem ?? hint;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({
        id,
        "aria-invalid": Boolean(problem),
        "aria-describedby": message ? `${id}-help` : undefined,
      })}
      {message && (
        <p id={`${id}-help`} className={problem ? "problem" : "hint"}>
          {message}
        </p>
      )}
    </div>
  );
}

export function FormProblem({ problems, shown = [] }: { problems: Record<string, string>; shown?: string[] }) {
  const rest = Object.entries(problems).filter(([field]) => !shown.includes(field));
  if (rest.length === 0) return null;
  return (
    <p className="problem" role="alert">
      {rest.map(([, message]) => message).join(" ")}
    </p>
  );
}

/** "$312,000", "312000", "312k" or "1.2m" to a number. Undefined when empty or not a price. */
export function readPrice(text: string): number | undefined {
  const [, figures, unit] = text.toLowerCase().replace(/[$,\s]/g, "").match(/^(\d+(?:\.\d+)?)([km])?$/) ?? [];
  const amount = Math.round(Number(figures) * (unit === "k" ? 1_000 : unit === "m" ? 1_000_000 : 1));
  return amount > 0 ? amount : undefined;
}

/** What to say when someone typed something that is not a price. */
export const priceProblem = (text: string): string | undefined =>
  text.trim() && readPrice(text) === undefined ? "Use figures, like 150000 or 150k." : undefined;

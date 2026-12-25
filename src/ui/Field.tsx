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

/** "$312,000" or "312000" to a number. Undefined when empty or not a price. */
export function readPrice(text: string): number | undefined {
  const amount = Math.round(Number(text.replace(/[$,\s]/g, "")));
  return Number.isFinite(amount) && amount > 0 ? amount : undefined;
}

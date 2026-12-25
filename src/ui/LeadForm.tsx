"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { createLead } from "@/server/actions";
import { Field, FormProblem, readPrice } from "./Field";

export function LeadForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const attempt = useRef<string | null>(null);

  if (!open) {
    return (
      <button className="button" onClick={() => setOpen(true)}>
        Add a lead
      </button>
    );
  }
  const submit = (form: FormData) =>
    start(async () => {
      attempt.current ??= crypto.randomUUID();
      const text = (name: string) => String(form.get(name) ?? "");
      try {
        const result = await createLead({
          actionId: attempt.current,
          seller: text("seller"),
          phone: text("phone"),
          address: text("address"),
          askingPrice: readPrice(text("askingPrice")) ?? 0,
        });
        if (!result.ok) return setProblems(result.problems);
        attempt.current = null;
        setOpen(false);
        setProblems({});
        router.push(`/deal/${result.id}`);
      } catch {
        setProblems({ form: "Not saved. Check your signal and try again." });
      }
    });

  const fields = [
    { name: "seller", label: "Seller", type: "text", autoComplete: "off" },
    { name: "phone", label: "Phone", type: "tel", autoComplete: "off" },
    { name: "address", label: "Address", type: "text", autoComplete: "off" },
    { name: "askingPrice", label: "Asking price, if known", type: "text", inputMode: "numeric" as const },
  ];
  return (
    <form
      className="lead-form"
      onSubmit={(event) => {
        event.preventDefault();
        submit(new FormData(event.currentTarget));
      }}
    >
      <h2>Add a lead</h2>
      {fields.map(({ name, label, ...input }) => (
        <Field key={name} label={label} problem={problems[name]}>
          {(props) => <input {...props} {...input} name={name} />}
        </Field>
      ))}
      <FormProblem problems={problems} shown={fields.map((field) => field.name)} />
      <div className="actions">
        <button className="button primary" disabled={pending}>
          {pending ? "Adding" : "Add lead"}
        </button>
        <button type="button" className="link" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}

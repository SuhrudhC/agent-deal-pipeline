"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

export function OpenButton({ children, main = false }: { children: ReactNode; main?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button className={`button large ${main ? "primary" : ""}`} disabled={pending}>
      {pending ? "Setting up your copy" : children}
    </button>
  );
}

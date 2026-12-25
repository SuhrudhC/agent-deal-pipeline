"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

export function OpenButton({ children }: { children: ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button className="button primary large" disabled={pending}>
      {pending ? "Setting up your copy" : children}
    </button>
  );
}

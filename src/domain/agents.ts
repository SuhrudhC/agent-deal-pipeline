export const AGENTS = {
  daniel: "Daniel",
  marcus: "Marcus",
  elena: "Elena",
} as const;

export type AgentId = keyof typeof AGENTS;

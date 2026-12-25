export const AGENTS = {
  daniel: "Daniel",
  marcus: "Marcus",
  elena: "Elena",
} as const;

export type AgentId = keyof typeof AGENTS;

/** The demo has one agent you can be. The others are there for Priya to compare. */
export const DEMO_AGENT: AgentId = "daniel";

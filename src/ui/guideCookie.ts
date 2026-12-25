import type { Actor } from "@/domain/events";

/** Read by the page, so a guide that was closed never flashes open. */
export const guideCookie = (role: Actor) => `guide_${role}`;

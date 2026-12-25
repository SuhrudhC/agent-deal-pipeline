import { addDays, type Day } from "./calendar";
import type { DealFacts } from "./deal";
import { effectiveEvents, replay, type Actor, type DealAction, type DealEvent } from "./events";
import { isLive } from "./stages";
import { moveProblems, nextStepProblem } from "./transitions";

/** Field name to message, ready to show next to the field. Empty means the action is allowed. */
export type Problems = Record<string, string>;

const MAX_KEEP_DAYS = 5;

/** Whether someone may do this to a deal right now, and if not, why not. */
export function actionProblems(
  events: readonly DealEvent[],
  action: DealAction,
  actor: Actor,
  today: Day,
): Problems {
  const deal = replay(events);
  if (action.type === "undone") return undoProblems(events, action.target, actor);
  if (actor === "manager") return managerProblems(deal, action);

  switch (action.type) {
    case "moved":
      return moveProblems(deal, action, today);
    case "noted":
      return action.text.trim() ? {} : { text: "Write something first." };
    case "question_asked":
      return { form: "Only a manager can ask a question." };
    case "question_answered":
      if (deal.openQuestion === null) return { form: "There is no open question." };
      return action.text.trim() ? {} : { text: "Write an answer first." };
  }

  if (!isLive(deal.stage)) return { form: "This deal has ended. Reopen it first." };
  switch (action.type) {
    case "touched":
      return touchProblems(deal, action, today);
    case "next_step_set": {
      const problem = nextStepProblem(deal, action.nextStep, today);
      return problem ? { nextStep: problem } : {};
    }
    case "offer_revised":
      return action.offerPrice > 0 ? {} : { offerPrice: "Enter our offer." };
    case "kept":
      return keepProblems(action, today);
    case "closing_changed":
    case "contract_item_set":
      return contractProblems(deal, action, today);
  }
}

function touchProblems(
  deal: DealFacts,
  action: Extract<DealAction, { type: "touched" }>,
  today: Day,
): Problems {
  const spoke = action.outcome !== "no_answer";
  const waitedSinceContact = spoke ? false : deal.waitedSinceContact;
  const problem = nextStepProblem({ ...deal, waitedSinceContact }, action.nextStep, today);
  return problem ? { nextStep: problem } : {};
}

function keepProblems(action: Extract<DealAction, { type: "kept" }>, today: Day): Problems {
  const problems: Problems = {};
  if (!action.reason.trim()) problems.reason = "Say why it is worth keeping.";
  if (action.until <= today) problems.until = "Pick a later date.";
  else if (action.until > addDays(today, MAX_KEEP_DAYS)) problems.until = "5 more days at most.";
  return problems;
}

function contractProblems(
  deal: DealFacts,
  action: Extract<DealAction, { type: "closing_changed" | "contract_item_set" }>,
  today: Day,
): Problems {
  if (deal.stage !== "under_contract") return { form: "This deal is not under contract." };
  if (action.type === "contract_item_set") return {};
  const problems: Problems = {};
  if (action.closingOn < today) problems.closingOn = "Closing cannot be in the past.";
  if (!action.reason.trim()) problems.reason = "Say why closing moved.";
  return problems;
}

function managerProblems(deal: DealFacts, action: DealAction): Problems {
  if (action.type !== "question_asked") return { form: "Managers can ask, not change deals." };
  if (deal.openQuestion !== null) return { form: "There is already an open question." };
  return action.text.trim() ? {} : { text: "Write a question first." };
}

function undoProblems(events: readonly DealEvent[], target: number, actor: Actor): Problems {
  const latest = effectiveEvents(events).at(-1);
  if (!latest || latest.seq !== target) return { form: "Only the latest action can be undone." };
  if (latest.type === "created") return { form: "There is nothing to undo." };
  if (latest.actor !== actor) return { form: "Only the person who did it can undo it." };
  return {};
}

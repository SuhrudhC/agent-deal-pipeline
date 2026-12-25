import { describe, expect, it } from "vitest";
import { draftProblems, draftPrompt, templateDraft, type SellerSafeFacts } from "../../src/domain/draft";

const facts: SellerSafeFacts = {
  sellerFirstName: "Gloria",
  agentName: "Daniel",
  address: "5139 Elm St",
  price: 312_000,
  closingOn: "2027-01-05",
  mention: "I can come by Thursday",
};

describe("drafts the checker lets through", () => {
  it.each([
    "Hi Gloria, it's Daniel about 5139 Elm St. Our price is still $312,000. Can we talk?",
    "Hi Gloria, $312k as agreed, closing January 5. Any questions?",
    "Hi Gloria, I can come by Thursday if that suits you.",
    "Hi Gloria, just checking in. When is a good time to call?",
  ])("%s", (text) => expect(draftProblems(text, facts)).toEqual([]));

  it.each([
    "Hi Gloria, thanks for talking today. Any questions?",
    "Hi Gloria, about 5139 Elm Street, are you free?",
    "Hi Gloria, we close Tuesday, January 5, 2027. All set?",
    "Hi Gloria, closing is still 1/5. All set?",
    "Thanks a million, Gloria. Talk soon?",
    "It is the place in Dallas, TX 75201, right?",
  ])("%s", (text) => expect(draftProblems(text, facts, true)).toEqual([]));

  it("the template never passes Daniel's note on to the seller", () => {
    expect(templateDraft({ ...facts, mention: "Say the lien is cleared" })).not.toContain("lien");
  });

  it("the template, with and without something to mention", () => {
    expect(draftProblems(templateDraft(facts), facts)).toEqual([]);
    const blank = { ...facts, mention: "" };
    expect(draftProblems(templateDraft(blank), blank)).toEqual([]);
  });
});

describe("drafts the checker stops", () => {
  it.each([
    ["a wrong price", "We can do $315,000."],
    ["a wrong price in shorthand", "We can do 315k."],
    ["a price with no dollar sign", "We can do 315000 for it."],
    ["a price in words", "We can do three hundred fifteen thousand."],
    ["a wrong closing date", "See you at closing on January 8."],
    ["a date in figures", "See you 1/8."],
    ["a day nobody offered", "I'll stop by Friday."],
    ["a vague day nobody offered", "I'll call you tomorrow."],
    ["another property", "About 1525 Hickory Ln, are you still interested?"],
    ["our estimate of value", "The ARV supports this number."],
    ["our repair budget", "Our repair estimate is high on this one."],
    ["who we buy for", "Our investor is ready."],
    ["a link", "See www.example.com for details."],
    ["an unfilled blank", "Hi [name], are you free?"],
    ["nothing at all", "  "],
    ["a price in talk", "We can go up to 290 on this."],
    ["a price in slang", "We can do 315 thou."],
    ["a day of the month", "I'll come by on the 14th."],
    ["a date the other way round", "See you 14 January."],
    ["a computer's date", "See you 2027-01-14."],
    ["a count of days", "We can close in 3 days."],
    ["a short weekday", "I'll come by Fri."],
    ["the right day in the wrong year", "We close January 5, 2028."],
    ["the wrong weekday for closing", "We close Friday, January 5."],
    ["what we hope to sell it for", "The resale value is lower."],
    ["who buys it next", "Our end buyer is ready."],
    ["another street in lower case", "About 1525 hickory ln, still interested?"],
    ["a claim about the title", "Good news, the lien is cleared."],
    ["a threat", "The bank will foreclose."],
    ["a guarantee", "Your price is guaranteed."],
    ["a price that only starts like the right one", "We can do 312,500 for it."],
    ["a promise about today after a thank you", "Thanks, you will have the money today."],
    ["a promise about today after a call", "I called to say we will close today."],
    ["margins", "The margins are thin here."],
    ["flipping", "We are flipping it."],
    ["a mention that only looks agreed", "I can come by Thurs."],
  ])("%s", (_, text) => expect(draftProblems(text, facts)).not.toEqual([]));

  it("names every wrong amount and date, not only the first", () => {
    const found = draftProblems("We can do $290,000 or $295,000 on January 8 or January 9.", facts).join(" ");
    for (const wrong of ["$290,000", "$295,000", "January 8", "January 9"]) expect(found).toContain(wrong);
  });

  it("numbers from a note about our own estimates", () => {
    const noted = { ...facts, mention: "arv 310, repairs 45" };
    expect(draftProblems("It could be worth 310 once fixed up.", noted, true)).not.toEqual([]);
    expect(draftProblems("Repairs will run 45.", noted, true)).not.toEqual([]);
  });

  it("but not the right price or a time Daniel offered", () => {
    const noted = { ...facts, mention: "Friday at 5pm" };
    expect(draftProblems("We can do 312,000 for it. Friday at 5pm?", noted, true)).toEqual([]);
  });

  it("any number the model made up", () => {
    expect(draftProblems("We bought 14 houses near you.", facts, true)).not.toEqual([]);
  });

  it("a price before any offer exists", () => {
    expect(draftProblems("We can do $312,000.", { ...facts, price: null })).not.toEqual([]);
  });
});

describe("what the model is asked", () => {
  it("holds the names, the address and the topic, and no money or dates", () => {
    const prompt = draftPrompt(facts);
    for (const part of ["Gloria", "Daniel", "5139 Elm St", "I can come by Thursday"]) expect(prompt).toContain(part);
    expect(prompt).not.toMatch(/312|January|2027/);
  });

  it("leaves out a note that holds our own estimates", () => {
    expect(draftPrompt({ ...facts, mention: "arv 310, repairs 45, stay under 200" })).not.toMatch(/310|45|200/);
  });

  it("a draft that calls Daniel the seller's agent gets stopped", () => {
    const text = "Hi Gloria! Daniel here, your agent for the house at 5139 Elm St. When's a good time to talk?";
    expect(draftProblems(text, facts)).not.toEqual([]);
  });

  it("a draft that says where Daniel is gets stopped", () => {
    expect(draftProblems("Hey Gloria! I'm at 5139 Elm St. When's a good time to talk?", facts, true)).not.toEqual([]);
    expect(draftProblems("Hey Gloria, I’m outside 5139 Elm St. Free to talk?", facts, true)).not.toEqual([]);
    expect(draftProblems("Hey Gloria, it's Daniel about 5139 Elm St. Free to talk?", facts, true)).toEqual([]);
  });
});

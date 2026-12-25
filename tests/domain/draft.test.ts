import { describe, expect, it } from "vitest";
import { draftProblems, templateDraft, type SellerSafeFacts } from "../../src/domain/draft";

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
  ])("%s", (_, text) => expect(draftProblems(text, facts)).not.toEqual([]));

  it("a price before any offer exists", () => {
    expect(draftProblems("We can do $312,000.", { ...facts, price: null })).not.toEqual([]);
  });
});

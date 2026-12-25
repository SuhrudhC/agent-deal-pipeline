import {
  item,
  move,
  next,
  noAnswer,
  note,
  priyaAsks,
  push,
  reached,
  theyCalled,
  waitUntil,
  type Line,
} from "./story";

export interface Story {
  propertyId: string;
  seller: string;
  /** Days ago the lead came in, as a negative number. */
  started: number;
  lines: Line[];
}

/** Daniel's deals. One per property in data/properties.json. Every person here is invented. */
export const DANIEL: Story[] = [
  // Under contract: the five properties the seed data marks Pending.
  {
    propertyId: "P009",
    seller: "Gloria Whitfield",
    started: -34,
    lines: [
      reached(-33, "call", next(-30, "Walk the townhouse"), "Moving to be near her daughter in Tulsa."),
      move(-30, "evaluating", { next: next(-27, "Send our offer") }),
      reached(-30, "visit", next(-27, "Send our offer"), "Roof is newer than listed. Kitchen is original."),
      move(-27, "offer_out", { offerPrice: 301000, next: next(-25, "Call for her answer") }),
      reached(-25, "call", next(-22, "Call back with a new number"), "Wants 315. Will move fast for a sure close."),
      move(-25, "negotiating", { next: next(-22, "Call back with a new number") }),
      reached(-18, "call", next(-14, "Sign the contract"), "Settled at 312 if she can stay through the holidays."),
      move(-14, "under_contract", { agreedPrice: 312000, closing: 1, next: next(-11, "Confirm earnest money") }),
      item(-11, "earnest_money", -11, true),
      item(-7, "inspection_end", -7, true),
      item(-4, "title_clear", -4, true),
      item(-4, "buyer_confirmed", -4, true),
      reached(-1, "call", next(1, "Meet Gloria at the title office"), "Movers booked. She has the wire details from title."),
    ],
  },
  {
    propertyId: "P012",
    seller: "Raymond Tuttle",
    started: -31,
    lines: [
      reached(-30, "call", next(-27, "Walk the house"), "Inherited it with two sisters. All three want out."),
      move(-27, "evaluating", { next: next(-24, "Send our offer") }),
      move(-22, "offer_out", { offerPrice: 238000, next: next(-20, "Call for an answer") }),
      reached(-20, "call", next(-14, "Get all three signatures"), "He is fine with it. Sisters are reading it."),
      move(-12, "under_contract", { agreedPrice: 241000, closing: 10, next: next(-9, "Send deposit receipt") }),
      item(-9, "earnest_money", -9, true),
      item(-8, "title_clear", -2, false),
      item(-5, "inspection_end", -5, true),
      reached(-3, "call", next(1, "Chase the title office"), "Title found an old contractor lien. He thought it was paid in 2019."),
      note(-3, "Title needs the lien release before they will clear it."),
    ],
  },
  {
    propertyId: "P022",
    seller: "Denise Okafor",
    started: -24,
    lines: [
      reached(-24, "call", next(-21, "Walk the house"), "Tired of being a landlord. Tenant left in the fall."),
      move(-21, "evaluating", { next: next(-19, "Send our offer") }),
      move(-19, "offer_out", { offerPrice: 86000, next: next(-17, "Call for an answer") }),
      reached(-14, "call", next(-10, "Sign the contract"), "Yes at 88."),
      move(-10, "under_contract", { agreedPrice: 88000, closing: 3, next: next(-7, "Confirm earnest money") }),
      item(-7, "earnest_money", -7, true),
      item(-3, "inspection_end", -3, true),
      item(-2, "title_clear", -2, true),
      item(-2, "buyer_confirmed", -2, true),
      reached(-1, "text", next(2, "Confirm the closing time"), "Keys are with the neighbor."),
    ],
  },
  {
    propertyId: "P025",
    seller: "Walter Brandt",
    started: -26,
    lines: [
      reached(-25, "call", next(-21, "Walk the townhouse"), "Retiring to Arizona. No rush, wants it simple."),
      move(-21, "evaluating", { next: next(-18, "Send our offer") }),
      move(-17, "offer_out", { offerPrice: 198000, next: next(-15, "Call for an answer") }),
      reached(-15, "call", next(-12, "Send comparable sales"), "Countered at 212."),
      move(-15, "negotiating", { next: next(-12, "Send comparable sales") }),
      reached(-7, "visit", next(-4, "Sign the contract"), "Agreed on 205 at his kitchen table."),
      move(-4, "under_contract", { agreedPrice: 205000, closing: 16, next: next(-1, "Confirm earnest money") }),
      item(-1, "earnest_money", -1, true),
      reached(-1, "call", next(4, "Confirm the inspection is done"), "Inspector has the gate code."),
    ],
  },
  {
    propertyId: "P028",
    seller: "Yolanda Pierce",
    started: -19,
    lines: [
      reached(-19, "call", next(-16, "Walk the house"), "Foundation has settled at the back. She knows."),
      move(-16, "evaluating", { next: next(-13, "Get a foundation quote") }),
      note(-13, "Foundation quote came in at $9,500. Within our repair estimate."),
      move(-11, "offer_out", { offerPrice: 93000, next: next(-9, "Call for an answer") }),
      reached(-6, "call", next(-2, "Sign the contract"), "Accepted 95. Asked to rent it back for a month."),
      move(-2, "under_contract", { agreedPrice: 95000, closing: 24, next: next(-1, "Confirm earnest money") }),
      item(-1, "earnest_money", 1, true),
      reached(-1, "call", next(4, "Send the rent-back terms"), "Happy. Wants the rent-back in writing."),
    ],
  },

  // Negotiating
  {
    propertyId: "P003",
    seller: "Curtis Hale",
    started: -22,
    lines: [
      reached(-21, "call", next(-18, "Walk the townhouse"), "Job starts in Denver next month."),
      move(-18, "evaluating", { next: next(-15, "Send our offer") }),
      move(-13, "offer_out", { offerPrice: 305000, next: next(-11, "Call for an answer") }),
      reached(-8, "call", next(-5, "Rework the number"), "Says another buyer is at 320."),
      move(-8, "negotiating", { next: next(-5, "Rework the number") }),
      reached(-1, "call", next(1, "Send our final number"), "Prefers us if we can close before he moves."),
      priyaAsks(-1, "Can we go to 315 on this one, or are we done at 305?"),
    ],
  },
  {
    propertyId: "P007",
    seller: "Marlene Duarte",
    started: -20,
    lines: [
      reached(-19, "call", next(-16, "Walk the house"), "Divorce. Both have to agree."),
      move(-16, "evaluating", { next: next(-12, "Send our offer") }),
      move(-11, "offer_out", { offerPrice: 268000, next: next(-9, "Call for an answer") }),
      reached(-6, "call", next(-3, "Talk to her lawyer"), "She is ready. He wants 280."),
      move(-6, "negotiating", { next: next(-3, "Talk to her lawyer") }),
      reached(-1, "call", waitUntil(2, "Hear back from both of them"), "They are deciding together this week."),
    ],
  },
  {
    propertyId: "P017",
    seller: "Terrence Boyd",
    started: -25,
    lines: [
      reached(-24, "call", next(-21, "Walk the duplex"), "Both units vacant. Paying two mortgages."),
      move(-20, "evaluating", { next: next(-17, "Send our offer") }),
      move(-15, "offer_out", { offerPrice: 149000, next: next(-13, "Call for an answer") }),
      reached(-9, "call", next(-6, "Send repair breakdown"), "Thinks our repair number is high."),
      move(-9, "negotiating", { next: next(-6, "Send repair breakdown") }),
      push(-7, next(1, "Send repair breakdown")),
    ],
  },
  {
    propertyId: "P027",
    seller: "Angela Moss",
    started: -17,
    lines: [
      reached(-16, "call", next(-14, "Walk the townhouse"), "Bought another place. Carrying both."),
      move(-14, "evaluating", { next: next(-11, "Send our offer") }),
      move(-10, "offer_out", { offerPrice: 244000, next: next(-8, "Call for an answer") }),
      reached(-4, "call", next(-1, "Meet at the house"), "Wants 255 but likes that we take it as it is."),
      move(-4, "negotiating", { next: next(-1, "Meet at the house") }),
      reached(-1, "visit", next(1, "Send the revised offer"), "Close. She will take 250 with a quick close."),
    ],
  },
  {
    propertyId: "P030",
    seller: "Howard Lindqvist",
    started: -21,
    lines: [
      reached(-20, "call", next(-17, "Walk the house"), "Big house, kids are gone."),
      move(-17, "evaluating", { next: next(-14, "Send our offer") }),
      move(-12, "offer_out", { offerPrice: 291000, next: next(-10, "Call for an answer") }),
      reached(-8, "call", next(-6, "Call with a new number"), "Not at 291. Did not say no."),
      move(-8, "negotiating", { next: next(-6, "Call with a new number") }),
      push(-6, next(-4, "Call with a new number")),
      push(-4, next(-2, "Call with a new number")),
      push(-2, next(1, "Call with a new number")),
    ],
  },

  // Offer out
  {
    propertyId: "P001",
    seller: "Beverly Sandoval",
    started: -9,
    lines: [
      reached(-9, "call", next(-6, "Walk the house"), "Her mother's house. Wants it gone by spring."),
      move(-6, "evaluating", { next: next(-3, "Send our offer") }),
      reached(-3, "call", next(-2, "Send our offer"), "Asked for the number in writing."),
      move(-2, "offer_out", { offerPrice: 142000, next: next(0, "Call for her answer") }),
      reached(-1, "text", next(0, "Call for her answer"), "Got it, reading it tonight."),
    ],
  },
  {
    propertyId: "P004",
    seller: "Isaac Romero",
    started: -13,
    lines: [
      reached(-12, "call", next(-9, "Walk the house"), "Behind on payments. Sale date is set for next month."),
      move(-9, "evaluating", { next: next(-6, "Send our offer") }),
      reached(-5, "visit", next(-4, "Send our offer"), "Showed me the bank letter. He needs this done."),
      move(-4, "offer_out", { offerPrice: 131000, next: next(-2, "Call for his answer") }),
    ],
  },
  {
    propertyId: "P011",
    seller: "Priscilla Nguyen",
    started: -12,
    lines: [
      reached(-11, "call", next(-8, "Walk the house"), "Rental. Wants to be out before taxes are due."),
      move(-8, "evaluating", { next: next(-5, "Send our offer") }),
      move(-3, "offer_out", { offerPrice: 171000, next: next(-1, "Call for an answer") }),
      reached(-1, "call", next(2, "Call after she talks to her accountant"), "Likes it. Checking the tax side."),
    ],
  },
  {
    propertyId: "P019",
    seller: "Franklin Abbott",
    started: -29,
    lines: [
      reached(-28, "call", next(-24, "Walk the house"), "Listed it himself for two months."),
      move(-24, "evaluating", { next: next(-20, "Send our offer") }),
      move(-16, "offer_out", { offerPrice: 372000, next: next(-14, "Call for an answer") }),
      reached(-11, "call", next(-7, "Call again"), "Thinking."),
      reached(-6, "call", next(-1, "Call again"), "Still thinking. Friendly."),
      reached(-1, "call", next(2, "Call again"), "Wants to see what January brings."),
    ],
  },
  {
    propertyId: "P024",
    seller: "Loretta Simms",
    started: -11,
    lines: [
      reached(-10, "call", next(-7, "Walk the duplex"), "One tenant, month to month."),
      move(-7, "evaluating", { next: next(-4, "Send our offer") }),
      move(-3, "offer_out", { offerPrice: 84000, next: next(-1, "Call for an answer") }),
      reached(-1, "call", next(0, "Send the lease terms"), "Asked what happens to her tenant."),
    ],
  },

  // Evaluating
  {
    propertyId: "P002",
    seller: "Nathan Colby",
    started: -8,
    lines: [
      reached(-8, "call", next(-5, "Walk the house"), "Water damage in the back bedroom."),
      move(-5, "evaluating", { next: next(-2, "Get a plumber's quote") }),
      reached(-1, "call", next(1, "Finish the repair estimate"), "Plumber was there. Sending photos."),
    ],
  },
  {
    propertyId: "P013",
    seller: "Ernestine Fowler",
    started: -10,
    lines: [
      reached(-9, "call", next(-6, "Walk the house"), "Moving in with her son."),
      move(-6, "evaluating", { next: next(-3, "Send our offer") }),
      reached(-4, "visit", next(-3, "Send our offer"), "Clean house. Old wiring."),
    ],
  },
  {
    propertyId: "P020",
    seller: "Dwight Kessler",
    started: -7,
    lines: [
      reached(-6, "call", next(-3, "Walk the townhouse"), "Relocating for work in February."),
      move(-3, "evaluating", { next: next(1, "Check the HOA fees") }),
      reached(-1, "call", next(1, "Check the HOA fees"), "HOA has a special assessment coming."),
    ],
  },
  {
    propertyId: "P026",
    seller: "Sylvia Marchetti",
    started: -18,
    lines: [
      reached(-17, "call", next(-14, "Walk the duplex"), "Husband passed. In no hurry."),
      move(-12, "evaluating", { next: next(-9, "Finish the repair estimate") }),
      reached(-12, "visit", next(-9, "Finish the repair estimate"), "Lovely. Take care with this one."),
      push(-9, next(2, "Finish the repair estimate")),
    ],
  },

  // Leads: the properties the seed data marks New.
  {
    propertyId: "P005",
    seller: "Omar Haddad",
    started: -3,
    lines: [
      noAnswer(-3, "call", next(-1, "Try again after work")),
      reached(-1, "call", next(2, "Walk the house"), "Works nights. Call after four."),
    ],
  },
  {
    propertyId: "P006",
    seller: "Christine Valdez",
    started: -4,
    lines: [
      reached(-4, "call", next(-1, "Call with a walkthrough time")),
      reached(-1, "text", next(3, "Walk the house"), "Works for her. Dog in the yard."),
    ],
  },
  {
    propertyId: "P008",
    seller: "Leonard Pruitt",
    started: -5,
    lines: [
      theyCalled(-5, "call", next(-2, "Call back with questions"), "Saw our sign."),
      reached(-1, "call", waitUntil(3, "Hear back after he talks to his wife"), "Talking it over at home."),
    ],
  },
  {
    propertyId: "P015",
    seller: "Bernice Talley",
    started: -2,
    lines: [
      noAnswer(-2, "call", next(-1, "Try again")),
      theyCalled(-1, "call", next(2, "Walk the house"), "Called back. Wants an offer before she lists."),
    ],
  },
  { propertyId: "P018", seller: "Victor Amaya", started: 0, lines: [] },
  { propertyId: "P021", seller: "Joanne Pickett", started: -1, lines: [] },
  {
    propertyId: "P023",
    seller: "Reggie Stokes",
    started: -7,
    lines: [
      reached(-7, "call", next(-5, "Set up a walkthrough"), "Sounded interested."),
      noAnswer(-5, "call", next(-3, "Text him")),
      noAnswer(-3, "text", next(-1, "Call at lunch")),
      noAnswer(-1, "call", next(1, "Try the evening")),
    ],
  },
  {
    propertyId: "P029",
    seller: "Adele Fontaine",
    started: -3,
    lines: [
      reached(-2, "call", next(1, "Walk the duplex"), "Out of state. Her cousin has the keys."),
    ],
  },

  // Fell apart
  {
    propertyId: "P010",
    seller: "Clyde Jennings",
    started: -28,
    lines: [
      reached(-27, "call", next(-23, "Walk the house"), "Firm on his price."),
      move(-23, "evaluating", { next: next(-19, "Run the numbers") }),
      note(-19, "At asking, repairs put us about $22,000 over the estimated value."),
      move(-18, "fell_apart", { fellApartReason: "numbers" }),
    ],
  },
  {
    propertyId: "P014",
    seller: "Hattie Monroe",
    started: -24,
    lines: [
      reached(-23, "call", next(-19, "Walk the duplex"), "Would come down a little, not a lot."),
      move(-19, "evaluating", { next: next(-15, "Run the numbers") }),
      note(-15, "About $24,000 over the estimated value at asking."),
      move(-14, "fell_apart", { fellApartReason: "numbers", checkBack: 21 }),
    ],
  },
  {
    propertyId: "P016",
    seller: "Samuel Ortega",
    started: -40,
    lines: [
      reached(-39, "call", next(-35, "Walk the house"), "Wants to wait until his lease is up."),
      move(-35, "evaluating", { next: next(-31, "Send our offer") }),
      move(-30, "offer_out", { offerPrice: 118000, next: next(-28, "Call for an answer") }),
      reached(-28, "call", next(-26, "Close this out"), "Not now. Said to try him around the end of the year."),
      move(-26, "fell_apart", { fellApartReason: "seller_changed_mind", checkBack: 0 }),
    ],
  },
];

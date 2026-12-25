---
name: Slipmat
description: Five green strips in the dark. Deals slide down them with silence, and paper slides over them to work on.
colors:
  deep: "#04110c"
  chalk: "#effaec"
  chalk-muted: "#b3cdbd"
  paper: "#eef4ec"
  card: "#ffffff"
  ink: "#0d2a1f"
  muted: "#46604f"
  green: "#1c6e4c"
  green-light: "#2c8a62"
  green-dark: "#17543b"
  green-pale: "#d8e8da"
  limit-yellow: "#ffc21a"
  yellow-soft: "#fff0c2"
  late-red: "#b3211a"
  red-soft: "#fde6e2"
  yellow-hover: "#ffd257"
  yellow-dark: "#d99a00"
  light: "#ffd866"
  cork: "#d79a5d"
  cork-dark: "#6d3f1f"
  shade-top: "#1c7a54"
  shade-low: "#0a3626"
  strip-foot: "#0d3324"
typography:
  display:
    fontFamily: "Host Grotesk, sans-serif"
    fontSize: "clamp(3.25rem, 15vw, 7rem)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.04em"
  page:
    fontSize: "clamp(2.5rem, 4.3vw, 4.5rem)"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "-0.04em"
  body:
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  small:
    fontSize: "0.9375rem"
  lead:
    fontSize: "1.125rem"
  title:
    fontSize: "1.25rem"
    fontWeight: 600
rounded:
  tiny: "2px"
  small: "3px"
  strip: "4px"
  bar: "5px"
  slot: "6px"
  inner: "7px"
  control: "8px"
  group: "10px"
  pill: "12px"
  card: "14px"
  bubble: "18px"
  phone-sheet: "20px"
  hold: "24px"
  sheet: "28px"
components:
  button-primary:
    backgroundColor: "{colors.limit-yellow}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "44px"
  sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
---

## Overview

Two layers. Behind, a dark 3D scene that shows the idea: five strips, one per stage, with every deal sliding down them as silence grows. In front, light paper to read and work on. The front page moves between the two. The app keeps them side by side.

The scene is a chart first. A house's place is data and is never moved for looks.

The grammar comes from Cerebrium (ribbons, press and hold, sheets over a scene) and Oryzo (a ruled mat and cork). Nothing of theirs is reused.

## The one gesture

Press and hold means **nobody calls**. Days pass and houses slide. Letting go is the phone call: light runs up the strips and the houses climb. It means the same thing on the front page and in the app, where it becomes a forecast with a date and a count. A button does it too, by touch or by keyboard.

Past the line means exactly what the list means by quiet. A booked next step doubles the limit, and a seller who asked for time stops the clock.

## Colors

Green is the scene and the paper's tint. Yellow means "act here": the limit line, what has reached it, and the main button. Only one main button per view. Red is only for a contract date that has passed. Neither is ever the only signal, because words say it too.

## Typography

Host Grotesk does everything. Large and light on the front page, medium in the app. The headline is the answer, not a page title: "15 deals need you."

## Layout

From 1000px the sheet takes the left 54% and the scene the rest, and the camera composes for the space that is left. Below that, one column with the scene as a picture after the list. The list always comes first.

## Motion

Motion explains something or answers someone. Rows slide to their new place, a rescued house hops and climbs, the scene points at the row being read. The front page may perform: words fill in as you scroll, the camera walks through how to read the picture, small demos loop while they are on screen. With reduced motion, cameras cut, loops show their last frame and nothing travels.

## Components

- **First deal:** a white card, already open, ready to act on.
- **Row:** icon, reason in words, who, one button that names the job. Opens in place.
- **Action tabs:** everything that can be done to a deal, one job at a time.
- **Guide:** three steps, shown until closed, then one link away.
- **Saved notice:** takes the place of the row that left, holds Undo, receives focus, and shows a small house climbing when somebody was reached.
- **Lit deals:** when a page is about some deals, such as the stuck ones or a search, their houses stay lit and the rest go dark. Pointing at a row or a house lights the other.

## Do's and Don'ts

- Do say what is wrong and what to do in the same place.
- Do keep small text on paper, or over the scene's shaded side.
- Don't add a second accent colour.
- Don't render frames when nothing moves.

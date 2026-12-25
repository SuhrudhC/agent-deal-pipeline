---
name: Slipmat
description: A photographed desk where silence moves a deal toward the edge.
colors:
  night: "#150d08"
  cream: "#ffeed8"
  muted: "#d3bfa6"
  panel: "rgb(26 16 10 / 0.8)"
  line: "rgb(255 238 214 / 0.2)"
  edge: "rgb(255 238 214 / 0.5)"
  field: "rgb(12 7 4 / 0.6)"
  limit-yellow: "#ffc02e"
  late-text: "#ff9280"
  late-fill: "#c3241b"
typography:
  display:
    fontFamily: "Schibsted Grotesk, sans-serif"
    fontSize: "clamp(2.75rem, 7.6vw, 10rem)"
    fontWeight: 600
    lineHeight: 0.92
    letterSpacing: "-0.035em"
  body:
    fontFamily: "Schibsted Grotesk, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  small:
    fontSize: "0.9375rem"
  lead:
    fontSize: "1.125rem"
  title:
    fontSize: "1.25rem"
    fontWeight: 700
  wordmark:
    fontSize: "1.5rem"
    fontWeight: 700
  number:
    fontFamily: "DM Mono, monospace"
    fontSize: "0.8125rem"
    fontWeight: 500
rounded:
  control: "8px"
  glass: "14px"
  panel: "18px"
components:
  button-primary:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.night}"
    rounded: "{rounded.control}"
    height: "44px"
  panel:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.cream}"
    rounded: "{rounded.panel}"
    padding: "1.5rem"
---

## Overview

One desk, photographed from different angles. Every page is the same scene with the camera moved, and the interface floats over it. Modelled on Oryzo by Lusion: its light, scale of type and confidence. Nothing of theirs is reused.

The scene is a chart first. A house's place on the mat is data and is never moved for looks.

## Colors

The scene supplies the colour: oak, cork and a green mat. The interface stays cream on near-black brown so it never competes. Yellow means one thing, the silence limit and what has reached it. Red is only for a contract date that has passed. Neither is ever the only signal: words say it too.

## Typography

One grotesk does everything, in five steps below the headline: 0.8125, 0.9375, 1, 1.125 and 1.25rem. The wordmark is 1.5rem. Landing type scales with the window. The headline is the answer, not a page title: "15 deals need you." It is set as large as the window allows and overlaps the mat. The mono is for figures only.

## Layout

From 1000px: headline across the top, one panel of 420 to 540px on the left, the desk in the rest. The camera composes its shot for the space the panel leaves. Below 1000px: one column over a still photo of the desk, and the live desk as a picture after the list. The list always comes first.

## Elevation & Depth

Depth comes from the scene: one patterned key light, contact shade, soft focus away from the subject. Interface surfaces use blur over the scene and no drop shadows.

## Shapes

8px controls, 14px glass on the landing page, 18px panels. Dashed lines separate sections, solid lines separate rows.

## Components

- **Row:** icon, reason in words, who, one button that names what fixes it. Opens in place.
- **Saved notice:** cream, takes the place of the row that left, holds Undo, receives focus.
- **House name:** always shown for a deal past its limit, on hover or focus for the rest.
- **Camera:** overhead for Daniel, low and turned for the team, close for one deal. It flies between them, and cuts when reduced motion is on.

## Do's and Don'ts

- Do keep tools and other decoration off the five lanes.
- Do put small text on a panel or glass. Only display type and the landing page's lead text go straight on the scene, over a pool of shade.
- Don't add a second accent colour.
- Don't render frames when nothing moves.

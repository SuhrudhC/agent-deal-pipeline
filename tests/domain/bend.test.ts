import { describe, expect, it } from "vitest";
import { CURL, bendable, onStrip } from "@/scene/bend";
import { STRIP, slideOf } from "@/scene/placement";

describe("the bent strips", () => {
  it("puts more silence lower down and closer, all the way to the end", () => {
    const places = [0, 0.5, 1, 1.5, 2].map((used) => onStrip(slideOf(used), 0, CURL));
    for (const [index, place] of places.slice(1).entries()) {
      expect(place.y).toBeLessThan(places[index]!.y);
      expect(place.z).toBeGreaterThan(places[index]!.z);
    }
  });

  it("lies flat when it is not curled", () => {
    expect(onStrip(3, 0.2, 0)).toEqual({ y: 0.2, z: 3, angle: 0 });
  });

  it("keeps every point of the bent bar on the curve", () => {
    const { geometry } = bendable(STRIP.width, STRIP.thickness, 0.05);
    const { array } = geometry.getAttribute("position");
    const radius = 1 / CURL;
    for (let at = 0; at < array.length; at += 3) {
      const fromCentre = Math.hypot(array[at + 1]! + radius, array[at + 2]!);
      expect(fromCentre).toBeLessThanOrEqual(radius + 1e-4);
      expect(fromCentre).toBeGreaterThanOrEqual(radius - STRIP.thickness - 1e-4);
    }
  });
});

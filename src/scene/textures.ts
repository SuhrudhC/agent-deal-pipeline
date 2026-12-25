import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from "three";
import { STRIP, slideOf } from "./placement";

const PER_UNIT = 190;
const CHALK = "232 246 226";

function canvas(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const element = document.createElement("canvas");
  element.width = Math.round(width);
  element.height = Math.round(height);
  const ctx = element.getContext("2d");
  if (ctx) paint(ctx);
  const texture = new CanvasTexture(element);
  texture.anisotropy = 12;
  return texture;
}

/** Same specks every visit, so the strips do not reshuffle on reload. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** The printed face of one strip of cutting mat. Its yellow band is the limit on quiet days. */
export function stripPrint(name: string | null, fontFamily: string, lane: number): Texture {
  const y = (s: number) => (s - STRIP.start) * PER_UNIT;
  const texture = canvas(STRIP.width * PER_UNIT, y(STRIP.end), (ctx) => {
    const { width: w, height: h } = ctx.canvas;
    const random = seeded(7 + lane);
    ctx.fillStyle = "#1a6a4b";
    ctx.fillRect(0, 0, w, h);
    for (let speck = 0; speck < 16000; speck++) {
      ctx.fillStyle = random() > 0.5 ? "rgb(255 255 255 / 0.03)" : "rgb(0 0 0 / 0.05)";
      ctx.fillRect(random() * w, random() * h, 3, 3);
    }
    const line = (x1: number, y1: number, x2: number, y2: number, size: number, alpha: number) => {
      ctx.strokeStyle = `rgb(${CHALK} / ${alpha})`;
      ctx.lineWidth = size;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };
    const step = (y(slideOf(1)) - y(slideOf(0))) / 10;
    for (let column = 1; column < 5; column++) line((w * column) / 5, 0, (w * column) / 5, h, 2, 0.13);
    for (let at = y(slideOf(0)) % step; at < h; at += step) line(0, at, w, at, 2, 0.13);
    line(0, y(slideOf(0)), w, y(slideOf(0)), 5, 0.6);
    for (let cut = 0; cut < 26; cut++) {
      const at = [random() * w, random() * h] as const;
      const reach = 40 + random() * 260;
      const angle = random() * Math.PI;
      line(at[0], at[1], at[0] + Math.cos(angle) * reach, at[1] + Math.sin(angle) * reach, 1.5, 0.04 + random() * 0.08);
    }

    ctx.fillStyle = `rgb(${CHALK} / 0.95)`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `600 60px ${fontFamily}`;
    if (name) ctx.fillText(name, w / 2, y(slideOf(0) - 0.72), w - 24);

    // The band starts exactly where the limit is used up.
    const band = y(slideOf(1)) + (STRIP.houseDepth / 2) * PER_UNIT;
    ctx.fillStyle = "#ffc21a";
    ctx.fillRect(0, band, w, 0.36 * PER_UNIT);
    ctx.fillStyle = "#0b2419";
    ctx.font = `700 46px ${fontFamily}`;
    ctx.fillText("Limit", w / 2, band + 0.19 * PER_UNIT);
  });
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Fine leather-like grain, so light breaks up across a strip. */
export function matGrain(): Texture {
  const texture = canvas(512, 512, (ctx) => {
    const random = seeded(99);
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, 512, 512);
    for (let bump = 0; bump < 9000; bump++) {
      const shade = Math.floor(90 + random() * 90);
      ctx.fillStyle = `rgb(${shade} ${shade} ${shade} / 0.5)`;
      ctx.beginPath();
      ctx.ellipse(random() * 512, random() * 512, 1.5 + random() * 3, 1 + random() * 2, random() * 3, 0, 7);
      ctx.fill();
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(1.4, 13);
  return texture;
}

import { CanvasTexture, SRGBColorSpace, type Texture } from "three";
import { LIVE_STAGES, STAGE_LABEL } from "@/domain/stages";
import { TABLE, depthOf, laneCentre, limitEdge } from "./placement";

const PER_UNIT = 190;
const CHALK = "#f3f7ec";
const YELLOW = "#ffc62e";

function canvas(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const element = document.createElement("canvas");
  element.width = Math.round(width);
  element.height = Math.round(height);
  const ctx = element.getContext("2d");
  if (ctx) paint(ctx);
  const texture = new CanvasTexture(element);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Same specks every visit, so the table does not reshuffle on reload. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** The printed face of the mat: lanes, a ruler of the silence limit, and the limit itself. */
export function matTexture(fonts: { text: string; number: string }): Texture {
  const width = TABLE.matRight - TABLE.matLeft;
  const height = limitEdge - TABLE.matTop;
  const x = (at: number) => (at - TABLE.matLeft) * PER_UNIT;
  const y = (at: number) => (at - TABLE.matTop) * PER_UNIT;
  return canvas(width * PER_UNIT, height * PER_UNIT, (ctx) => {
    const { width: w, height: h } = ctx.canvas;
    ctx.fillStyle = "#1c6044";
    ctx.fillRect(0, 0, w, h);
    const random = seeded(7);
    for (let speck = 0; speck < 26000; speck++) {
      ctx.fillStyle = random() > 0.5 ? "rgb(255 255 255 / 0.035)" : "rgb(0 0 0 / 0.06)";
      ctx.fillRect(random() * w, random() * h, 2, 2);
    }
    const line = (x1: number, y1: number, x2: number, y2: number, size: number, colour: string) => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = size;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };
    const left = x(laneCentre(0) - TABLE.laneWidth / 2);
    const right = x(laneCentre(4) + TABLE.laneWidth / 2);
    for (let column = 0; column <= 20; column++) {
      const at = left + ((right - left) * column) / 20;
      const lane = column % 4 === 0;
      line(at, y(depthOf(0)), at, h, lane ? 5 : 2, lane ? "rgb(157 184 163 / 0.95)" : "rgb(157 184 163 / 0.3)");
    }
    ctx.textBaseline = "middle";
    /** Printed a little tall, because the camera sees the mat at a slant. */
    const print = (text: string, atX: number, atY: number, maxWidth?: number) => {
      ctx.save();
      ctx.translate(atX, atY);
      ctx.scale(1, 1.3);
      ctx.fillText(text, 0, 0, maxWidth);
      ctx.restore();
    };
    for (let tenth = 0; tenth <= 10; tenth++) {
      const at = y(depthOf(tenth / 10));
      const major = tenth % 5 === 0;
      line(left - (major ? 40 : 22), at, right, at, major ? 4 : 2, major ? "rgb(157 184 163 / 0.9)" : "rgb(157 184 163 / 0.3)");
      ctx.fillStyle = CHALK;
      ctx.font = `500 ${major ? 36 : 28}px ${fonts.number}`;
      ctx.textAlign = "right";
      if (tenth === 9) continue;
      print(major ? `${tenth * 10}%` : `${tenth * 10}`, left - 48, tenth === 10 ? at - 52 : at);
    }
    ctx.fillStyle = CHALK;
    ctx.textAlign = "left";
    ctx.font = `800 54px ${fonts.text}`;
    LIVE_STAGES.forEach((stage, index) => {
      print(STAGE_LABEL[stage], x(laneCentre(index) - TABLE.laneWidth / 2) + 8, y(TABLE.zeroAt) - 128, TABLE.laneWidth * PER_UNIT - 24);
    });
    ctx.fillStyle = YELLOW;
    ctx.fillRect(0, h - 26, w, 26);
  });
}

export function woodTexture(): Texture {
  return canvas(2048, 2048, (ctx) => {
    const { width: w, height: h } = ctx.canvas;
    ctx.fillStyle = "#87592f";
    ctx.fillRect(0, 0, w, h);
    const random = seeded(23);
    for (let grain = 0; grain < 900; grain++) {
      const dark = random() > 0.45;
      ctx.strokeStyle = dark ? `rgb(58 30 12 / ${0.03 + random() * 0.1})` : `rgb(214 156 96 / ${0.03 + random() * 0.08})`;
      ctx.lineWidth = 1 + random() * 5;
      const at = random() * h;
      const drift = (random() - 0.5) * 60;
      const start = random() * w - w / 2;
      ctx.beginPath();
      ctx.moveTo(start, at);
      ctx.bezierCurveTo(start + w * 0.3, at + drift, start + w * 0.6, at - drift, start + w * (0.6 + random()), at + drift / 2);
      ctx.stroke();
    }
  });
}

export function corkTexture(): Texture {
  return canvas(256, 256, (ctx) => {
    ctx.fillStyle = "#d9a066";
    ctx.fillRect(0, 0, 256, 256);
    const random = seeded(41);
    const tones = ["#b97a42", "#c98d52", "#e8b980", "#8f5a2e", "#efc793"];
    for (let speck = 0; speck < 1500; speck++) {
      ctx.fillStyle = tones[Math.floor(random() * tones.length)]!;
      ctx.beginPath();
      ctx.ellipse(random() * 256, random() * 256, 1 + random() * 3.4, 1 + random() * 2.2, random() * 3, 0, 7);
      ctx.fill();
    }
  });
}

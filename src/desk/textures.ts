import { CanvasTexture, SRGBColorSpace, type Texture } from "three";
import { LIVE_STAGES, STAGE_LABEL } from "@/domain/stages";
import { MAT, TABLE, depthOf, laneCentre, limitEdge } from "./placement";

export interface Fonts {
  text: string;
  number: string;
}

const PER_UNIT = 250;
const CHALK = "244 236 214";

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

/** Same specks every visit, so the desk does not reshuffle on reload. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** The printed face of a cutting mat. Its ruler counts how much of the silence limit is used. */
export function matPrint(fonts: Fonts): Texture {
  const x = (at: number) => (at - MAT.left) * PER_UNIT;
  const y = (at: number) => (at - MAT.top) * PER_UNIT;
  const texture = canvas(x(MAT.right), y(limitEdge), (ctx) => {
    const { width: w, height: h } = ctx.canvas;
    const random = seeded(7);
    ctx.fillStyle = "#2c4f43";
    ctx.fillRect(0, 0, w, h);
    for (let speck = 0; speck < 60000; speck++) {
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

    // Lanes and ruler.
    const left = x(laneCentre(0) - TABLE.laneWidth / 2);
    const right = x(laneCentre(LIVE_STAGES.length - 1) + TABLE.laneWidth / 2);
    const start = y(depthOf(0));
    const step = (y(depthOf(1)) - start) / 10;
    const cell = (right - left) / 20;
    const top = start - step * 6;
    const far = Math.floor((w - 190 - right) / cell);
    for (let column = 0; column <= 20 + far; column++) {
      const at = left + cell * column;
      const lane = column <= 20 && column % 4 === 0;
      line(at, top, at, h - 46, lane ? 7 : 2.5, lane ? 0.62 : 0.2);
      for (let tick = 1; tick < 5; tick++) line(at + (cell * tick) / 5, top, at + (cell * tick) / 5, top - 14, 2, 0.4);
    }
    for (let row = -6; row <= 9; row++) {
      const at = start + step * row;
      const major = row === 0 || row === 5;
      line(left, at, right + cell * far, at, major ? 7 : 2.5, major ? 0.62 : 0.2);
      for (let tick = 0; tick < 5; tick++) line(left - 16, at + (step * tick) / 5, left, at + (step * tick) / 5, 2, 0.4);
    }
    ctx.textBaseline = "middle";
    ctx.fillStyle = `rgb(${CHALK} / 0.92)`;
    ctx.textAlign = "right";
    for (let row = 0; row <= 9; row++) {
      const major = row % 5 === 0;
      ctx.font = `500 ${major ? 54 : 40}px ${fonts.number}`;
      const used = major ? `${row * 10}%` : `${row * 10}`;
      ctx.textAlign = "right";
      ctx.fillText(used, left - 34, start + step * row);
      ctx.textAlign = "left";
      ctx.fillText(used, right + cell * far + 26, start + step * row);
    }
    ctx.textAlign = "left";
    ctx.font = `700 74px ${fonts.text}`;
    LIVE_STAGES.forEach((stage, index) => {
      const at = x(laneCentre(index) - TABLE.laneWidth / 2) + 18;
      ctx.fillText(STAGE_LABEL[stage], at, start - step * 2.5, TABLE.laneWidth * PER_UNIT - 36);
    });

    ctx.save();
    ctx.translate(left - 190, start + step * 5);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.font = `600 46px ${fonts.text}`;
    ctx.fillText("Share of the quiet limit used", 0, 0);
    ctx.restore();

    // Old knife marks, which every used mat has.
    for (let cut = 0; cut < 46; cut++) {
      const at = [random() * w, random() * h] as const;
      const reach = 60 + random() * 420;
      const angle = random() * Math.PI;
      line(at[0], at[1], at[0] + Math.cos(angle) * reach, at[1] + Math.sin(angle) * reach, 1.5, 0.05 + random() * 0.09);
    }

    // The limit.
    ctx.fillStyle = "#f2b32c";
    ctx.fillRect(0, h - 34, w, 34);
  });
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Fine leather-like grain for the mat, so light breaks up across it. */
export function matGrain(): Texture {
  return canvas(512, 512, (ctx) => {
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
}

/** Sun through a window with leaves outside it. Projected by the key light. */
export function windowLight(): Texture {
  const texture = canvas(1024, 1024, (ctx) => {
    const random = seeded(5);
    ctx.fillStyle = "#8b7c6e";
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.filter = "blur(16px)";
    ctx.fillStyle = "#fff6e6";
    for (const [px, py] of [[60, 40], [540, 40], [60, 540], [540, 540]] as const) ctx.fillRect(px, py, 424, 444);
    ctx.filter = "blur(11px)";
    for (let leaf = 0; leaf < 95; leaf++) {
      const branch = random();
      const px = 1024 * (0.52 + branch * 0.5) + (random() - 0.5) * 260;
      const py = 1024 * (branch * 0.7) + (random() - 0.5) * 300;
      ctx.fillStyle = `rgb(122 106 88 / ${0.3 + random() * 0.4})`;
      ctx.beginPath();
      ctx.ellipse(px, py, 18 + random() * 46, 8 + random() * 15, random() * 6, 0, 7);
      ctx.fill();
    }
    // A few loose leaves everywhere else, so no part of the desk is evenly lit.
    for (let leaf = 0; leaf < 46; leaf++) {
      ctx.fillStyle = `rgb(122 106 88 / ${0.1 + random() * 0.18})`;
      ctx.beginPath();
      ctx.ellipse(random() * 1024, random() * 1024, 22 + random() * 40, 8 + random() * 14, random() * 6, 0, 7);
      ctx.fill();
    }
  });
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

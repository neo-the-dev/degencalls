import { createCanvas } from "@napi-rs/canvas";
import { compactUsd, gainPercent, multiplier } from "./format";

function neonText(context: any, text: string, x: number, y: number, size: number) {
  context.save();
  context.font = `bold ${size}px Arial`;
  context.textAlign = "left";
  context.textBaseline = "top";
  context.shadowColor = "#23d8ff";
  context.shadowBlur = 24;
  context.fillStyle = "#9ef0ff";
  context.fillText(text, x, y);
  context.restore();
}

export async function createAthCard(input: {
  tokenName: string;
  symbol: string;
  calledMarketCap: number;
  athMarketCap: number;
  calledAtLabel: string;
  reportAtLabel: string;
}): Promise<Uint8Array> {
  const canvas = createCanvas(1600, 900);
  const ctx = canvas.getContext("2d") as any;
  const gain = gainPercent(input.calledMarketCap, input.athMarketCap);
  const multiple = multiplier(input.calledMarketCap, input.athMarketCap);

  const background = ctx.createLinearGradient(0, 0, 1600, 900);
  background.addColorStop(0, "#021021");
  background.addColorStop(0.55, "#062d63");
  background.addColorStop(1, "#020816");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 1600, 900);

  for (let i = 0; i < 12; i += 1) {
    ctx.strokeStyle = i % 2 === 0 ? "rgba(45, 194, 255, 0.18)" : "rgba(45, 194, 255, 0.08)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 70 * i + 40);
    ctx.lineTo(1600, 50 * i + 10);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(59, 232, 255, 0.4)";
  ctx.lineWidth = 4;
  ctx.strokeRect(54, 54, 1492, 792);
  ctx.fillStyle = "rgba(8, 24, 52, 0.72)";
  ctx.fillRect(90, 90, 1420, 720);

  neonText(ctx, "DEGEN", 120, 110, 150);
  neonText(ctx, "STUDIOS", 120, 255, 118);

  ctx.font = "bold 54px Arial";
  ctx.fillStyle = "#ffffff";
  ctx.fillText("ATH REPORT", 980, 128);

  ctx.font = "bold 70px Arial";
  ctx.fillStyle = "#9ef0ff";
  ctx.fillText(`${input.tokenName} ($${input.symbol})`, 120, 430);

  ctx.fillStyle = "#0fdd66";
  ctx.fillRect(120, 520, 1360, 170);

  ctx.font = "bold 76px Arial";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.fillText(`GAIN +${gain.toFixed(0)}% | ${multiple.toFixed(2)}x`, 800, 570);

  ctx.font = "bold 42px Arial";
  ctx.fillText(`${compactUsd(input.calledMarketCap)} -> ${compactUsd(input.athMarketCap)}`, 800, 650);

  ctx.textAlign = "left";
  ctx.font = "32px Arial";
  ctx.fillStyle = "#d8f8ff";
  ctx.fillText(`Called: ${input.calledAtLabel}`, 120, 745);
  ctx.fillText(`Report: ${input.reportAtLabel}`, 120, 790);

  return canvas.encode("png");
}

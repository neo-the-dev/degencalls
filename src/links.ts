import { config } from "./config";

function applyTemplate(template: string, address: string): string {
  return template.replaceAll("{address}", encodeURIComponent(address));
}

export function buildTerminalLink(address: string): string {
  return applyTemplate(config.terminalUrlTemplate, address);
}

export function buildGmgnLink(address: string): string {
  return applyTemplate(config.gmgnUrlTemplate, address);
}

export function buildAxiomLink(address: string): string {
  return applyTemplate(config.axiomUrlTemplate, address);
}

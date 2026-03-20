export function compactUsd(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "n/a";
  }

  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) {
    return `$${(value / 1_000_000_000).toFixed(2)}B`;
  }
  if (abs >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}M`;
  }
  if (abs >= 1_000) {
    return `$${(value / 1_000).toFixed(2)}K`;
  }
  if (abs >= 1) {
    return `$${value.toFixed(2)}`;
  }

  return `$${value.toPrecision(3)}`;
}

export function formatPercent(value: number | null | undefined, fractionDigits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "n/a";
  }

  return `${value.toFixed(fractionDigits)}%`;
}

export function shortAddress(value: string, start = 8, end = 8): string {
  if (value.length <= start + end + 3) {
    return value;
  }

  return `${value.slice(0, start)}...${value.slice(-end)}`;
}

export function gainPercent(entry: number, current: number): number {
  if (!entry || !Number.isFinite(entry)) {
    return 0;
  }

  return ((current - entry) / entry) * 100;
}

export function multiplier(entry: number, current: number): number {
  if (!entry || !Number.isFinite(entry)) {
    return 0;
  }

  return current / entry;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function asNumber(input: unknown): number | null {
  if (typeof input === "number" && Number.isFinite(input)) {
    return input;
  }
  if (typeof input === "string") {
    const value = Number(input);
    return Number.isFinite(value) ? value : null;
  }

  return null;
}

export function asBoolean(input: unknown): boolean | null {
  if (typeof input === "boolean") {
    return input;
  }
  if (typeof input === "string") {
    if (input.toLowerCase() === "true") {
      return true;
    }
    if (input.toLowerCase() === "false") {
      return false;
    }
  }

  return null;
}

export function ageMinutes(fromMs: number | null, nowMs = Date.now()): number | null {
  if (!fromMs) {
    return null;
  }

  return (nowMs - fromMs) / 60_000;
}

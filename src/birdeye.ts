import { config } from "./config";
import { asBoolean, asNumber } from "./format";
import { TokenListing, TokenMeta, TokenOverview, TokenSecurity } from "./types";

const API_BASE = "https://public-api.birdeye.so";

async function birdeyeFetch<T>(pathname: string, params: Record<string, string | number | undefined>): Promise<T> {
  const url = new URL(`${API_BASE}${pathname}`);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined) {
      url.searchParams.set(key, String(value));
    }
  });

  const response = await fetch(url, {
    headers: {
      accept: "application/json",
      "x-chain": "solana",
      "X-API-KEY": config.birdeyeApiKey,
    },
  });

  if (!response.ok) {
    throw new Error(`Birdeye request failed for ${pathname}: ${response.status} ${response.statusText}`);
  }

  return (await response.json()) as T;
}

function getRecord(input: unknown): Record<string, unknown> {
  return typeof input === "object" && input !== null ? (input as Record<string, unknown>) : {};
}

function firstDefinedNumber(...values: unknown[]): number {
  for (const value of values) {
    const parsed = asNumber(value);
    if (parsed !== null) {
      return parsed;
    }
  }

  return 0;
}

function firstDefinedBoolean(...values: unknown[]): boolean | null {
  for (const value of values) {
    const parsed = asBoolean(value);
    if (parsed !== null) {
      return parsed;
    }
  }

  return null;
}

export async function fetchNewListings(limit: number): Promise<TokenListing[]> {
  const payload = await birdeyeFetch<{ data?: { items?: unknown[]; tokens?: unknown[] } }>(
    "/defi/v2/tokens/new_listing",
    { limit },
  );

  const items = payload.data?.items ?? payload.data?.tokens ?? [];
  return items
    .map((item) => {
      const record = getRecord(item);
      return {
        address: String(record.address ?? ""),
        name: typeof record.name === "string" ? record.name : undefined,
        symbol: typeof record.symbol === "string" ? record.symbol : undefined,
        liquidity: firstDefinedNumber(record.liquidity),
        liquidityAddedAt: asNumber(record.liquidityAddedAt) ?? undefined,
      };
    })
    .filter((item) => item.address.length > 0);
}

export async function fetchTokenMeta(address: string): Promise<TokenMeta> {
  const payload = await birdeyeFetch<{ data?: unknown }>("/defi/v3/token/meta-data/single", { address });
  const data = getRecord(payload.data);
  const extensions = getRecord(data.extensions);

  return {
    address,
    name: String(data.name ?? data.symbol ?? address),
    symbol: String(data.symbol ?? "UNKNOWN"),
    logoUri:
      typeof data.logo_uri === "string" ? data.logo_uri : typeof data.logoURI === "string" ? data.logoURI : null,
    description: typeof data.description === "string" ? data.description : null,
    website:
      typeof extensions.website === "string"
        ? extensions.website
        : typeof data.website === "string"
          ? data.website
          : null,
    twitter:
      typeof extensions.twitter === "string"
        ? extensions.twitter
        : typeof extensions.x === "string"
          ? extensions.x
          : null,
  };
}

export async function fetchTokenOverview(address: string): Promise<TokenOverview> {
  const payload = await birdeyeFetch<{ data?: unknown }>("/defi/token_overview", { address });
  const data = getRecord(payload.data);
  const tradeData = getRecord(data.trade_data);
  const trade30m = getRecord(tradeData["30m"]);
  const trade1h = getRecord(tradeData["1h"]);
  const uniqueWallet30m = getRecord(trade30m.unique_wallet);
  const creationTimeMs =
    asNumber(data.creation_time) ??
    asNumber(data.create_time) ??
    asNumber(data.first_mint_time) ??
    asNumber(data.liquidityAddedAt);

  const normalizedCreationTimeMs =
    creationTimeMs && creationTimeMs < 10_000_000_000 ? creationTimeMs * 1000 : creationTimeMs;

  return {
    address,
    marketCap: firstDefinedNumber(data.mc, data.market_cap, data.marketcap),
    liquidity: firstDefinedNumber(data.liquidity),
    price: firstDefinedNumber(data.price),
    volume30m: firstDefinedNumber(trade30m.volume, trade30m.volume_usd, trade30m.volumeUSD),
    volume1h: firstDefinedNumber(trade1h.volume, trade1h.volume_usd, trade1h.volumeUSD),
    volume24h: firstDefinedNumber(data.v24hUSD, data.volume24hUSD, data.volume_24h_usd),
    buys30m: firstDefinedNumber(trade30m.buy, trade30m.buy_count, trade30m.buys),
    sells30m: firstDefinedNumber(trade30m.sell, trade30m.sell_count, trade30m.sells),
    uniqueWallet30m: firstDefinedNumber(uniqueWallet30m.count, trade30m.unique_wallet_count, trade30m.uniqueWallets),
    fdv: firstDefinedNumber(data.fdv),
    priceChange30m: firstDefinedNumber(trade30m.price_change_percent, trade30m.priceChangePercent),
    creationTimeMs: normalizedCreationTimeMs ?? null,
  };
}

export async function fetchTokenSecurity(address: string): Promise<TokenSecurity> {
  const payload = await birdeyeFetch<{ data?: unknown }>("/defi/token_security", { address });
  const data = getRecord(payload.data);

  return {
    freezeAuthorityEnabled: firstDefinedBoolean(data.freeze_authority, data.freezeAuthority, data.freezable),
    mintAuthorityEnabled: firstDefinedBoolean(data.mint_authority, data.mintAuthority, data.mintable),
    mutableMetadata: firstDefinedBoolean(data.mutable_metadata, data.mutableInfo, data.mutable),
    honeypot: firstDefinedBoolean(data.is_honeypot, data.honeypot),
    transferFeeEnabled: firstDefinedBoolean(data.transfer_fee_enable, data.transferFeeEnable, data.transfer_fees),
    buyTax: asNumber(data.buy_tax),
    sellTax: asNumber(data.sell_tax),
    top10HoldersPercent: firstDefinedNumber(data.top10_holder_percent, data.top10HoldersPercent),
    ownerPercent: firstDefinedNumber(data.owner_balance_percentage, data.ownerPercent),
    creatorPercent: firstDefinedNumber(data.creator_balance_percentage, data.creatorPercent),
    updateAuthorityPercent: firstDefinedNumber(data.ua_balance_percentage, data.updateAuthorityPercent),
    liquidityLocked: firstDefinedBoolean(data.liquidity_locked, data.is_liquidity_locked),
    liquidityBurned: firstDefinedBoolean(data.liquidity_burned, data.is_liquidity_burned),
  };
}

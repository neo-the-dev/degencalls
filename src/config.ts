import dotenv from "dotenv";
import { CriteriaConfig } from "./types";

dotenv.config();

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function optionalNumber(name: string, fallback: number): number {
  const value = process.env[name];
  if (!value) {
    return fallback;
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new Error(`Invalid number for ${name}: ${value}`);
  }

  return parsed;
}

function optionalBoolean(name: string, fallback: boolean): boolean {
  const value = process.env[name];
  if (!value) {
    return fallback;
  }

  return value.toLowerCase() === "true";
}

function parseColor(input: string): number {
  return Number.parseInt(input.replace("#", ""), 16);
}

export const criteriaConfig: CriteriaConfig = {
  minLiquidityUsd: optionalNumber("SCAN_MIN_LIQUIDITY_USD", 20_000),
  maxLiquidityUsd: optionalNumber("SCAN_MAX_LIQUIDITY_USD", 250_000),
  minMarketCapUsd: optionalNumber("SCAN_MIN_MARKETCAP_USD", 80_000),
  maxMarketCapUsd: optionalNumber("SCAN_MAX_MARKETCAP_USD", 3_000_000),
  minVolume30mUsd: optionalNumber("SCAN_MIN_VOLUME_30M_USD", 35_000),
  minVolume1hUsd: optionalNumber("SCAN_MIN_VOLUME_1H_USD", 70_000),
  minBuys30m: optionalNumber("SCAN_MIN_BUYS_30M", 120),
  minSellBuyRatio: optionalNumber("SCAN_MIN_SELL_BUY_RATIO", 0.45),
  minUniqueWallets30m: optionalNumber("SCAN_MIN_UNIQUE_WALLETS_30M", 80),
  maxTop10HoldersPercent: optionalNumber("SCAN_MAX_TOP10_HOLDERS_PERCENT", 20),
  maxOwnerPercent: optionalNumber("SCAN_MAX_OWNER_PERCENT", 2),
  maxUpdateAuthorityPercent: optionalNumber("SCAN_MAX_UPDATE_AUTHORITY_PERCENT", 2),
  maxCreatorPercent: optionalNumber("SCAN_MAX_CREATOR_PERCENT", 2),
  minAgeMinutes: optionalNumber("SCAN_MIN_AGE_MINUTES", 3),
  maxAgeMinutes: optionalNumber("SCAN_MAX_AGE_MINUTES", 180),
  requireWebsite: optionalBoolean("SCAN_REQUIRE_WEBSITE", true),
  requireDescription: optionalBoolean("SCAN_REQUIRE_DESCRIPTION", true),
  requireLogo: optionalBoolean("SCAN_REQUIRE_LOGO", true),
};

export const config = {
  discordToken: required("DISCORD_TOKEN"),
  callsChannelId: required("DISCORD_CALLS_CHANNEL_ID"),
  athChannelId: required("DISCORD_ATH_CHANNEL_ID"),
  brandName: process.env.BOT_BRAND_NAME ?? "DegenStudios",
  accentColor: parseColor(process.env.BOT_ACCENT_COLOR ?? "#1fd2ff"),
  birdeyeApiKey: required("BIRDEYE_API_KEY"),
  birdeyeScanIntervalMs: optionalNumber("BIRDEYE_SCAN_INTERVAL_MS", 20_000),
  birdeyeNewListingLimit: optionalNumber("BIRDEYE_NEW_LISTING_LIMIT", 30),
  terminalUrlTemplate: process.env.TERMINAL_URL_TEMPLATE ?? "https://trade.padre.gg/?mint={address}",
  gmgnUrlTemplate: process.env.GMGN_URL_TEMPLATE ?? "https://gmgn.ai/sol/token/{address}",
  axiomUrlTemplate: process.env.AXIOM_URL_TEMPLATE ?? "https://axiom.trade/meme/{address}",
  scanEnablePolling: optionalBoolean("SCAN_ENABLE_POLLING", true),
  scanEnableWebsocket: optionalBoolean("SCAN_ENABLE_WEBSOCKET", false),
  athIntervalMinutes: optionalNumber("ATH_INTERVAL_MINUTES", 30),
  athPriceCheckIntervalMs: optionalNumber("ATH_PRICE_CHECK_INTERVAL_MS", 300_000),
  athPostOnlyOnNewHigh: optionalBoolean("ATH_POST_ONLY_ON_NEW_HIGH", true),
  databasePath: process.env.DATABASE_PATH ?? "data/degencalls.sqlite",
};

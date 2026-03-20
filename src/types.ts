export interface TokenListing {
  address: string;
  name?: string;
  symbol?: string;
  liquidity?: number;
  liquidityAddedAt?: number;
}

export interface TokenMeta {
  address: string;
  name: string;
  symbol: string;
  logoUri: string | null;
  description: string | null;
  website: string | null;
  twitter: string | null;
}

export interface TokenOverview {
  address: string;
  marketCap: number;
  liquidity: number;
  price: number;
  volume30m: number;
  volume1h: number;
  volume24h: number;
  buys30m: number;
  sells30m: number;
  uniqueWallet30m: number;
  fdv: number;
  priceChange30m: number;
  creationTimeMs: number | null;
}

export interface TokenSecurity {
  freezeAuthorityEnabled: boolean | null;
  mintAuthorityEnabled: boolean | null;
  mutableMetadata: boolean | null;
  honeypot: boolean | null;
  transferFeeEnabled: boolean | null;
  buyTax: number | null;
  sellTax: number | null;
  top10HoldersPercent: number | null;
  ownerPercent: number | null;
  creatorPercent: number | null;
  updateAuthorityPercent: number | null;
  liquidityLocked: boolean | null;
  liquidityBurned: boolean | null;
}

export interface TokenCallCandidate {
  address: string;
  meta: TokenMeta;
  overview: TokenOverview;
  security: TokenSecurity;
  score: number;
  reasons: string[];
}

export interface CriteriaConfig {
  minLiquidityUsd: number;
  maxLiquidityUsd: number;
  minMarketCapUsd: number;
  maxMarketCapUsd: number;
  minVolume30mUsd: number;
  minVolume1hUsd: number;
  minBuys30m: number;
  minSellBuyRatio: number;
  minUniqueWallets30m: number;
  maxTop10HoldersPercent: number;
  maxOwnerPercent: number;
  maxUpdateAuthorityPercent: number;
  maxCreatorPercent: number;
  minAgeMinutes: number;
  maxAgeMinutes: number;
  requireWebsite: boolean;
  requireDescription: boolean;
  requireLogo: boolean;
}

export interface CalledTokenRecord {
  address: string;
  symbol: string;
  name: string;
  calledAtMs: number;
  calledMarketCap: number;
  calledPrice: number;
  athMarketCap: number;
  athPrice: number;
  lastAthReportAtMs: number | null;
  lastReportedAthMarketCap: number | null;
  website: string | null;
  logoUri: string | null;
  description: string | null;
}

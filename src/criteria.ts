import { ageMinutes, clamp, formatPercent } from "./format";
import { CriteriaConfig, TokenCallCandidate } from "./types";

export interface CriteriaDecision {
  passed: boolean;
  score: number;
  reasons: string[];
  failedReasons: string[];
}

function must(condition: boolean, failure: string, failedReasons: string[]) {
  if (!condition) {
    failedReasons.push(failure);
  }
}

export function evaluateCandidate(candidate: TokenCallCandidate, config: CriteriaConfig): CriteriaDecision {
  const failedReasons: string[] = [];
  const reasons: string[] = [];
  const age = ageMinutes(candidate.overview.creationTimeMs);
  const sellBuyRatio =
    candidate.overview.buys30m > 0 ? candidate.overview.sells30m / candidate.overview.buys30m : 0;

  must(candidate.overview.liquidity >= config.minLiquidityUsd, "Liquidity too low", failedReasons);
  must(candidate.overview.liquidity <= config.maxLiquidityUsd, "Liquidity already too high for early-entry profile", failedReasons);
  must(candidate.overview.marketCap >= config.minMarketCapUsd, "Market cap below floor", failedReasons);
  must(candidate.overview.marketCap <= config.maxMarketCapUsd, "Market cap above max early-entry range", failedReasons);
  must(candidate.overview.volume30m >= config.minVolume30mUsd, "30m volume too weak", failedReasons);
  must(candidate.overview.volume1h >= config.minVolume1hUsd, "1h volume too weak", failedReasons);
  must(candidate.overview.buys30m >= config.minBuys30m, "Not enough 30m buy transactions", failedReasons);
  must(sellBuyRatio >= config.minSellBuyRatio, "Order flow too one-sided or thin", failedReasons);
  must(candidate.overview.uniqueWallet30m >= config.minUniqueWallets30m, "Not enough unique wallets", failedReasons);
  must((candidate.security.honeypot ?? false) === false, "Honeypot risk detected", failedReasons);
  must((candidate.security.freezeAuthorityEnabled ?? true) === false, "Freeze authority still enabled", failedReasons);
  must((candidate.security.mintAuthorityEnabled ?? true) === false, "Mint authority still enabled", failedReasons);
  must((candidate.security.transferFeeEnabled ?? false) === false, "Transfer fee / tax enabled", failedReasons);
  must((candidate.security.buyTax ?? 0) <= 0, "Buy tax must be zero", failedReasons);
  must((candidate.security.sellTax ?? 0) <= 0, "Sell tax must be zero", failedReasons);
  must((candidate.security.top10HoldersPercent ?? 100) <= config.maxTop10HoldersPercent, "Top 10 holders too concentrated", failedReasons);
  must((candidate.security.ownerPercent ?? 100) <= config.maxOwnerPercent, "Owner wallet concentration too high", failedReasons);
  must((candidate.security.updateAuthorityPercent ?? 100) <= config.maxUpdateAuthorityPercent, "Update authority concentration too high", failedReasons);
  must((candidate.security.creatorPercent ?? 100) <= config.maxCreatorPercent, "Creator wallet concentration too high", failedReasons);
  must((candidate.security.mutableMetadata ?? true) === false, "Metadata still mutable", failedReasons);
  must(config.requireWebsite ? Boolean(candidate.meta.website) : true, "Website missing", failedReasons);
  must(config.requireDescription ? Boolean(candidate.meta.description) : true, "Description missing", failedReasons);
  must(config.requireLogo ? Boolean(candidate.meta.logoUri) : true, "Logo missing", failedReasons);
  must(age !== null && age >= config.minAgeMinutes, "Token too fresh to trust yet", failedReasons);
  must(age !== null && age <= config.maxAgeMinutes, "Token no longer early enough", failedReasons);

  if ((candidate.security.liquidityLocked ?? false) || (candidate.security.liquidityBurned ?? false)) {
    reasons.push("Liquidity protection present");
  }

  reasons.push(`Liquidity ${candidate.overview.liquidity >= 50_000 ? "is strong" : "clears floor"}`);
  reasons.push(`30m volume ${candidate.overview.volume30m >= 100_000 ? "is surging" : "is healthy"}`);
  reasons.push("Unique-wallet count looks organic");
  reasons.push("Holder concentration looks acceptable");

  let score = 100;
  score -= clamp((candidate.security.top10HoldersPercent ?? 0) - 10, 0, 30);
  score -= clamp((candidate.security.ownerPercent ?? 0) * 5, 0, 15);
  score -= clamp((candidate.security.creatorPercent ?? 0) * 5, 0, 15);
  score -= clamp(Math.max(0, 70 - candidate.overview.uniqueWallet30m) / 2, 0, 15);
  score -= clamp(Math.max(0, config.minVolume30mUsd - candidate.overview.volume30m) / 5_000, 0, 10);
  score = clamp(score, 0, 100);

  if (age !== null) {
    reasons.push(`Age ${age.toFixed(0)}m`);
  }

  if (candidate.security.top10HoldersPercent !== null) {
    reasons.push(`Top 10 holders ${formatPercent(candidate.security.top10HoldersPercent)}`);
  }

  return {
    passed: failedReasons.length === 0,
    score,
    reasons,
    failedReasons,
  };
}

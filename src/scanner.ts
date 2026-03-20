import { TextChannel } from "discord.js";
import { fetchNewListings, fetchTokenMeta, fetchTokenOverview, fetchTokenSecurity } from "./birdeye";
import { config, criteriaConfig } from "./config";
import { evaluateCandidate } from "./criteria";
import { Database } from "./database";
import { buildAthMessage, buildCallMessage } from "./embeds";
import { birdeyeStream } from "./stream";
import { TokenCallCandidate, TokenListing } from "./types";

export class ScannerService {
  private pollTimer: NodeJS.Timeout | null = null;
  private athTimer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(
    private readonly db: Database,
    private readonly callsChannel: TextChannel,
    private readonly athChannel: TextChannel,
  ) {}

  async start() {
    if (config.scanEnablePolling) {
      await this.scanOnce();
      this.pollTimer = setInterval(() => {
        void this.scanOnce();
      }, config.birdeyeScanIntervalMs);
    }

    if (config.scanEnableWebsocket) {
      birdeyeStream((listing) => {
        void this.processListing(listing);
      });
    }

    this.athTimer = setInterval(() => {
      void this.runAthCycle();
    }, config.athPriceCheckIntervalMs);
  }

  private async scanOnce() {
    if (this.running) {
      return;
    }

    this.running = true;
    try {
      const listings = await fetchNewListings(config.birdeyeNewListingLimit);
      for (const listing of listings) {
        await this.processListing(listing);
      }
    } catch (error) {
      console.error("scanOnce failed", error);
    } finally {
      this.running = false;
    }
  }

  private async processListing(listing: TokenListing) {
    if (!listing.address || this.db.hasToken(listing.address) || this.db.alreadyScanned(listing.address)) {
      return;
    }

    try {
      const [meta, overview, security] = await Promise.all([
        fetchTokenMeta(listing.address),
        fetchTokenOverview(listing.address),
        fetchTokenSecurity(listing.address),
      ]);

      const candidate: TokenCallCandidate = {
        address: listing.address,
        meta,
        overview,
        security,
        score: 0,
        reasons: [],
      };

      const decision = evaluateCandidate(candidate, criteriaConfig);
      candidate.score = decision.score;
      candidate.reasons = decision.reasons;

      if (!decision.passed) {
        this.db.markScan(listing.address, "rejected", decision.failedReasons.join("; "));
        return;
      }

      this.db.insertCalledToken(candidate);
      this.db.markScan(listing.address, "called", `score=${decision.score}`);
      await this.callsChannel.send(await buildCallMessage(candidate));
      console.log(`Called ${candidate.meta.symbol} (${candidate.address}) with score ${candidate.score}`);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Unknown error";
      this.db.markScan(listing.address, "error", detail);
      console.error(`Failed to process listing ${listing.address}`, error);
    }
  }

  private async runAthCycle() {
    const tokens = this.db.listCalledTokens();
    const now = Date.now();
    const intervalMs = config.athIntervalMinutes * 60000;

    for (const token of tokens) {
      if (now - token.calledAtMs < intervalMs) {
        continue;
      }

      try {
        const latest = await fetchTokenOverview(token.address);
        this.db.updateAth(token.address, latest.marketCap, latest.price);

        const refreshed = this.db.listCalledTokens().find((item) => item.address === token.address);
        if (!refreshed) {
          continue;
        }

        const newHighExists =
          refreshed.lastReportedAthMarketCap === null ||
          refreshed.athMarketCap > (refreshed.lastReportedAthMarketCap ?? 0);

        const reportDueByCadence =
          refreshed.lastAthReportAtMs === null || now - refreshed.lastAthReportAtMs >= intervalMs;

        if (!reportDueByCadence) {
          continue;
        }

        if (config.athPostOnlyOnNewHigh && !newHighExists && refreshed.lastAthReportAtMs !== null) {
          continue;
        }

        await this.athChannel.send(await buildAthMessage(refreshed, now));
        this.db.markAthReported(refreshed.address, refreshed.athMarketCap);
      } catch (error) {
        console.error(`ATH cycle failed for ${token.address}`, error);
      }
    }
  }
}

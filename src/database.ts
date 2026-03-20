import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { config } from "./config";
import { CalledTokenRecord, TokenCallCandidate } from "./types";

function ensureParentDirectory(filePath: string) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

export class Database {
  private readonly db: DatabaseSync;

  constructor() {
    ensureParentDirectory(config.databasePath);
    this.db = new DatabaseSync(config.databasePath);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS called_tokens (
        address TEXT PRIMARY KEY,
        symbol TEXT NOT NULL,
        name TEXT NOT NULL,
        called_at_ms INTEGER NOT NULL,
        called_market_cap REAL NOT NULL,
        called_price REAL NOT NULL,
        ath_market_cap REAL NOT NULL,
        ath_price REAL NOT NULL,
        last_ath_report_at_ms INTEGER,
        last_reported_ath_market_cap REAL,
        website TEXT,
        logo_uri TEXT,
        description TEXT
      );

      CREATE TABLE IF NOT EXISTS scan_history (
        address TEXT PRIMARY KEY,
        scanned_at_ms INTEGER NOT NULL,
        status TEXT NOT NULL,
        detail TEXT
      );
    `);
  }

  hasToken(address: string): boolean {
    const row = this.db.prepare("SELECT 1 as ok FROM called_tokens WHERE address = ? LIMIT 1").get(address) as
      | { ok?: number }
      | undefined;
    return row?.ok === 1;
  }

  markScan(address: string, status: string, detail: string) {
    this.db
      .prepare(`
        INSERT INTO scan_history (address, scanned_at_ms, status, detail)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(address) DO UPDATE SET
          scanned_at_ms = excluded.scanned_at_ms,
          status = excluded.status,
          detail = excluded.detail
      `)
      .run(address, Date.now(), status, detail);
  }

  alreadyScanned(address: string): boolean {
    const row = this.db.prepare("SELECT 1 as ok FROM scan_history WHERE address = ? LIMIT 1").get(address) as
      | { ok?: number }
      | undefined;
    return row?.ok === 1;
  }

  insertCalledToken(candidate: TokenCallCandidate) {
    const now = Date.now();
    this.db
      .prepare(`
        INSERT INTO called_tokens (
          address, symbol, name, called_at_ms, called_market_cap, called_price,
          ath_market_cap, ath_price, last_ath_report_at_ms, last_reported_ath_market_cap,
          website, logo_uri, description
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?, ?)
      `)
      .run(
        candidate.address,
        candidate.meta.symbol,
        candidate.meta.name,
        now,
        candidate.overview.marketCap,
        candidate.overview.price,
        candidate.overview.marketCap,
        candidate.overview.price,
        candidate.meta.website,
        candidate.meta.logoUri,
        candidate.meta.description,
      );
  }

  listCalledTokens(): CalledTokenRecord[] {
    const rows = this.db
      .prepare("SELECT * FROM called_tokens ORDER BY called_at_ms ASC")
      .all() as unknown as Array<Record<string, string | number | null>>;

    return rows.map((row) => ({
      address: String(row.address),
      symbol: String(row.symbol),
      name: String(row.name),
      calledAtMs: Number(row.called_at_ms),
      calledMarketCap: Number(row.called_market_cap),
      calledPrice: Number(row.called_price),
      athMarketCap: Number(row.ath_market_cap),
      athPrice: Number(row.ath_price),
      lastAthReportAtMs: row.last_ath_report_at_ms === null ? null : Number(row.last_ath_report_at_ms),
      lastReportedAthMarketCap:
        row.last_reported_ath_market_cap === null ? null : Number(row.last_reported_ath_market_cap),
      website: row.website === null ? null : String(row.website),
      logoUri: row.logo_uri === null ? null : String(row.logo_uri),
      description: row.description === null ? null : String(row.description),
    }));
  }

  updateAth(address: string, athMarketCap: number, athPrice: number) {
    this.db
      .prepare(`
        UPDATE called_tokens
        SET ath_market_cap = CASE WHEN ? > ath_market_cap THEN ? ELSE ath_market_cap END,
            ath_price = CASE WHEN ? > ath_price THEN ? ELSE ath_price END
        WHERE address = ?
      `)
      .run(athMarketCap, athMarketCap, athPrice, athPrice, address);
  }

  markAthReported(address: string, reportedAthMarketCap: number) {
    this.db
      .prepare(`
        UPDATE called_tokens
        SET last_ath_report_at_ms = ?,
            last_reported_ath_market_cap = ?
        WHERE address = ?
      `)
      .run(Date.now(), reportedAthMarketCap, address);
  }
}

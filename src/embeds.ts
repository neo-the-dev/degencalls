import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} from "discord.js";
import { config } from "./config";
import { createAthCard } from "./ath-card";
import { compactUsd, formatPercent, gainPercent, multiplier, shortAddress } from "./format";
import { buildAxiomLink, buildGmgnLink, buildTerminalLink } from "./links";
import { CalledTokenRecord, TokenCallCandidate } from "./types";

export async function buildCallMessage(candidate: TokenCallCandidate) {
  const embed = new EmbedBuilder()
    .setColor(config.accentColor)
    .setAuthor({ name: `${config.brandName} Early Call` })
    .setTitle(`${candidate.meta.name} ($${candidate.meta.symbol})`)
    .setDescription(
      [
        candidate.meta.description ?? "No description available.",
        "",
        `**CA**`,
        `\`${candidate.address}\``,
        `**Market Cap** ${compactUsd(candidate.overview.marketCap)}`,
        `**Liquidity** ${compactUsd(candidate.overview.liquidity)}`,
        `**Volume 30m** ${compactUsd(candidate.overview.volume30m)}`,
        `**Website** ${candidate.meta.website ?? "n/a"}`,
        `**Quality Score** ${candidate.score}/100`,
        `**Why it passed** ${candidate.reasons.slice(0, 3).join(" | ")}`,
      ].join("\n"),
    )
    .setFooter({ text: `${config.brandName} scanner` })
    .setTimestamp();

  if (candidate.meta.logoUri) {
    embed.setThumbnail(candidate.meta.logoUri);
    embed.setImage(candidate.meta.logoUri);
  }

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setLabel("Terminal").setStyle(ButtonStyle.Link).setURL(buildTerminalLink(candidate.address)),
    new ButtonBuilder().setLabel("GMGN").setStyle(ButtonStyle.Link).setURL(buildGmgnLink(candidate.address)),
    new ButtonBuilder().setLabel("Axiom").setStyle(ButtonStyle.Link).setURL(buildAxiomLink(candidate.address)),
  );

  return { embeds: [embed], components: [row] };
}

export async function buildAthMessage(record: CalledTokenRecord, reportAtMs: number) {
  const gain = gainPercent(record.calledMarketCap, record.athMarketCap);
  const x = multiplier(record.calledMarketCap, record.athMarketCap);
  const attachment = new AttachmentBuilder(
    await createAthCard({
      tokenName: record.name,
      symbol: record.symbol,
      calledMarketCap: record.calledMarketCap,
      athMarketCap: record.athMarketCap,
      calledAtLabel: new Date(record.calledAtMs).toUTCString(),
      reportAtLabel: new Date(reportAtMs).toUTCString(),
    }),
    { name: "ath-report.png" },
  );

  const embed = new EmbedBuilder()
    .setColor(config.accentColor)
    .setAuthor({ name: `${config.brandName} ATH Report` })
    .setTitle(`${record.name} ($${record.symbol})`)
    .setDescription(
      [
        `**CA** \`${shortAddress(record.address)}\``,
        `**Called MC** ${compactUsd(record.calledMarketCap)}`,
        `**ATH Since Call** ${compactUsd(record.athMarketCap)}`,
        `**Increase** ${formatPercent(gain, 0)}`,
        `**Multiplier** ${x.toFixed(2)}x`,
        `**Called At** ${new Date(record.calledAtMs).toISOString()}`,
        `**Reported At** ${new Date(reportAtMs).toISOString()}`,
      ].join("\n"),
    )
    .setImage("attachment://ath-report.png")
    .setTimestamp(new Date(reportAtMs));

  if (record.logoUri) {
    embed.setThumbnail(record.logoUri);
  }

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setLabel("Terminal").setStyle(ButtonStyle.Link).setURL(buildTerminalLink(record.address)),
    new ButtonBuilder().setLabel("GMGN").setStyle(ButtonStyle.Link).setURL(buildGmgnLink(record.address)),
    new ButtonBuilder().setLabel("Axiom").setStyle(ButtonStyle.Link).setURL(buildAxiomLink(record.address)),
  );

  return { embeds: [embed], files: [attachment], components: [row] };
}

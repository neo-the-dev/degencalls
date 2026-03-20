import { ChannelType, Client, Events, GatewayIntentBits, TextChannel } from "discord.js";
import { config } from "./config";
import { Database } from "./database";
import { ScannerService } from "./scanner";

async function resolveTextChannel(client: Client, channelId: string): Promise<TextChannel> {
  const channel = await client.channels.fetch(channelId);
  if (!channel || channel.type !== ChannelType.GuildText) {
    throw new Error(`Channel ${channelId} is not a standard text channel`);
  }

  return channel;
}

async function main() {
  const client = new Client({
    intents: [GatewayIntentBits.Guilds],
  });

  client.once(Events.ClientReady, async (readyClient) => {
    console.log(`${config.brandName} online as ${readyClient.user.tag}`);

    const [callsChannel, athChannel] = await Promise.all([
      resolveTextChannel(client, config.callsChannelId),
      resolveTextChannel(client, config.athChannelId),
    ]);

    const db = new Database();
    const scanner = new ScannerService(db, callsChannel, athChannel);
    await scanner.start();
    console.log("Scanner service started");
  });

  await client.login(config.discordToken);
}

main().catch((error) => {
  console.error("Fatal startup error", error);
  process.exit(1);
});

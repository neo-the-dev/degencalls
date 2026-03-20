import { config } from "./config";
import { TokenListing } from "./types";

export function birdeyeStream(onListing: (listing: TokenListing) => void) {
  const socket = new WebSocket(`wss://public-api.birdeye.so/socket/solana?x-api-key=${config.birdeyeApiKey}`, "echo-protocol");

  socket.addEventListener("open", () => {
    socket.send(
      JSON.stringify({
        type: "SUBSCRIBE_TOKEN_NEW_LISTING",
        meme_platform_enabled: true,
        min_liquidity: config.scanEnablePolling ? 0 : 5000,
      }),
    );
  });

  socket.addEventListener("message", (event) => {
    try {
      const message = JSON.parse(String(event.data)) as {
        type?: string;
        data?: { address?: string; name?: string; symbol?: string; liquidity?: string | number; liquidityAddedAt?: number };
      };

      if (message.type !== "TOKEN_NEW_LISTING_DATA" || !message.data?.address) {
        return;
      }

      onListing({
        address: message.data.address,
        name: message.data.name,
        symbol: message.data.symbol,
        liquidity: typeof message.data.liquidity === "string" ? Number(message.data.liquidity) : message.data.liquidity,
        liquidityAddedAt: message.data.liquidityAddedAt,
      });
    } catch (error) {
      console.error("Failed to parse websocket event", error);
    }
  });

  socket.addEventListener("close", () => {
    console.warn("Birdeye websocket closed, reconnecting in 10 seconds");
    setTimeout(() => {
      birdeyeStream(onListing);
    }, 10000);
  });

  socket.addEventListener("error", (error) => {
    console.error("Birdeye websocket error", error);
  });
}

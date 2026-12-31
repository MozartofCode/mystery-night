import { initBotId } from "botid/client/core";

// Opening a table is the one request worth guarding: it is the only one that can cost money at scale.
// The check only exists on Vercel; anywhere else it would hold the request back for ever.
if (process.env.NEXT_PUBLIC_ON_VERCEL === "1") {
  initBotId({ protect: [{ path: "/api/rooms", method: "POST" }] });
}

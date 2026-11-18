import assert from "node:assert/strict";
import { rankMarketplace } from "./rerank_service.ts";

process.env.INFRAI_API_KEY = "test-key";

const fakeFetch = async (_url: RequestInfo | URL, _options?: RequestInit): Promise<Response> =>
  new Response(JSON.stringify({ ok: true, data: { results: [
    { index: 0, relevance_score: 0.98 },
    { index: 1, relevance_score: 0.21 }
  ] } }), { status: 200, headers: { "Content-Type": "application/json" } });

const handoff = await rankMarketplace({
  buyerUpdate: "Need recycled packaging for a small shipment",
  sellerAssets: [
    { id: "asset-recycled-packaging", title: "Recycled packaging", description: "Small shipment boxes made from recycled paper" },
    { id: "asset-express-delivery", title: "Express delivery", description: "Fast dispatch for urgent orders" }
  ],
  topK: 2
}, fakeFetch);

assert.deepEqual(handoff.selectedAssetIds, ["asset-recycled-packaging", "asset-express-delivery"]);
console.log("rerank decision test passed");

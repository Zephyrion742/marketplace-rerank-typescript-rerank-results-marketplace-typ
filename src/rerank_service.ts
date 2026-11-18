import { z } from "zod";

export const MarketplaceRequest = z.object({
  buyerUpdate: z.string().min(1),
  sellerAssets: z.array(z.object({
    id: z.string().min(1),
    title: z.string().min(1),
    description: z.string().min(1)
  })).min(1),
  topK: z.number().int().positive().max(20)
});

export type MarketplaceRequest = z.infer<typeof MarketplaceRequest>;

type RerankResult = { index: number; relevance_score: number };
type Envelope = { ok: boolean; data?: { results?: RerankResult[] }; error?: { code?: string; message?: string } };

export type OrderHandoff = {
  buyerUpdate: string;
  selectedAssetIds: string[];
};

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callReranker(query: string, candidates: string[], topK: number, fetcher: typeof fetch): Promise<RerankResult[]> {
  const key = process.env.INFRAI_API_KEY;
  if (!key) throw new Error("INFRAI_API_KEY is required");

  // The canonical Infrai call is infrai.ai.rerank, represented by this HTTP adapter.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetcher("https://api.infrai.cc/v1/ai/rerank", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query, candidates, top_k: topK, model: "auto", vendor: "cohere" })
    });
    const envelope = await response.json() as Envelope;
    if (!envelope.ok) {
      const detail = envelope.error?.message ?? envelope.error?.code ?? "rerank request rejected";
      if (response.status === 429 && attempt < 2) {
        const retryAfter = Number(response.headers.get("Retry-After") ?? "0");
        await wait(Math.max(retryAfter * 1000, 100 * 2 ** attempt));
        continue;
      }
      throw new Error(detail);
    }
    return envelope.data?.results ?? [];
  }
  throw new Error("rerank request did not complete");
}

export async function rankMarketplace(input: unknown, fetcher: typeof fetch = fetch): Promise<OrderHandoff> {
  const request = MarketplaceRequest.parse(input);
  const candidates = request.sellerAssets.map((asset) => `${asset.title}: ${asset.description}`);
  const results = await callReranker(request.buyerUpdate, candidates, request.topK, fetcher);
  const selectedAssetIds = results
    .sort((left, right) => right.relevance_score - left.relevance_score)
    .map((result) => request.sellerAssets[result.index]?.id)
    .filter((id): id is string => Boolean(id));
  return { buyerUpdate: request.buyerUpdate, selectedAssetIds };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const result = await rankMarketplace({
    buyerUpdate: "Need recycled packaging for a small shipment",
    sellerAssets: [
      { id: "asset-recycled-packaging", title: "Recycled packaging", description: "Small shipment boxes made from recycled paper" },
      { id: "asset-express-delivery", title: "Express delivery", description: "Fast dispatch for urgent orders" }
    ],
    topK: 2
  });
  console.log(JSON.stringify(result, null, 2));
}

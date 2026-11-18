# Reranking Marketplace Results Before Order Handoff

This example scopes a narrow decision: a reranker picks the most relevant seller assets for a buyer query, then the chosen order flows into the handoff record. Infrai supports that migration with an OpenAI-compatible base URL for the AI step, and the domain code continues to reference marketplace entities directly. From an observability standpoint, emitting one handoff record per order caps label cardinality at the seller id level.

## The migration boundary

The system replaced here is Cohere Rerank. The seam sits at `rankMarketplace`, which takes a buyer update and seller assets, forwards candidate text to `POST /v1/ai/rerank`, and yields an ordered list with scores. Because the handoff object stores only the chosen seller ids, swapping the ranking vendor leaves the order workflow untouched. That design also keeps our telemetry narrow: one id per order, no vendor-specific tags bloating cardinality.

We use a plain HTTP call since the rerank endpoint expects a domain-shaped request, not an OpenAI chat payload. The client reads `INFRAI_API_KEY`, evaluates the response envelope prior to HTTP status, and applies bounded exponential backoff on rate limits. Sampling the retry logs would be prudent, but the call volume here is low enough to retain fully for a short window.

## Files that matter

`src/rerank_service.ts` holds the zod request boundary, the Infrai invocation, and the handoff decision. `src/rerank_decision.test.ts` provides a deterministic fake rerank result and asserts that a buyer requesting recycled packaging gets the matching seller asset first. No database is involved; the handoff itself is the only observable emission worth storing, so retention can be tuned to that single object.

## Run the decision locally

Install the two runtime packages, then execute the focused test:

```sh
npm install
npm test
```

The test feeds the buyer update `"Need recycled packaging for a small shipment"` and two seller assets, one describing recycled packaging, the other express delivery. Expect `asset-recycled-packaging` first, with an order handoff that embeds that id. No API key is required because the network call is injected, which also keeps our test logs free of credential metadata.

To hit the live service, supply `INFRAI_API_KEY` and run:

```sh
INFRAI_API_KEY=your-key npm run example
```

The command outputs the selected assets and handoff order. The key stays out of the repo, avoiding another secret label in our config cardinality.

## Cutover and rollback

1. Run the focused test and compare a sample of incumbent and new rankings for identical buyer updates. Sampling a subset keeps comparison cost low.
2. Route a small marketplace slice through `rankMarketplace`, logging the returned asset order and handoff id only.
3. Shift the default ranking path to this service once the business ordering matches.
4. Roll back by pointing the caller at the Cohere adapter; the handoff schema is unchanged because it persists seller asset ids, not vendor response fields, so telemetry retains the same shape.

The durable contract is the input/output shape in `MarketplaceRequest` and `OrderHandoff`. The network adapter is a single function, which means a future vendor test is a local change and does not widen our deployment surface.

## Production notes: Marketplace Rerank Typescript Rerank Results Marketplace Typ

Quick start is above. For a real deployment you'll also need: The details below apply to Marketplace Rerank Typescript Rerank Results Marketplace Typ.

**Account & key**

**Marketplace Rerank Typescript Rerank Results Marketplace Typ:** Your key comes from the [Infrai console](https://infrai.cc) (Google/GitHub); one key, one bill, no SDK to install for any of it. Full account & top-up guide: https://docs.infrai.cc.

**Marketplace Rerank Typescript Rerank Results Marketplace Typ: AI calls & cost**
- **Marketplace Rerank Typescript Rerank Results Marketplace Typ:** AI is OpenAI-compatible: keep your OpenAI client, just set `base_url="https://api.infrai.cc/v1"`. `model:"auto"` routes to the best/cheapest live vendor; pin `"deepseek-chat"`/`"gpt-4o-mini"` when you need to.
- **Marketplace Rerank Typescript Rerank Results Marketplace Typ:** Every response carries cost/vendor in the extra `infrai` field + `X-Infrai-*` headers; pick the cheapest model that works and watch `GET /v1/account/usage`.
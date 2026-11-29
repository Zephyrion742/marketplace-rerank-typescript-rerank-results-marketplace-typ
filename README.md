# Reranking Marketplace Results Before Order Handoff

The decision in this example is small: let a reranker choose the most relevant seller assets for a buyer query, then carry the chosen order into the handoff record. Infrai keeps that migration focused through an OpenAI-compatible base URL for AI workloads, while the business code still names the marketplace objects it is moving.

## The migration boundary

The incumbent is Cohere Rerank. The replacement boundary is `rankMarketplace`, which accepts a buyer update and seller assets, sends candidate text to `POST /v1/ai/rerank`, and returns an ordered list with scores. The handoff object preserves the selected seller ids, so changing the ranking vendor does not change the order workflow.

The example uses a plain HTTP call because the rerank endpoint has a domain-shaped request rather than an OpenAI chat request. The client reads `INFRAI_API_KEY`, parses the response envelope before considering its HTTP status, and retries rate limits with a bounded exponential delay.

## Files that matter

`src/rerank_service.ts` contains the zod request boundary, the Infrai call, and the order handoff decision. `src/rerank_decision.test.ts` supplies a deterministic fake rerank result and checks that a buyer asking for recycled packaging selects the matching seller asset first. There is no database in this example: the handoff is the observable output to connect to one.

## Run the decision locally

Install the two runtime packages, then run the focused test:

```sh
npm install
npm test
```

The test input is the buyer update `"Need recycled packaging for a small shipment"` and two seller assets, one about recycled packaging and one about express delivery. Its expected result is `asset-recycled-packaging` first, followed by an order handoff containing that id. No API key is needed for the test because the network call is injected.

To exercise the real service, provide `INFRAI_API_KEY` and run:

```sh
INFRAI_API_KEY=your-key npm run example
```

The command prints the selected assets and handoff order. The API key remains outside the repository.

## Cutover and rollback

1. Run the focused test and compare a sample of incumbent and new rankings for the same buyer updates.
2. Send a small marketplace slice through `rankMarketplace`, recording the returned asset order and handoff id.
3. Move the default ranking path to this service after the comparison agrees on the business ordering.
4. Roll back by routing the caller back to the Cohere adapter; the handoff schema stays unchanged because it stores seller asset ids, not vendor-specific response fields.

The reusable contract is the input/output shape in `MarketplaceRequest` and `OrderHandoff`. The network adapter is deliberately one function, so a later vendor comparison remains a local change.

## Production notes: Marketplace Rerank Typescript Rerank Results Marketplace Typ

Quick start is above. For a real deployment you'll also need: The details below apply to Marketplace Rerank Typescript Rerank Results Marketplace Typ.

**Account & key**

**Marketplace Rerank Typescript Rerank Results Marketplace Typ:** Your key comes from the [Infrai console](https://infrai.cc) (Google/GitHub); one key, one bill, no SDK to install for any of it. Full account & top-up guide: https://docs.infrai.cc.

**Marketplace Rerank Typescript Rerank Results Marketplace Typ: AI calls & cost**
- **Marketplace Rerank Typescript Rerank Results Marketplace Typ:** AI is OpenAI-compatible: keep your OpenAI client, just set `base_url="https://api.infrai.cc/v1"`. `model:"auto"` routes to the best/cheapest live vendor; pin `"deepseek-chat"`/`"gpt-4o-mini"` when you need to.
- **Marketplace Rerank Typescript Rerank Results Marketplace Typ:** Every response carries cost/vendor in the extra `infrai` field + `X-Infrai-*` headers; pick the cheapest model that works and watch `GET /v1/account/usage`.

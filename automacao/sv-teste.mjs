import { gql } from "./lib/shopee.mjs";
const L = "https://s.shopee.com.br/4B2T7Xc5PP";
const res = await fetch(L, { redirect: "follow", headers: { "User-Agent": "Mozilla/5.0 (compatible; MinhasOfertasPreview/1.0)" }, signal: AbortSignal.timeout(25000) });
const u = new URL(res.url);
console.log("STATUS:", res.status, "| destino:", u.host + u.pathname, "| query:", [...u.searchParams.keys()].join(","));
let m = u.pathname.match(/^\/[^/]+\/(\d+)\/(\d+)$/) || u.pathname.match(/(?:product|i)[\/.](\d+)[\/.](\d+)/) || u.pathname.match(/-i\.(\d+)\.(\d+)/);
if (!m) { const h = await res.text(); const mm = h.match(/(?:shopId|shopid)["':=\s]+(\d{5,})[\s\S]{0,80}?(?:itemId|itemid)["':=\s]+(\d{5,})/i); if (mm) m = mm; console.log("html len", h.length); }
if (!m) { console.log("Não achei shopId/itemId"); process.exit(0); }
const [_, shopId, itemId] = m;
console.log("shopId", shopId, "itemId", itemId);
const d = await gql(`{ productOfferV2(itemId: ${itemId}, shopId: ${shopId}, limit: 5) { nodes { itemId productName price priceMin priceMax sales ratingStar commissionRate shopName periodStartTime periodEndTime } } }`);
for (const n of d.productOfferV2.nodes) console.log("API:", JSON.stringify(n).slice(0, 500));
const nome = d.productOfferV2.nodes[0]?.productName;
if (nome) {
  const k = nome.split(/\s+/).slice(0, 5).join(" ");
  for (const sortType of [1, 2]) {
    const r = await gql(`{ productOfferV2(keyword: ${JSON.stringify(k)}, sortType: ${sortType}, limit: 50) { nodes { itemId sales productName shopName } } }`);
    const a = r.productOfferV2.nodes;
    console.log(`BUSCA "${k}" sort ${sortType}: ${a.length} anúncios; esse item aparece?`, a.some((x) => String(x.itemId) === itemId), "| vendas dos 10 primeiros:", a.slice(0, 10).map((x) => x.sales).join(","));
  }
}

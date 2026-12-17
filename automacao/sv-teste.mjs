import { gql, searchOffers } from "./lib/shopee.mjs";
const tipos = ["ProductOfferV2", "ShopeeOfferV2", "Query", "Mutation", "ProductOfferV2Connection", "GenerateShortLinkInput", "ShortLinkResult"];
for (const t of tipos) {
  try {
    const d = await gql(`{ __type(name: "${t}") { name fields { name type { name kind ofType { name } } args { name } } inputFields { name } } }`);
    const x = d.__type;
    if (!x) { console.log("TIPO", t, "-> não existe"); continue; }
    console.log("TIPO", t, ":", (x.fields || x.inputFields || []).map((f) => f.name + (f.args?.length ? `(${f.args.map((a) => a.name).join(",")})` : "")).join(", "));
  } catch (e) { console.log("TIPO", t, "ERRO", e.message.slice(0, 120)); }
}
const r = await searchOffers({ keyword: "vestido de festa", limit: 2, sortType: 2 });
console.log("AMOSTRA:", JSON.stringify(r.nodes?.[0] || {}).slice(0, 500));

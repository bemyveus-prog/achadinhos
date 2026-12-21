import { gql, searchOffers } from "./lib/shopee.mjs";
const d = await gql(`{ __type(name: "ProductOfferV2") { fields { name type { name kind ofType { name } } } } }`);
console.log("CAMPOS:", d.__type.fields.map((f) => `${f.name}:${f.type.name || f.type.ofType?.name}`).join(", "));
const q = await gql(`{ __type(name: "Query") { fields { name args { name type { name } } } } }`);
const po = q.__type.fields.find((f) => f.name === "productOfferV2");
console.log("ARGS productOfferV2:", po.args.map((a) => `${a.name}:${a.type.name}`).join(", "));
const r = await searchOffers({ keyword: "mochila escolar", limit: 50, sortType: 2 });
console.log("TOTAL pagina:", r.nodes?.length, "| paginacao:", JSON.stringify(r.pageInfo || {}));
for (const n of (r.nodes || []).slice(0, 6)) console.log("AMOSTRA:", JSON.stringify({ itemId: n.itemId, nome: n.productName?.slice(0, 70), preco: n.price, vendas: n.sales, nota: n.ratingStar, com: n.commissionRate, comRs: n.commission, loja: n.shopName, tipo: n.shopType }));

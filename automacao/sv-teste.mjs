import { createHash } from "crypto";
const id = process.env.SHOPEE_APP_ID.trim(), sec = process.env.SHOPEE_APP_SECRET.trim();
async function gql(query) {
  const payload = JSON.stringify({ query }), ts = Math.floor(Date.now() / 1000);
  const sig = createHash("sha256").update(`${id}${ts}${payload}${sec}`).digest("hex");
  const r = await fetch("https://open-api.affiliate.shopee.com.br/graphql", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `SHA256 Credential=${id}, Timestamp=${ts}, Signature=${sig}` }, body: payload });
  return r.json();
}
for (const t of ["ProductOfferV2", "ShopOfferV2", "Query"]) {
  const j = await gql(`{ __type(name:"${t}") { fields { name } } }`);
  const nomes = (j.data?.__type?.fields || []).map((f) => f.name);
  console.log(t, "=>", nomes.join(", ") || JSON.stringify(j).slice(0, 200));
  console.log("  campos de vídeo/mídia:", nomes.filter((n) => /video|media|clip|review|rating|image/i.test(n)).join(", ") || "nenhum");
}

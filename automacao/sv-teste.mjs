import { createHash } from "crypto";
const id = process.env.SHOPEE_APP_ID.trim(), sec = process.env.SHOPEE_APP_SECRET.trim();
async function gql(query) {
  const payload = JSON.stringify({ query }), ts = Math.floor(Date.now() / 1000);
  const sig = createHash("sha256").update(`${id}${ts}${payload}${sec}`).digest("hex");
  const r = await fetch("https://open-api.affiliate.shopee.com.br/graphql", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `SHA256 Credential=${id}, Timestamp=${ts}, Signature=${sig}` }, body: payload });
  return r.json();
}
const q = await gql(`{ __type(name:"Query") { fields { name args { name type { name kind ofType { name } } } type { name kind ofType { name } } } } }`);
for (const f of q.data.__type.fields.filter((x) => /Feed/.test(x.name))) console.log(f.name, "args:", f.args.map((a) => a.name).join(","), "tipo:", f.type.name || f.type.ofType?.name);
const nomeTipo = (f) => f.type.name || f.type.ofType?.name;
for (const f of q.data.__type.fields.filter((x) => /Feed/.test(x.name))) {
  const t = nomeTipo(f);
  const j = await gql(`{ __type(name:"${t}") { fields { name type { name ofType { name } } } } }`);
  console.log(t, "=>", (j.data?.__type?.fields || []).map((x) => x.name).join(", "));
}

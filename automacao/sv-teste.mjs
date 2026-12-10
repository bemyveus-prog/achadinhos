const G = "https://graph.facebook.com/v21.0";
const mask = (s) => String(s).replace(/EAA\S*/g, "[token]").slice(0, 160);
const T = process.env.META_SYS_TOKEN;
async function g(path, token = T) {
  const r = await fetch(`${G}/${path}${path.includes("?") ? "&" : "?"}access_token=${token}`);
  return r.json();
}
if (!T) { console.log("ERRO: META_SYS_TOKEN vazio"); process.exit(0); }
const d = await g(`debug_token?input_token=${T}`);
const x = d.data || {};
console.log("== TOKEN ==");
console.log("tipo:", x.type, "| valido:", x.is_valid, "| expira:", x.expires_at === 0 ? "nunca" : x.expires_at, "| escopos:", (x.scopes || []).join(","));
if (d.error) console.log("ERRO debug:", mask(d.error.message));
const paginas = { "Minhas Ofertas": "1322582560949308", "Achadinhos Incriveis": "100806225999440", "Look da Moda": "1394462860425439", "Magali": "109344652180581" };
console.log("== PAGINAS (token de pagina via token fixo) ==");
for (const [n, id] of Object.entries(paginas)) {
  const j = await g(`${id}?fields=name,access_token,instagram_business_account`);
  if (j.error) { console.log(n, "| ERRO", j.error.code, mask(j.error.message)); continue; }
  const pt = j.access_token;
  let ig = "sem IG ligado";
  if (j.instagram_business_account?.id) {
    const u = await g(`${j.instagram_business_account.id}?fields=username`, pt);
    ig = u.error ? "IG ERRO " + mask(u.error.message) : "IG @" + u.username;
  }
  console.log(n, "| ok | token de pagina:", pt ? "SIM" : "NAO", "|", ig);
}

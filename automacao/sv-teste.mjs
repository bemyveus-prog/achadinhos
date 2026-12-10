import { paginasFacebook } from "./lib/social.mjs";
const G = "https://graph.facebook.com/v21.0";
const get = async (p, token) => { const r = await fetch(`${G}${p}${p.includes("?") ? "&" : "?"}access_token=${token}`); return r.json(); };
const msg = (j) => (j.error ? `ERRO ${j.error.code}/${j.error.error_subcode || "-"}: ${String(j.error.message).replace(/EAA\S*/g, "[token]").slice(0, 70)}` : "OK");
console.log("== PÁGINAS DO FACEBOOK ==");
for (const pg of paginasFacebook()) { const j = await get(`/${pg.page}?fields=name`, pg.token); console.log(`${pg.nome} | ${msg(j)}${j.name ? " | " + j.name : ""}`); }
const ig = async (r, id, t) => { if (!id || !t) return console.log(`${r}: faltando secret`); const j = await get(`/${id}?fields=username`, t); console.log(`${r} | ${msg(j)}${j.username ? " | @" + j.username : ""}`); };
console.log("== INSTAGRAM ==");
await ig("Principal", process.env.META_IG_USER_ID, process.env.META_PAGE_TOKEN);
await ig("Look da Moda", process.env.META_IG_USER_ID_MODA, process.env.META_IG_TOKEN_MODA);
const dbg = async (nome, t) => { if (!t) return; const j = await get(`/debug_token?input_token=${t}`, t); const d = j.data || {}; console.log(`token ${nome} | tipo=${d.type || "?"} | valido=${d.is_valid} | expira=${d.expires_at === 0 ? "nunca" : d.expires_at ? new Date(d.expires_at * 1000).toISOString().slice(0, 10) : "?"} | dados_ate=${d.data_access_expires_at ? new Date(d.data_access_expires_at * 1000).toISOString().slice(0, 10) : "?"}`); };
console.log("== TOKENS ==");
await dbg("principal", process.env.META_PAGE_TOKEN);
await dbg("moda", process.env.META_IG_TOKEN_MODA);

// Teste honesto: abre o link público como qualquer cliente de prévia, sem fingir ser navegador nem crawler de outra empresa.
const URL0 = "https://vt.tiktok.com/ZS9aqC745h5ok-EQqYk/";
const res = await fetch(URL0, { redirect: "follow", headers: { "User-Agent": "Mozilla/5.0 (compatible; MinhasOfertasPreview/1.0)", "Accept-Language": "pt-BR,pt;q=0.9" }, signal: AbortSignal.timeout(25000) });
const u = new URL(res.url);
console.log("STATUS:", res.status, "| destino:", u.host + u.pathname);
const html = await res.text();
console.log("TAMANHO html:", html.length);
const og = (p) => html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${p}["'][^>]+content=["']([^"']*)["']`, "i"))?.[1] || html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${p}["']`, "i"))?.[1] || null;
console.log("og:title:", (og("og:title") || "(nenhum)").slice(0, 150));
console.log("og:image:", og("og:image") || "(nenhum)");
const imgs = [...new Set((html.match(/https?:\/\/[^"'\\\s]+?\.(?:jpe?g|png|webp)(?:~[^"'\\\s]*)?/gi) || []))];
console.log("IMAGENS no html:", imgs.length);
for (const i of imgs.slice(0, 12)) console.log(" -", i.slice(0, 160));
console.log("Parece captcha/bloqueio?", /captcha|verify|access denied|robot/i.test(html.slice(0, 5000)));

#!/usr/bin/env node
// /yt LINK: baixa um Short/vídeo do YouTube só para ESTUDO (modelagem): vídeo, áudio, transcrição e análise da estrutura.
// Entrada: YT_LINK, YT_CHAT. Não repostar o material de outros criadores.
import { readFile, readdir, mkdir, rm } from "fs/promises";
import { execFileSync } from "child_process";
import path from "path";
import { claude, hasIA } from "./lib/ia.mjs";

const env = (k, d = "") => (process.env[k] ?? "").trim() || d;
const log = (...m) => console.log(new Date().toLocaleTimeString("pt-BR"), ...m);
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const TOKEN = env("TELEGRAM_BOT_TOKEN"), CHAT = env("YT_CHAT") || env("TELEGRAM_CHAT_ID");
const DIR = path.resolve("saida-yt");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sh = (cmd, args, o = {}) => execFileSync(cmd, args, { stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 28, ...o }).toString();

async function tg(method, body, ms = 120000) {
  for (let t = 1; ; t++) {
    try {
      const r = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, body instanceof FormData
        ? { method: "POST", body, signal: AbortSignal.timeout(ms) }
        : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) });
      const j = await r.json().catch(() => ({}));
      if (!j.ok) throw new Error(`Telegram ${method}: ${j.description || r.status}`);
      return j.result;
    } catch (e) { if (t >= 4 || /^Telegram/.test(e.message)) throw e; await sleep(3000 * t); }
  }
}
const say = (t) => tg("sendMessage", { chat_id: CHAT, text: t.slice(0, 4000), parse_mode: "HTML", disable_web_page_preview: true });
async function arquivo(method, field, file, mime, caption = "") {
  const f = new FormData();
  f.append("chat_id", String(CHAT));
  f.append(field, new Blob([await readFile(file)], { type: mime }), path.basename(file));
  if (caption) { f.append("caption", caption.slice(0, 1024)); f.append("parse_mode", "HTML"); }
  return tg(method, f, 240000);
}

function srtParaTexto(srt) {
  const linhas = srt.replace(/\r/g, "").split("\n").filter((l) => l.trim() && !/^\d+$/.test(l) && !/-->/.test(l)).map((l) => l.replace(/<[^>]+>/g, "").trim());
  const out = [];
  for (const l of linhas) if (l && out[out.length - 1] !== l) out.push(l);   // legenda automática repete linhas
  return out.join(" ");
}

async function main() {
  if (!TOKEN || !CHAT) throw new Error("Configure TELEGRAM_BOT_TOKEN e TELEGRAM_CHAT_ID");
  const link = env("YT_LINK");
  if (!/^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(link)) throw new Error("Manda um link do YouTube: /yt LINK");
  await rm(DIR, { recursive: true, force: true }); await mkdir(DIR, { recursive: true });
  const cookies = env("YT_COOKIES");
  const base = ["--no-playlist", "--no-warnings", "--js-runtimes", "node", "--remote-components", "ejs:github", "-o", path.join(DIR, "v.%(ext)s")];
  if (cookies) { const { writeFile } = await import("fs/promises"); await writeFile("/tmp/yt-cookies.txt", cookies); base.push("--cookies", "/tmp/yt-cookies.txt"); }

  log("lendo informações");
  let info;
  try { info = JSON.parse(sh("yt-dlp", [...base, "--ignore-no-formats-error", "-J", link])); }
  catch (e) {
    const m = String(e.stderr || e.message);
    if (/sign in|bot|confirm/i.test(m)) throw new Error("O YouTube bloqueou o servidor do GitHub (pede login). Para liberar, coloque o cookie do seu YouTube no GitHub Secrets (YT_COOKIES). Posso te explicar como.");
    throw new Error("Não consegui ler o vídeo: " + m.split("\n").filter(Boolean).pop());
  }
  const titulo = info.title || "vídeo", canal = info.uploader || info.channel || "";
  log("título:", titulo, "| duração", info.duration);

  // vídeo (até 720p) e áudio
  sh("yt-dlp", [...base, "-f", "bv*[height<=720]+ba/b[height<=720]/bv*+ba/b", "--merge-output-format", "mp4", link]);
  const arqs = await readdir(DIR);
  const video = arqs.find((f) => f.startsWith("v.") && f.endsWith(".mp4"));
  if (!video) throw new Error("O download não gerou o vídeo.");
  const vpath = path.join(DIR, video), apath = path.join(DIR, "audio.mp3");
  sh("ffmpeg", ["-y", "-i", vpath, "-vn", "-ac", "1", "-b:a", "96k", apath]);

  // transcrição: legenda do YouTube; se não houver, Whisper
  let texto = "", fonte = "";
  try {
    sh("yt-dlp", [...base, "--skip-download", "--write-subs", "--write-auto-subs", "--sub-langs", "pt.*,en.*", "--convert-subs", "srt", link]);
    const s = (await readdir(DIR)).find((f) => f.endsWith(".srt"));
    if (s) { texto = srtParaTexto(await readFile(path.join(DIR, s), "utf8")); fonte = "legenda do YouTube"; }
  } catch {}
  if (texto.length < 20) {
    log("sem legenda; transcrevendo com Whisper");
    sh("pip", ["install", "-q", "-U", "faster-whisper", "av", "--break-system-packages"]);
    const py = `import subprocess, numpy as np\nfrom faster_whisper import WhisperModel\nraw=subprocess.run(["ffmpeg","-v","quiet","-i",r"${apath}","-f","f32le","-ac","1","-ar","16000","-"],capture_output=True).stdout\naudio=np.frombuffer(raw,dtype=np.float32)\nm=WhisperModel("small",compute_type="int8")\ns,_=m.transcribe(audio,vad_filter=True)\nprint(" ".join(x.text.strip() for x in s))`;
    texto = sh("python3", ["-c", py], { timeout: 600000 }).trim(); fonte = "Whisper (áudio)";
  }
  const { writeFile } = await import("fs/promises");
  const tpath = path.join(DIR, "transcricao.txt");
  await writeFile(tpath, `${titulo}\n${canal}\n${link}\n\n${texto}\n`);

  // análise para modelagem
  let analise = "";
  if (hasIA && texto.length > 20) {
    try {
      analise = await claude({ model: env("ANTHROPIC_MODEL_ROTEIRO", "claude-sonnet-5-5"), max: 1500, content:
`Analise esta transcrição de um vídeo curto de referência para eu criar um vídeo ORIGINAL com a mesma estrutura (não copiar frases).
Título: ${titulo}\nTranscrição: ${texto.slice(0, 6000)}

Responda em português, curto e direto, neste formato:
GANCHO (0-3 s): o que prende e que gatilho usa
ESTRUTURA: passos do vídeo em 3 a 5 itens
GATILHOS usados
CTA: como fecha
COMO MODELAR: um esqueleto reaproveitável com lacunas [produto], [benefício] etc.` });
    } catch (e) { log("análise falhou:", e.message); }
  }

  const legenda = `📥 <b>${esc(titulo).slice(0, 150)}</b>${canal ? `\n👤 ${esc(canal)}` : ""}\n📝 Transcrição: ${fonte}\n⚠️ Só para estudo/modelagem.`;
  const mb = (await readFile(vpath)).length / 1048576;
  if (mb <= 49) await arquivo("sendVideo", "video", vpath, "video/mp4", legenda);
  else await say(legenda + `\n(Vídeo com ${mb.toFixed(0)} MB, grande demais para o Telegram; mandei só o áudio.)`);
  await arquivo("sendAudio", "audio", apath, "audio/mpeg", "🎧 Áudio");
  await arquivo("sendDocument", "document", tpath, "text/plain", "📝 Transcrição completa");
  await say(`📝 <b>Transcrição</b>\n${esc(texto.slice(0, 2800))}${texto.length > 2800 ? "…" : ""}`);
  if (analise) await say(`🔍 <b>Análise para modelar</b>\n\n${esc(analise)}`);
  log("Pronto.");
}
main().catch(async (e) => { console.error("ERRO:", e.message); await say(`⚠️ /yt: ${esc(e.message)}`).catch(() => {}); process.exit(1); });

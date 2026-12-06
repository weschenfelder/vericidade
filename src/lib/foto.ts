"use client";

import { svgIlustracao } from "./ilustracoes";
import { sha256 } from "./verificacao";
import type { Categoria } from "./tipos";

export interface FotoPronta {
  dataUrl: string;
  miniatura: string;
  hash: string;
  em: number;
  exemplo: boolean;
}

function blobParaDataUrl(b: Blob): Promise<string> {
  return new Promise((ok, erro) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = erro;
    r.readAsDataURL(b);
  });
}

function paraBlob(c: HTMLCanvasElement, q: number): Promise<Blob> {
  return new Promise((ok, erro) => c.toBlob((b) => (b ? ok(b) : erro(new Error("falha ao gerar a imagem"))), "image/jpeg", q));
}

async function finalizar(c: HTMLCanvasElement, exemplo: boolean, em: number): Promise<FotoPronta> {
  const blob = await paraBlob(c, 0.72);
  const hash = await sha256(await blob.arrayBuffer());
  const mini = document.createElement("canvas");
  const esc = 240 / c.width;
  mini.width = 240;
  mini.height = Math.round(c.height * esc);
  mini.getContext("2d")!.drawImage(c, 0, 0, mini.width, mini.height);
  return {
    dataUrl: await blobParaDataUrl(blob),
    miniatura: await blobParaDataUrl(await paraBlob(mini, 0.6)),
    hash,
    em,
    exemplo,
  };
}

function carimbo(ctx: CanvasRenderingContext2D, w: number, h: number, texto: string) {
  ctx.font = `600 ${Math.round(w / 36)}px Inter, system-ui, sans-serif`;
  const m = ctx.measureText(texto).width;
  const pad = w / 60;
  ctx.fillStyle = "rgba(15,23,42,.62)";
  ctx.fillRect(pad, h - pad * 2 - w / 30, m + pad * 2, w / 30 + pad);
  ctx.fillStyle = "#fff";
  ctx.fillText(texto, pad * 2, h - pad * 1.6);
}

/** Foto real da câmera (RF003): sai direto do vídeo ao vivo, sem galeria. */
export async function capturarDoVideo(video: HTMLVideoElement): Promise<FotoPronta> {
  const em = Date.now();
  const largura = Math.min(1024, video.videoWidth || 1024);
  const altura = Math.round(((video.videoHeight || 768) / (video.videoWidth || 1024)) * largura);
  const c = document.createElement("canvas");
  c.width = largura;
  c.height = altura;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(video, 0, 0, largura, altura);
  carimbo(ctx, largura, altura, `Vericidade · ${new Date(em).toLocaleString("pt-BR")}`);
  return finalizar(c, false, em);
}

/**
 * Foto de exemplo (fictícia). Recebe um carimbo com data e hora do momento,
 * então cada uma tem um hash diferente e não é confundida com duplicata.
 */
export async function fotoDeExemplo(cat: Categoria, depois = false, variante = 0): Promise<FotoPronta> {
  const em = Date.now();
  const img = new Image();
  img.src = "data:image/svg+xml;utf8," + encodeURIComponent(svgIlustracao(cat, depois, variante));
  await img.decode();
  const c = document.createElement("canvas");
  c.width = 800;
  c.height = 600;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0, 800, 600);
  carimbo(ctx, 800, 600, `FOTO DE EXEMPLO · ${new Date(em).toLocaleString("pt-BR")}`);
  return finalizar(c, true, em);
}

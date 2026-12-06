import { categoria, NOMES_NIVEL, PRECISAO_MAXIMA } from "./dados";
import { dentroDoMunicipio } from "./geo";
import type { Nivel, Ocorrencia, Selo, Verificacao } from "./tipos";

/* ---------- SHA-256 (RNF002) ---------- */

export async function sha256(dados: ArrayBuffer): Promise<string> {
  if (globalThis.crypto?.subtle) {
    const h = await crypto.subtle.digest("SHA-256", dados);
    return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  return sha256Js(new Uint8Array(dados));
}

/* Reserva para contextos sem crypto.subtle (página aberta sem HTTPS). */
function sha256Js(m: Uint8Array): string {
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const l = m.length;
  const n = (((l + 9) >> 6) + 1) << 6;
  const p = new Uint8Array(n);
  p.set(m);
  p[l] = 0x80;
  const bits = l * 8;
  const dv = new DataView(p.buffer);
  dv.setUint32(n - 4, bits >>> 0);
  dv.setUint32(n - 8, Math.floor(bits / 2 ** 32));
  const w = new Uint32Array(64);
  const r = (x: number, k: number) => (x >>> k) | (x << (32 - k));
  for (let i = 0; i < n; i += 64) {
    for (let t = 0; t < 16; t++) w[t] = dv.getUint32(i + t * 4);
    for (let t = 16; t < 64; t++) {
      const s0 = r(w[t - 15], 7) ^ r(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = r(w[t - 2], 17) ^ r(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) {
      const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[t] + w[t]) >>> 0;
      const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
  }
  return [...H].map((x) => x.toString(16).padStart(8, "0")).join("");
}

/* ---------- verificações antifraude ---------- */

export interface DadosVerificacao {
  nivel: Nivel;
  precisao: number | null;
  simularLocalFalso: boolean;
  lat: number;
  lng: number;
  hash: string;
  fotoEm: number;
  recebidaEm: number;
  hashesExistentes: Map<string, string>;
  exemplo: boolean;
}

export function verificar(d: DadosVerificacao): Verificacao[] {
  const integro =
    typeof window !== "undefined" && window.isSecureContext && !(navigator as Navigator & { webdriver?: boolean }).webdriver;
  const repetida = d.hashesExistentes.get(d.hash);
  const atraso = d.recebidaEm - d.fotoEm;

  let loc: Verificacao;
  if (d.simularLocalFalso) {
    loc = { chave: "localizacao", nome: "Localização", ok: false, grave: true, detalhe: "localização simulada detectada (teste)" };
  } else if (d.precisao == null) {
    loc = { chave: "localizacao", nome: "Localização", ok: false, detalhe: "GPS indisponível ou não autorizado" };
  } else if (d.precisao > PRECISAO_MAXIMA) {
    loc = { chave: "localizacao", nome: "Localização", ok: false, detalhe: `precisão ±${Math.round(d.precisao)} m (limite ${PRECISAO_MAXIMA} m)` };
  } else {
    loc = { chave: "localizacao", nome: "Localização", ok: true, detalhe: `real, precisão ±${Math.round(d.precisao)} m` };
  }

  return [
    {
      chave: "identidade",
      nome: "Identidade",
      ok: d.nivel === "prata" || d.nivel === "ouro",
      detalhe: `${NOMES_NIVEL[d.nivel]} (simulado)`,
    },
    {
      chave: "integridade",
      nome: "Integridade do aparelho",
      ok: !!integro,
      detalhe: integro ? "navegador seguro (versão web)" : "contexto inseguro ou automatizado",
    },
    {
      chave: "foto",
      nome: "Foto assinada",
      ok: true,
      detalhe: `SHA-256 ${d.hash.slice(0, 4)}…${d.hash.slice(-3)}${d.exemplo ? " · foto de exemplo" : ""}`,
    },
    loc,
    {
      chave: "municipio",
      nome: "Município",
      ok: dentroDoMunicipio(d.lat, d.lng),
      detalhe: dentroDoMunicipio(d.lat, d.lng) ? "dentro de Maravilha (ponto de teste)" : "fora de Maravilha",
      grave: !dentroDoMunicipio(d.lat, d.lng),
    },
    {
      chave: "horario",
      nome: "Horário",
      ok: atraso <= 24 * 3600_000,
      detalhe: `servidor ${new Date(d.recebidaEm).toLocaleString("pt-BR")}`,
    },
    {
      chave: "duplicidade",
      nome: "Duplicidade",
      ok: !repetida,
      grave: !!repetida,
      detalhe: repetida ? `mesma foto de ${repetida}` : "foto inédita",
    },
  ];
}

export function calcularSelo(v: Verificacao[]): Selo {
  if (v.some((x) => !x.ok && x.grave)) return "bloqueado";
  if (v.some((x) => !x.ok)) return "em_analise";
  return "verificado";
}

/* ---------- prioridade (RF012) ---------- */

export const CONFIANCA: Record<Selo, number> = { verificado: 1, em_analise: 0.7, bloqueado: 0.1 };

export function prioridade(o: Pick<Ocorrencia, "categoria" | "selo" | "apoios" | "pertoDe">) {
  const gravidade = categoria(o.categoria).gravidade;
  const confianca = CONFIANCA[o.selo];
  const fatorApoios = 1 + 0.5 * o.apoios.length;
  const local = o.pertoDe ? 1.5 : 1;
  const total = Math.round(gravidade * confianca * fatorApoios * local * 10) / 10;
  return { gravidade, confianca, fatorApoios, local, total };
}

/* ---------- formatação ---------- */

export const fmtData = (t: number) => new Date(t).toLocaleDateString("pt-BR");
export const fmtDiaMes = (t: number) =>
  new Date(t).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
export const fmtHora = (t: number) =>
  new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
export const fmtDataHora = (t: number) => `${fmtDiaMes(t)} ${fmtHora(t)}`;
export const fmtNum = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function diasAte(t: number, agora = Date.now()): number {
  return Math.ceil((t - agora) / (24 * 3600_000));
}

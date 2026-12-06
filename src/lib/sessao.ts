"use client";

import { sha256 } from "./verificacao";
import type { Persona } from "./tipos";

/*
 * Sessão de teste, só no navegador. Nada aqui identifica a pessoa:
 * o "segredo" é um número aleatório do aparelho e a persona é fictícia.
 */

const P = "vericidade:";
export const VERSAO_AVISO = "2026-12-05";

function ler<T>(k: string, padrao: T): T {
  try {
    const v = localStorage.getItem(P + k);
    return v == null ? padrao : (JSON.parse(v) as T);
  } catch {
    return padrao;
  }
}
function gravar(k: string, v: unknown) {
  localStorage.setItem(P + k, JSON.stringify(v));
}

export function segredo(): string {
  let s = ler<string | null>("segredo", null);
  if (!s) {
    s = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now();
    gravar("segredo", s);
  }
  return s;
}

/** Identificador público do aparelho: resumo do segredo, não o segredo. */
export async function dispositivoId(): Promise<string> {
  const salvo = ler<string | null>("dispositivo", null);
  if (salvo) return salvo;
  const h = (await sha256(new TextEncoder().encode(segredo()).buffer as ArrayBuffer)).slice(0, 16);
  gravar("dispositivo", h);
  return h;
}

export const sessao = {
  avisoAceito: () => ler<string | null>("aviso", null) === VERSAO_AVISO,
  aceitarAviso: () => gravar("aviso", VERSAO_AVISO),
  persona: () => ler<Persona | null>("persona", null),
  definirPersona: (p: Persona | null) => gravar("persona", p),
  avaliou: () => ler<boolean>("avaliou", false),
  marcarAvaliou: () => gravar("avaliou", true),
  desmarcarAvaliou: () => gravar("avaliou", false),
  simularLocalFalso: () => ler<boolean>("simularLocalFalso", false),
  definirSimularLocalFalso: (v: boolean) => gravar("simularLocalFalso", v),
  limpar: () => {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(P) && !k.startsWith(P + "ocorrencias") && !k.startsWith(P + "avaliacoes"))
      .forEach((k) => localStorage.removeItem(k));
  },
};

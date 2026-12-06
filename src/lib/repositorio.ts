"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { gerarSementes, protocolo, PRAZO_DIAS } from "./dados";
import type { Avaliacao, Ocorrencia } from "./tipos";

/*
 * Duas formas de guardar os dados, com a mesma interface:
 *  - local: no navegador (localStorage). Funciona sem conta nenhuma, mas cada
 *    aparelho vê só os próprios relatos.
 *  - nuvem: Supabase (PostgreSQL). Ativa quando as variáveis
 *    NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY existem no
 *    build. Aí o relato feito no celular aparece no painel do computador.
 */

export interface Repositorio {
  modo: "local" | "nuvem";
  listar(): Promise<Ocorrencia[]>;
  obter(id: string): Promise<Ocorrencia | undefined>;
  criar(o: Ocorrencia): Promise<Ocorrencia>;
  atualizar(id: string, f: (o: Ocorrencia) => Ocorrencia): Promise<Ocorrencia | undefined>;
  /** Fotos completas. Na nuvem a lista vem sem elas, para ficar leve. */
  fotos(id: string): Promise<{ foto?: string; fotoDepois?: string }>;
  salvarAvaliacao(a: Avaliacao): Promise<void>;
  listarAvaliacoes(): Promise<Avaliacao[]>;
  apagarMeusDados(segredo: string, dispositivoId: string): Promise<void>;
  restaurarDemonstracao?(): Promise<void>;
}

const D = 24 * 3600_000;

function finalizarNovo(o: Ocorrencia, numero: number, recebidaEm: number): Ocorrencia {
  const p = protocolo(numero);
  return {
    ...o,
    protocolo: p,
    recebidaEm,
    prazo: recebidaEm + PRAZO_DIAS * D,
    verificacoes: o.verificacoes.map((v) =>
      v.chave === "horario" ? { ...v, detalhe: `servidor ${new Date(recebidaEm).toLocaleString("pt-BR")}` } : v,
    ),
    historico: o.historico.map((e, i) => (i === 0 ? { ...e, em: recebidaEm } : e)),
  };
}

/* ---------------- local ---------------- */

const K_OC = "vericidade:ocorrencias:v1";
const K_AV = "vericidade:avaliacoes:v1";

function lerLocal(): Ocorrencia[] {
  const bruto = localStorage.getItem(K_OC);
  if (bruto) {
    try {
      return JSON.parse(bruto) as Ocorrencia[];
    } catch {
      /* dado corrompido: recomeça */
    }
  }
  const s = gerarSementes();
  gravarLocal(s);
  return s;
}

function gravarLocal(lista: Ocorrencia[]) {
  let l = lista;
  for (let tentativa = 0; tentativa < 30; tentativa++) {
    try {
      localStorage.setItem(K_OC, JSON.stringify(l));
      return;
    } catch {
      // Cota do navegador cheia: tira a foto grande do relato mais antigo
      // (a miniatura continua) e tenta de novo.
      const alvo = [...l].filter((o) => !o.semente && o.foto).sort((a, b) => a.recebidaEm - b.recebidaEm)[0];
      if (!alvo) throw new Error("Armazenamento do navegador cheio.");
      l = l.map((o) => (o.id === alvo.id ? { ...o, foto: o.miniatura } : o));
    }
  }
}

const repoLocal: Repositorio = {
  modo: "local",
  async listar() {
    return lerLocal();
  },
  async obter(id) {
    return lerLocal().find((o) => o.id === id);
  },
  async criar(o) {
    const lista = lerLocal();
    const numero = Math.max(123, ...lista.map((x) => Number(x.protocolo.slice(-6)))) + 1;
    const novo = finalizarNovo(o, numero, Date.now());
    gravarLocal([novo, ...lista]);
    return novo;
  },
  async atualizar(id, f) {
    const lista = lerLocal();
    let atual: Ocorrencia | undefined;
    const nova = lista.map((o) => (o.id === id ? (atual = f(o)) : o));
    gravarLocal(nova);
    return atual;
  },
  async fotos(id) {
    const o = lerLocal().find((x) => x.id === id);
    return { foto: o?.foto, fotoDepois: o?.fotoDepois };
  },
  async salvarAvaliacao(a) {
    const l = JSON.parse(localStorage.getItem(K_AV) || "[]") as Avaliacao[];
    localStorage.setItem(K_AV, JSON.stringify([a, ...l]));
  },
  async listarAvaliacoes() {
    return JSON.parse(localStorage.getItem(K_AV) || "[]") as Avaliacao[];
  },
  async apagarMeusDados(_segredo, dispositivoId) {
    gravarLocal(lerLocal().filter((o) => o.dispositivoId !== dispositivoId));
    const av = JSON.parse(localStorage.getItem(K_AV) || "[]") as Avaliacao[];
    localStorage.setItem(K_AV, JSON.stringify(av.filter((a) => a.dispositivoId !== dispositivoId)));
  },
  async restaurarDemonstracao() {
    localStorage.removeItem(K_OC);
    localStorage.removeItem(K_AV);
  },
};

/* ---------------- nuvem (Supabase) ---------------- */

interface Linha {
  numero: number;
  protocolo: string;
  recebida_em: string;
  dados: Ocorrencia;
  foto?: string | null;
  foto_depois?: string | null;
}

function deLinha(l: Linha): Ocorrencia {
  return {
    ...l.dados,
    protocolo: l.protocolo,
    recebidaEm: l.dados.semente ? l.dados.recebidaEm : Date.parse(l.recebida_em),
    foto: l.foto ?? l.dados.foto ?? undefined,
    fotoDepois: l.foto_depois ?? l.dados.fotoDepois ?? undefined,
  };
}

function separarFotos(o: Ocorrencia) {
  const { foto, fotoDepois, ...dados } = o;
  return { dados: dados as Ocorrencia, foto: foto ?? null, foto_depois: fotoDepois ?? null };
}

function criarRepoNuvem(sb: SupabaseClient): Repositorio {
  let semeado = false;
  async function semear() {
    if (semeado) return;
    semeado = true;
    const { count } = await sb.from("ocorrencias").select("numero", { count: "exact", head: true });
    if ((count ?? 0) > 0) return;
    const linhas = gerarSementes().map((o) => ({ protocolo: o.protocolo, ...separarFotos(o) }));
    await sb.from("ocorrencias").upsert(linhas, { onConflict: "protocolo", ignoreDuplicates: true });
  }

  async function obterLinha(id: string) {
    const { data } = await sb.from("ocorrencias").select("*").eq("dados->>id", id).maybeSingle();
    return data as Linha | null;
  }

  return {
    modo: "nuvem",
    async listar() {
      await semear();
      const { data, error } = await sb
        .from("ocorrencias")
        .select("numero,protocolo,recebida_em,dados")
        .order("numero", { ascending: false })
        .limit(500);
      if (error) throw error;
      return (data as Linha[]).map(deLinha);
    },
    async obter(id) {
      const l = await obterLinha(id);
      return l ? deLinha(l) : undefined;
    },
    async criar(o) {
      const { dados, foto, foto_depois } = separarFotos(o);
      // O protocolo e o horário oficial vêm do banco (sequência e now()).
      const { data, error } = await sb
        .from("ocorrencias")
        .insert({ dados, foto, foto_depois })
        .select("numero,protocolo,recebida_em")
        .single();
      if (error) throw error;
      const recebida = Date.parse(data.recebida_em);
      const novo = finalizarNovo(o, Number(String(data.protocolo).slice(-6)), recebida);
      await sb.from("ocorrencias").update({ dados: separarFotos(novo).dados }).eq("numero", data.numero);
      return novo;
    },
    async atualizar(id, f) {
      const l = await obterLinha(id);
      if (!l) return undefined;
      const atual = f(deLinha(l));
      const { dados, foto_depois } = separarFotos(atual);
      await sb.from("ocorrencias").update({ dados, foto_depois }).eq("numero", l.numero);
      return atual;
    },
    async fotos(id) {
      const { data } = await sb.from("ocorrencias").select("foto,foto_depois").eq("dados->>id", id).maybeSingle();
      return { foto: data?.foto ?? undefined, fotoDepois: data?.foto_depois ?? undefined };
    },
    async salvarAvaliacao(a) {
      const { error } = await sb.from("avaliacoes").insert({ dados: a });
      if (error) throw error;
    },
    async listarAvaliacoes() {
      const { data, error } = await sb.from("avaliacoes").select("dados").order("criado_em", { ascending: false });
      if (error) throw error;
      return (data as { dados: Avaliacao }[]).map((x) => x.dados);
    },
    async apagarMeusDados(segredo) {
      await sb.rpc("apagar_meus_dados", { p_segredo: segredo });
    },
  };
}

let instancia: Repositorio | null = null;

export function repositorio(): Repositorio {
  if (instancia) return instancia;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  // O Supabase chama a chave pública de "publishable" (novos projetos) ou "anon" (antigos).
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  instancia = url && chave ? criarRepoNuvem(createClient(url, chave, { auth: { persistSession: false } })) : repoLocal;
  return instancia;
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { COMO_COMUNICA, PERFIS, PERGUNTAS_SUS } from "@/components/app/Avaliacao";
import { Logo, SeloChip } from "@/components/ui";
import { repositorio } from "@/lib/repositorio";
import type { Avaliacao, Ocorrencia, Selo } from "@/lib/tipos";

function mediana(v: number[]) {
  if (!v.length) return 0;
  const s = [...v].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function faixaSus(n: number) {
  if (n >= 80.3) return "excelente";
  if (n >= 68) return "bom (acima da média)";
  if (n >= 51) return "aceitável";
  return "abaixo do aceitável";
}

const fmt = (n: number, c = 1) => n.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });

function Barras({ itens, max, sufixo = "" }: { itens: { rotulo: string; valor: number; texto?: string }[]; max: number; sufixo?: string }) {
  return (
    <ul className="space-y-2">
      {itens.map((i) => (
        <li key={i.rotulo} title={`${i.rotulo}: ${i.texto ?? i.valor}${sufixo}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5">
          <span className="text-[12.5px] leading-snug">{i.rotulo}</span>
          <span className="text-right text-[12.5px] font-semibold tabular-nums text-tinta">
            {i.texto ?? i.valor}
            {sufixo}
          </span>
          <span className="col-span-2 h-2 rounded-full bg-slate-100">
            <span className="block h-2 rounded-full bg-marca" style={{ width: `${max ? Math.max(2, (i.valor / max) * 100) : 0}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

function Indicador({ titulo, valor, detalhe }: { titulo: string; valor: string; detalhe: string }) {
  return (
    <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
      <p className="text-[12px] text-suave">{titulo}</p>
      <p className="mt-1 text-[28px] font-bold leading-none text-tinta">{valor}</p>
      <p className="mt-1.5 text-[12px] text-suave">{detalhe}</p>
    </div>
  );
}

export default function Resultados() {
  const repo = useMemo(() => repositorio(), []);
  const [av, setAv] = useState<Avaliacao[]>([]);
  const [oc, setOc] = useState<Ocorrencia[]>([]);
  const [quando, setQuando] = useState(0);

  async function carregar() {
    const [a, o] = await Promise.all([repo.listarAvaliacoes(), repo.listar()]);
    setAv(a);
    setOc(o);
    setQuando(Date.now());
  }
  useEffect(() => {
    carregar();
    const t = setInterval(carregar, 15000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const notas = av.map((a) => a.nota);
  const media = notas.length ? notas.reduce((s, n) => s + n, 0) / notas.length : 0;
  const testes = oc.filter((o) => !o.semente && o.canal === "app");
  const tempos = testes.map((o) => o.tempoRegistroMs ?? 0).filter((t) => t > 0).map((t) => t / 1000);
  const ate60 = tempos.filter((t) => t <= 60).length;
  const apoios = oc.reduce((s, o) => s + o.apoios.filter((a) => !a.autor.startsWith("Apoio de morador")).length, 0);
  const selos = (["verificado", "em_analise", "bloqueado"] as Selo[]).map((s) => ({ s, n: testes.filter((o) => o.selo === s).length }));
  const motivos = testes
    .flatMap((o) => o.verificacoes.filter((v) => !v.ok).map((v) => v.nome))
    .reduce<Record<string, number>>((a, n) => ((a[n] = (a[n] ?? 0) + 1), a), {});

  const porItem = PERGUNTAS_SUS.map((q, i) => ({
    rotulo: `${i + 1}. ${q}`,
    valor: av.length ? av.reduce((s, a) => s + a.respostas[i], 0) / av.length : 0,
  }));
  const contar = (lista: string[], campo: "perfil" | "comoComunica") =>
    lista.map((r) => ({ rotulo: r, valor: av.filter((a) => a[campo] === r).length })).filter((x) => x.valor > 0 || av.length === 0);
  const comentarios = av.filter((a) => a.comentario).slice(0, 30);

  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      <div className="flex flex-wrap items-center gap-3">
        <Logo />
        <span className="ml-auto flex items-center gap-2 text-[12px] text-suave">
          {repo.modo === "nuvem" ? "Dados de todos os testadores" : "Modo local: só este navegador"} · atualizado{" "}
          {quando ? new Date(quando).toLocaleTimeString("pt-BR") : "…"}
          <button onClick={carregar} aria-label="Atualizar" className="rounded-lg border border-slate-200 bg-white p-1.5">
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </span>
      </div>
      <h1 className="mt-5 text-[26px] font-bold">Resultados da avaliação do MVP</h1>
      <p className="mt-1 max-w-3xl text-[14px] text-suave">
        Usabilidade pelo questionário SUS (System Usability Scale), tempo de registro medido pelo próprio app (RNF008) e o funcionamento das
        verificações nos relatos feitos pelos testadores. Os dados de demonstração não entram nestas contas.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicador titulo="Nota SUS média" valor={av.length ? fmt(media) : "—"} detalhe={av.length ? `${faixaSus(media)} · referência 68` : "aguardando respostas"} />
        <Indicador titulo="Avaliações respondidas" valor={String(av.length)} detalhe={`${av.filter((a) => a.dispositivo === "celular").length} pelo celular`} />
        <Indicador titulo="Tempo mediano de registro" valor={tempos.length ? `${fmt(mediana(tempos), 0)} s` : "—"} detalhe="meta: menos de 60 s (RNF008)" />
        <Indicador
          titulo="Registros em até 60 s"
          valor={tempos.length ? `${fmt((ate60 / tempos.length) * 100, 0)}%` : "—"}
          detalhe={`${ate60} de ${tempos.length} ${tempos.length === 1 ? "relato" : "relatos"} de teste`}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70">
          <h2 className="text-[15px] font-bold">Média por pergunta do SUS</h2>
          <p className="mb-3 text-[12px] text-suave">
            O número é a média da resposta (1 a 5). Nas perguntas pares a frase é negativa, então menor é melhor. A barra mostra quanto a pergunta
            soma na nota (0 a 4): barra cheia é sempre bom.
          </p>
          <Barras
            itens={porItem.map((p, i) => ({
              rotulo: p.rotulo,
              valor: av.length ? (i % 2 === 0 ? p.valor - 1 : 5 - p.valor) : 0,
              texto: av.length ? fmt(p.valor) : "—",
            }))}
            max={4}
          />
        </section>
        <div className="space-y-4">
          <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70">
            <h2 className="text-[15px] font-bold">Quem respondeu</h2>
            <div className="mt-3">
              <Barras itens={contar(PERFIS, "perfil")} max={Math.max(1, av.length)} />
            </div>
          </section>
          <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70">
            <h2 className="text-[15px] font-bold">Como avisam a prefeitura hoje</h2>
            <div className="mt-3">
              <Barras itens={contar(COMO_COMUNICA, "comoComunica")} max={Math.max(1, av.length)} />
            </div>
          </section>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70">
          <h2 className="text-[15px] font-bold">Relatos de teste por selo</h2>
          <p className="text-[12px] text-suave">
            {testes.length} {testes.length === 1 ? "relato feito" : "relatos feitos"} pelos testadores · {apoios} {apoios === 1 ? "apoio" : "apoios"}
          </p>
          <ul className="mt-3 space-y-2">
            {selos.map(({ s, n }) => (
              <li key={s} className="flex items-center justify-between">
                <SeloChip selo={s} />
                <span className="text-[14px] font-semibold tabular-nums">
                  {n} <span className="text-[12px] font-normal text-suave">({testes.length ? fmt((n / testes.length) * 100, 0) : 0}%)</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70">
          <h2 className="text-[15px] font-bold">Verificações que mais falharam</h2>
          <div className="mt-3">
            {Object.keys(motivos).length ? (
              <Barras itens={Object.entries(motivos).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ rotulo: k, valor: v }))} max={Math.max(...Object.values(motivos))} />
            ) : (
              <p className="text-[12.5px] text-suave">Nenhuma falha registrada ainda.</p>
            )}
          </div>
        </section>
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70">
          <h2 className="text-[15px] font-bold">Notas individuais</h2>
          <p className="text-[12px] text-suave">Uma linha por avaliação, da mais recente.</p>
          <ul className="mt-3 max-h-56 space-y-1 overflow-y-auto pr-1 text-[12.5px]">
            {av.length === 0 && <li className="text-suave">Nenhuma avaliação ainda.</li>}
            {av.map((a) => (
              <li key={a.id} className="flex justify-between border-b border-slate-100 py-1">
                <span className="text-suave">{new Date(a.em).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })} · {a.perfil}</span>
                <span className="font-semibold tabular-nums">{fmt(a.nota)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-4 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70">
        <h2 className="text-[15px] font-bold">Comentários</h2>
        {comentarios.length === 0 ? (
          <p className="mt-2 text-[12.5px] text-suave">Nenhum comentário ainda.</p>
        ) : (
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {comentarios.map((a) => (
              <li key={a.id} className="rounded-lg bg-fundo px-3 py-2 text-[13px]">
                “{a.comentario}”<span className="mt-1 block text-[11px] text-suave">{a.perfil} · SUS {fmt(a.nota)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="mt-8 text-[11.5px] text-suave">MVP acadêmico · respostas anônimas · dados fictícios.</p>
    </div>
  );
}

"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BarChart3,
  Ban,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Inbox,
  ListChecks,
  Map as MapaIcone,
  MapPin,
  Phone,
  Play,
  Plus,
  RotateCcw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Timer,
  Users,
  Wrench,
  X,
  XCircle,
} from "lucide-react";
import { Logo, SeloChip, StatusChip } from "@/components/ui";
import { CATEGORIAS, categoria, PONTOS_SENSIVEIS, protocolo, RAIO_AGRUPAMENTO, RUAS, SECRETARIAS } from "@/lib/dados";
import { fotoDeExemplo } from "@/lib/foto";
import { fluxo } from "@/lib/fluxo";
import { CENTRO, deslocar } from "@/lib/geo";
import { repositorio } from "@/lib/repositorio";
import { diasAte, fmtData, fmtDataHora, fmtDiaMes, fmtNum, prioridade } from "@/lib/verificacao";
import type { Categoria, Ocorrencia, Selo } from "@/lib/tipos";
import { useFotos } from "@/lib/useFotos";

const Mapa = dynamic(() => import("@/components/Mapa"), { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-slate-200" /> });

type Vista = "fila" | "detalhe" | "mapa" | "ordens" | "atendente";
const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const corSelo = (s: Selo) => (s === "verificado" ? "#1f8a4c" : s === "em_analise" ? "#a86207" : "#c53030");

const MOTIVOS = [
  "Não é um problema de zeladoria urbana.",
  "Local fora do município.",
  "Foto não mostra o problema descrito.",
  "Relato repetido de outra ocorrência.",
  "Indício de fraude confirmado na revisão.",
];

export default function Painel() {
  const repo = useMemo(() => repositorio(), []);
  const [lista, setLista] = useState<Ocorrencia[]>([]);
  const [vista, setVista] = useState<Vista>("fila");
  const [selId, setSelId] = useState<string | null>(null);
  const [sel, setSel] = useState<Ocorrencia | null>(null);
  const [fCat, setFCat] = useState<"" | Categoria>("");
  const [fSelo, setFSelo] = useState<"" | Selo>("");
  const [fBairro, setFBairro] = useState("");
  const [busca, setBusca] = useState("");
  const [modal, setModal] = useState<null | { tipo: "recusar" | "encaminhar" | "aprovar"; o: Ocorrencia }>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [atualizado, setAtualizado] = useState<number>(0);

  const mostrar = (m: string) => {
    setAviso(m);
    setTimeout(() => setAviso(null), 2600);
  };

  const carregar = useCallback(async () => {
    try {
      setLista(await repo.listar());
      setAtualizado(Date.now());
    } catch {
      mostrar("Falha ao carregar os dados.");
    }
  }, [repo]);

  useEffect(() => {
    carregar();
    const t = setInterval(carregar, 5000);
    return () => clearInterval(t);
  }, [carregar]);

  useEffect(() => {
    if (!selId) return setSel(null);
    repo.obter(selId).then((o) => setSel(o ?? null));
  }, [selId, repo, atualizado]);

  async function aplicar(o: Ocorrencia, f: (x: Ocorrencia) => Ocorrencia | Promise<Ocorrencia>, msg: string) {
    const pronto = await f(o);
    const novo = await repo.atualizar(o.id, () => pronto);
    if (novo) {
      setLista((l) => l.map((x) => (x.id === o.id ? { ...x, ...novo } : x)));
      if (sel?.id === o.id) setSel(novo);
    }
    setModal(null);
    mostrar(msg);
  }

  function abrir(o: Ocorrencia) {
    setSelId(o.id);
    setVista("detalhe");
  }

  const fila = lista.filter((o) => o.status === "em_triagem");
  const ordens = lista.filter((o) => ["agendado", "em_execucao", "aguardando_confirmacao"].includes(o.status));
  const bairros = [...new Set(lista.map((o) => o.bairro))].sort();
  const filtrada = fila
    .filter((o) => (!fCat || o.categoria === fCat) && (!fSelo || o.selo === fSelo) && (!fBairro || o.bairro === fBairro))
    .filter((o) => !busca || o.protocolo.toLowerCase().includes(busca.toLowerCase().trim()))
    .sort((a, b) => prioridade(b).total - prioridade(a).total);

  const menu: { v: Vista; nome: string; Icone: typeof Inbox; n?: number }[] = [
    { v: "fila", nome: "Fila de triagem", Icone: Inbox, n: fila.length },
    { v: "mapa", nome: "Mapa", Icone: MapaIcone },
    { v: "ordens", nome: "Ordens de serviço", Icone: Wrench, n: ordens.length },
    { v: "atendente", nome: "Registro pelo atendente", Icone: Phone },
  ];

  return (
    <div className="flex min-h-dvh flex-col bg-fundo md:flex-row">
      <aside className="flex shrink-0 flex-col bg-noite text-white md:sticky md:top-0 md:h-dvh md:w-60">
        <div className="px-5 pb-4 pt-5">
          <Logo claro />
          <p className="mt-1 text-[11px] text-white/60">Painel da prefeitura · demonstração</p>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible">
          {menu.map((m) => {
            const ativo = vista === m.v || (m.v === "fila" && vista === "detalhe");
            return (
              <button
                key={m.v}
                onClick={() => setVista(m.v)}
                className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13.5px] ${ativo ? "bg-white/15 font-semibold" : "text-white/80 hover:bg-white/10"}`}
              >
                <m.Icone className="h-[18px] w-[18px]" />
                <span className="flex-1 whitespace-nowrap">{m.nome}</span>
                {m.n != null && <span className="rounded-full bg-white/20 px-2 text-[11px] font-semibold">{m.n}</span>}
              </button>
            );
          })}
          <a href={`${base}/resultados/`} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] text-white/80 hover:bg-white/10">
            <BarChart3 className="h-[18px] w-[18px]" /> <span className="flex-1">Relatórios</span> <ExternalLink className="h-3.5 w-3.5 opacity-60" />
          </a>
          <span title="Fora do escopo do MVP" className="flex shrink-0 cursor-not-allowed items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] text-white/35">
            <Settings className="h-[18px] w-[18px]" /> Configurações
          </span>
        </nav>
        <div className="mt-auto hidden border-t border-white/10 px-5 py-4 text-[11.5px] md:block">
          <p className="text-white/70">Ambiente de demonstração</p>
          <p className="text-white/45">Sem vínculo com a Prefeitura de Maravilha</p>
          <div className="mt-3 flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-marca text-[11px] font-bold">CM</span>
            <span>Servidor: Carlos M. <span className="text-white/50">(fictício)</span></span>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <div className="bg-alerta-claro px-5 py-1.5 text-center text-[11.5px] text-alerta">
          Demonstração acadêmica: qualquer pessoa com o link pode usar este painel. Todos os dados são fictícios.
          {repo.modo === "local" && " Modo local: aparecem só os relatos feitos neste navegador."}
        </div>

        {vista === "fila" && (
          <Fila
            fila={fila}
            filtrada={filtrada}
            bairros={bairros}
            filtros={{ fCat, fSelo, fBairro, busca }}
            setFiltros={{ setFCat, setFSelo, setFBairro, setBusca }}
            abrir={abrir}
            agir={(tipo, o) => setModal({ tipo, o })}
            atendente={() => setVista("atendente")}
          />
        )}
        {vista === "detalhe" && sel && (
          <Detalhe
            o={sel}
            todas={lista}
            voltar={() => setVista("fila")}
            agir={(tipo) => setModal({ tipo, o: sel })}
            prorrogar={() => aplicar(sel, fluxo.prorrogar, "Prazo prorrogado por mais 30 dias.")}
            iniciar={() => aplicar(sel, fluxo.iniciar, "Serviço iniciado.")}
            concluir={() =>
              aplicar(sel, async (x) => fluxo.concluir(x, (await fotoDeExemplo(x.categoria, true, Math.floor(Math.random() * 3))).dataUrl), "Concluído. O cidadão foi notificado para confirmar.")
            }
          />
        )}
        {vista === "mapa" && <VistaMapa lista={lista} abrir={abrir} />}
        {vista === "ordens" && (
          <Ordens
            ordens={ordens}
            abrir={abrir}
            iniciar={(o) => aplicar(o, fluxo.iniciar, "Serviço iniciado.")}
            concluir={(o) =>
              aplicar(o, async (x) => fluxo.concluir(x, (await fotoDeExemplo(x.categoria, true, Math.floor(Math.random() * 3))).dataUrl), "Concluído. O cidadão foi notificado para confirmar.")
            }
          />
        )}
        {vista === "atendente" && (
          <Atendente
            criar={async (o) => {
              const criado = await repo.criar(o);
              await carregar();
              mostrar(`Registrado: ${criado.protocolo}`);
              abrir(criado);
            }}
          />
        )}
      </main>

      {modal && (
        <ModalAcao
          tipo={modal.tipo}
          o={modal.o}
          fechar={() => setModal(null)}
          confirmar={(valor) => {
            if (modal.tipo === "recusar") return aplicar(modal.o, (x) => fluxo.recusar(x, valor), "Recusado. O cidadão recebe o motivo.");
            if (modal.tipo === "encaminhar") return aplicar(modal.o, (x) => fluxo.encaminhar(x, valor), `Encaminhado para ${valor}.`);
            const [equipe, dias] = valor.split("|");
            return aplicar(modal.o, (x) => fluxo.aprovar(x, equipe, Number(dias)), "Aprovado. Ordem de serviço gerada.");
          }}
        />
      )}
      {aviso && <div className="subir fixed bottom-5 right-5 z-50 rounded-xl bg-tinta px-4 py-3 text-[13px] font-medium text-white shadow-lg">{aviso}</div>}
    </div>
  );
}

/* ---------------- Fila de triagem (Tela 07) ---------------- */

function Fila({
  fila,
  filtrada,
  bairros,
  filtros,
  setFiltros,
  abrir,
  agir,
  atendente,
}: {
  fila: Ocorrencia[];
  filtrada: Ocorrencia[];
  bairros: string[];
  filtros: { fCat: string; fSelo: string; fBairro: string; busca: string };
  setFiltros: {
    setFCat: (v: "" | Categoria) => void;
    setFSelo: (v: "" | Selo) => void;
    setFBairro: (v: string) => void;
    setBusca: (v: string) => void;
  };
  abrir: (o: Ocorrencia) => void;
  agir: (t: "recusar" | "encaminhar" | "aprovar", o: Ocorrencia) => void;
  atendente: () => void;
}) {
  const vencendo = fila.filter((o) => diasAte(o.prazo) <= 5).length;
  const cards = [
    { nome: "Na fila", n: fila.length, Icone: Inbox, cor: "text-marca bg-marca-clara" },
    { nome: "Verificadas", n: fila.filter((o) => o.selo === "verificado").length, Icone: ShieldCheck, cor: "text-ok bg-ok-claro" },
    { nome: "Em análise", n: fila.filter((o) => o.selo === "em_analise").length, Icone: Clock, cor: "text-alerta bg-alerta-claro" },
    { nome: "Bloqueadas", n: fila.filter((o) => o.selo === "bloqueado").length, Icone: Ban, cor: "text-perigo bg-perigo-claro" },
    { nome: "Prazo vence em 5 dias", n: vencendo, Icone: Timer, cor: "text-alerta bg-alerta-claro" },
  ];
  const sel = "rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12.5px]";
  return (
    <div className="p-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-[22px] font-bold">Fila de triagem</h1>
        <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px]">
          <Search className="h-4 w-4 text-suave" />
          <input value={filtros.busca} onChange={(e) => setFiltros.setBusca(e.target.value)} placeholder="Buscar por protocolo (VRC-…)" className="w-52 outline-none" />
        </label>
        <button onClick={atendente} className="flex items-center gap-2 rounded-lg bg-marca px-3.5 py-2 text-[13px] font-semibold text-white">
          <Plus className="h-4 w-4" /> Registro pelo atendente (telefone/balcão)
        </button>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {cards.map((c) => (
          <div key={c.nome} className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200/70">
            <span className={`grid h-9 w-9 place-items-center rounded-lg ${c.cor}`}>
              <c.Icone className="h-[18px] w-[18px]" />
            </span>
            <div>
              <p className="text-[11.5px] text-suave">{c.nome}</p>
              <p className="text-[20px] font-bold leading-tight">{c.n}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-[12.5px]">
        <span className="text-suave">Filtros</span>
        <select value={filtros.fCat} onChange={(e) => setFiltros.setFCat(e.target.value as "" | Categoria)} className={sel}>
          <option value="">Categoria: todas</option>
          {CATEGORIAS.map((c) => (
            <option key={c.id} value={c.id}>{c.nome}</option>
          ))}
        </select>
        <select value={filtros.fBairro} onChange={(e) => setFiltros.setFBairro(e.target.value)} className={sel}>
          <option value="">Bairro: todos</option>
          {bairros.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
        <select value={filtros.fSelo} onChange={(e) => setFiltros.setFSelo(e.target.value as "" | Selo)} className={sel}>
          <option value="">Selo: todos</option>
          <option value="verificado">Verificado</option>
          <option value="em_analise">Em análise</option>
          <option value="bloqueado">Bloqueado</option>
        </select>
        <span className="ml-auto text-[11.5px] text-suave">Ordenado por prioridade (maior primeiro)</span>
      </div>
      <div className="mt-3 overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200/70">
        <table className="w-full min-w-[960px] text-left text-[12.5px]">
          <thead className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-suave">
            <tr>
              {["Prioridade ↓", "Foto", "Categoria", "Local", "Selo", "Apoios", "Recebida", "Prazo", "Ações"].map((h) => (
                <th key={h} className="px-3 py-2.5 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtrada.map((o) => {
              const p = prioridade(o);
              const dias = diasAte(o.prazo);
              return (
                <tr key={o.id} onClick={() => abrir(o)} className={`cursor-pointer border-b border-slate-100 hover:bg-slate-50 ${o.selo === "bloqueado" ? "bg-perigo-claro/40" : ""}`}>
                  <td className="px-3 py-2">
                    <p className="text-[14px] font-bold text-marca">{fmtNum(p.total)}</p>
                    <div className="mt-1 h-1 w-14 rounded bg-slate-200">
                      <div className="h-1 rounded bg-marca" style={{ width: `${Math.min(100, (p.total / 20) * 100)}%` }} />
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={o.miniatura} alt="" className="h-10 w-12 rounded-md object-cover" />
                  </td>
                  <td className="px-3 py-2">
                    <p className="font-semibold">{categoria(o.categoria).nome}</p>
                    <p className="protocolo text-[11px] text-suave">{o.protocolo}</p>
                    {o.canal !== "app" && <p className="text-[10.5px] text-marca">via {o.canal === "telefone" ? "telefone" : "balcão"}</p>}
                  </td>
                  <td className="px-3 py-2">
                    <p>{o.rua}</p>
                    <p className="text-[11px] text-suave">{o.bairro}</p>
                  </td>
                  <td className="px-3 py-2">
                    <SeloChip selo={o.selo} />
                    {o.selo !== "verificado" && (
                      <p className="mt-0.5 max-w-[150px] text-[10.5px] leading-tight text-suave">{o.verificacoes.find((v) => !v.ok)?.detalhe}</p>
                    )}
                  </td>
                  <td className="px-3 py-2 font-semibold">{o.apoios.length}</td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <p>{fmtDiaMes(o.recebidaEm)}</p>
                    <p className="text-[11px] text-suave">{new Date(o.recebidaEm).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <p className={dias <= 5 ? "font-semibold text-alerta" : ""}>{fmtDiaMes(o.prazo)}</p>
                    {dias <= 5 && <p className="text-[10.5px] text-alerta">em {dias} dias</p>}
                  </td>
                  <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                    <div className="flex gap-1.5">
                      <BotaoIcone titulo="Aprovar e gerar OS" cor="text-ok border-ok/30" onClick={() => agir("aprovar", o)} disabled={o.selo === "bloqueado"}>
                        <Check className="h-4 w-4" />
                      </BotaoIcone>
                      <BotaoIcone titulo="Recusar com justificativa" cor="text-perigo border-perigo/30" onClick={() => agir("recusar", o)}>
                        <X className="h-4 w-4" />
                      </BotaoIcone>
                      <BotaoIcone titulo="Encaminhar para outra secretaria" cor="text-marca border-marca/30" onClick={() => agir("encaminhar", o)}>
                        <Send className="h-4 w-4" />
                      </BotaoIcone>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtrada.length === 0 && (
              <tr>
                <td colSpan={9} className="px-3 py-10 text-center text-suave">Nenhuma ocorrência com esses filtros.</td>
              </tr>
            )}
          </tbody>
        </table>
        <p className="border-t border-slate-100 px-3 py-2 text-[11.5px] text-suave">
          Mostrando {filtrada.length} de {fila.length} relatos na fila · atualiza a cada 5 segundos
        </p>
      </div>
    </div>
  );
}

function BotaoIcone({ titulo, cor, onClick, disabled, children }: { titulo: string; cor: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button title={titulo} aria-label={titulo} onClick={onClick} disabled={disabled} className={`grid h-8 w-8 place-items-center rounded-lg border bg-white hover:bg-slate-50 disabled:opacity-30 ${cor}`}>
      {children}
    </button>
  );
}

/* ---------------- Detalhe (Tela 08) ---------------- */

function Detalhe({
  o,
  todas,
  voltar,
  agir,
  prorrogar,
  iniciar,
  concluir,
}: {
  o: Ocorrencia;
  todas: Ocorrencia[];
  voltar: () => void;
  agir: (t: "recusar" | "encaminhar" | "aprovar") => void;
  prorrogar: () => void;
  iniciar: () => void;
  concluir: () => void;
}) {
  const p = prioridade(o);
  const aprovadas = o.verificacoes.filter((v) => v.ok).length;
  const fotos = useFotos(o);
  const apoiosPontos = o.apoios.map((a, i) => {
    // Começa a leste (não ao norte) para o primeiro apoio não ficar escondido sob o pino.
    const ang = (Math.PI / 2 + i * 2.4) % (Math.PI * 2);
    const [lat, lng] = deslocar(o.lat, o.lng, Math.cos(ang) * a.distancia, Math.sin(ang) * a.distancia);
    return { id: `a${i}`, lat, lng, cor: "#3b82f6", tipo: "ponto" as const, rotulo: `Apoio a ${a.distancia} m` };
  });
  const sensivel = PONTOS_SENSIVEIS.find((s) => s.nome === o.pertoDe);
  const vizinhas = todas.filter((x) => x.id !== o.id && x.status !== "encerrado" && x.status !== "recusado");

  return (
    <div className="flex min-h-[calc(100dvh-30px)] flex-col">
      <div className="flex-1 p-5">
        <div className="flex items-start gap-3">
          <button onClick={voltar} aria-label="Voltar para a fila" className="mt-1 rounded-lg border border-slate-200 bg-white p-1.5">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-[20px] font-bold">
              <span className="protocolo">{o.protocolo}</span> · {categoria(o.categoria).nome}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-suave">
              <SeloChip selo={o.selo} />
              <StatusChip status={o.status} />
              <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> Prazo: até <b className="text-tinta">{fmtData(o.prazo)}</b>{o.prorrogado && " (prorrogado)"}</span>
              <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {o.rua}, {o.bairro}</span>
              <span>· {o.secretaria}</span>
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-4 xl:grid-cols-[1.25fr_1fr]">
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200/70">
              <div className={`grid ${fotos.temDepois ? "grid-cols-2" : "grid-cols-1"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={fotos.foto} alt="Foto do relato" className="aspect-[4/3] w-full object-cover" />
                {fotos.temDepois && (
                  // eslint-disable-next-line @next/next/no-img-element
                  fotos.fotoDepois ? (
                    <img src={fotos.fotoDepois} alt="Foto do depois" className="aspect-[4/3] w-full object-cover" />
                  ) : (
                    <div className="aspect-[4/3] w-full animate-pulse bg-slate-200" aria-label="Carregando foto" />
                  )
                )}
              </div>
              <div className="flex justify-between px-3 py-2 text-[11.5px] text-suave">
                <span className="flex items-center gap-1"><Camera className="h-3.5 w-3.5" /> {fmtDataHora(o.fotoEm)} {o.precisao != null && `· ±${Math.round(o.precisao)} m`}</span>
                <span>{fotos.temDepois ? "Antes · Depois" : o.exemplo ? "Foto de exemplo (fictícia)" : o.canal === "app" ? "Foto original, sem edição" : "Registro sem foto"}</span>
              </div>
            </div>
            <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200/70">
              <div className="h-64">
                <Mapa
                  key={o.id}
                  centro={[o.lat, o.lng]}
                  zoom={18}
                  className="h-full w-full"
                  circulos={[{ lat: o.lat, lng: o.lng, raio: RAIO_AGRUPAMENTO, cor: "#1e4fa3", tracejado: true }]}
                  marcadores={[
                    ...vizinhas.map((x) => ({ id: x.id, lat: x.lat, lng: x.lng, cor: "#94a3b8", tipo: "ponto" as const, rotulo: `${x.protocolo} · ${categoria(x.categoria).curto}` })),
                    ...apoiosPontos,
                    ...(sensivel ? [{ id: "s", lat: sensivel.lat, lng: sensivel.lng, cor: "#334155", tipo: "escola" as const, rotulo: sensivel.nome }] : []),
                    { id: o.id, lat: o.lat, lng: o.lng, cor: "#1e4fa3", rotulo: "Relato principal" },
                  ]}
                />
              </div>
              <div className="flex flex-wrap gap-4 px-3 py-2 text-[11.5px] text-suave">
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-marca" /> Relato principal</span>
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-blue-500" /> Apoios ({o.apoios.length})</span>
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-slate-400" /> Outras ocorrências abertas</span>
                <span>– – Raio de agrupamento {RAIO_AGRUPAMENTO} m</span>
              </div>
            </div>
            {o.descricao && (
              <div className="rounded-xl bg-white p-3 text-[13px] shadow-sm ring-1 ring-slate-200/70">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-suave">Descrição</p>
                <p className="mt-1">{o.descricao}</p>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
              <div className="flex items-baseline justify-between">
                <h2 className="text-[14px] font-semibold">Verificações antifraude</h2>
                <span className={`text-[12px] font-semibold ${aprovadas === 7 ? "text-ok" : "text-alerta"}`}>{aprovadas} de 7 aprovadas</span>
              </div>
              <ul className="mt-2 divide-y divide-slate-100">
                {o.verificacoes.map((v) => (
                  <li key={v.chave} className="flex items-center gap-2 py-1.5 text-[12.5px]">
                    {v.ok ? <CheckCircle2 className="h-4 w-4 shrink-0 text-ok" /> : <XCircle className={`h-4 w-4 shrink-0 ${v.grave ? "text-perigo" : "text-alerta"}`} />}
                    <span className="w-40 shrink-0 font-medium">{v.nome}</span>
                    <span className="text-suave">{v.detalhe}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
                <div className="flex items-baseline justify-between">
                  <h2 className="text-[14px] font-semibold">Prioridade</h2>
                  <span className="text-[22px] font-bold text-marca">{fmtNum(p.total)}</span>
                </div>
                <dl className="mt-2 space-y-1 text-[12px]">
                  <Linha rotulo="Gravidade da categoria" valor={String(p.gravidade)} />
                  <Linha rotulo="× Confiança do selo" valor={fmtNum(p.confianca)} />
                  <Linha rotulo={`× Apoios (1 + 0,5 × ${o.apoios.length})`} valor={fmtNum(p.fatorApoios)} />
                  <Linha rotulo={`× Local${o.pertoDe ? ` (perto de ${o.pertoDe.split(" ")[0].toLowerCase()})` : ""}`} valor={fmtNum(p.local)} />
                </dl>
              </div>
              <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
                <h2 className="flex items-center gap-1.5 text-[14px] font-semibold"><Users className="h-4 w-4" /> Apoios ({o.apoios.length})</h2>
                <ul className="mt-2 space-y-1 text-[12px]">
                  {o.apoios.length === 0 && <li className="text-suave">Nenhum apoio ainda.</li>}
                  {o.apoios.map((a, i) => (
                    <li key={i} className="flex items-center justify-between">
                      <span className="flex items-center gap-1"><MapPin className="h-3 w-3 text-blue-500" /> a {a.distancia} m · {fmtDataHora(a.em)}</span>
                      <CheckCircle2 className="h-3.5 w-3.5 text-ok" />
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-marca-clara text-[12px] font-bold text-marca">
                {o.autor.nome.split(" ").map((x) => x[0]).join("").slice(0, 2)}
              </span>
              <div className="flex-1">
                <p className="text-[10.5px] font-semibold uppercase tracking-wide text-suave">Autor (fictício)</p>
                <p className="text-[13px] font-medium">{o.autor.nome} · {o.autor.nivel === "atendente" ? "registro pelo atendente" : o.autor.nivel === "cpf" ? "CPF e celular" : `gov.br ${o.autor.nivel}`}</p>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] text-suave">Visível só para a prefeitura</span>
            </div>

            <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
              <h2 className="flex items-center gap-1.5 text-[14px] font-semibold"><ListChecks className="h-4 w-4" /> Histórico</h2>
              <ol className="mt-2 space-y-1.5 text-[12px]">
                {o.historico.map((e, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="w-24 shrink-0 text-suave">{fmtDataHora(e.em)}</span>
                    <span>{e.texto}</span>
                  </li>
                ))}
                {o.motivoRecusa && <li className="rounded-lg bg-perigo-claro px-2 py-1 text-perigo">Motivo: {o.motivoRecusa}</li>}
                {o.os && <li className="text-suave">OS {o.os.numero} · {o.os.equipe} · previsão {fmtDiaMes(o.os.previsao)}</li>}
              </ol>
              {o.tempoRegistroMs && <p className="mt-2 text-[11.5px] text-suave">Tempo de registro no app: {Math.round(o.tempoRegistroMs / 1000)} s</p>}
            </div>
          </div>
        </div>
      </div>

      <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-white px-5 py-3">
        <span className="mr-auto text-[11.5px] text-suave">Demonstração · dados fictícios</span>
        {o.status === "em_triagem" && (
          <>
            {!o.prorrogado && (
              <button onClick={prorrogar} className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-[13px] font-semibold text-suave">
                <RotateCcw className="h-4 w-4" /> Prorrogar prazo
              </button>
            )}
            <button onClick={() => agir("recusar")} className="flex items-center gap-1.5 rounded-lg border border-perigo/40 px-3 py-2 text-[13px] font-semibold text-perigo">
              <X className="h-4 w-4" /> Recusar com justificativa
            </button>
            <button onClick={() => agir("encaminhar")} className="flex items-center gap-1.5 rounded-lg border border-marca/40 px-3 py-2 text-[13px] font-semibold text-marca">
              <Send className="h-4 w-4" /> Encaminhar
            </button>
            <button
              onClick={() => agir("aprovar")}
              disabled={o.selo === "bloqueado"}
              title={o.selo === "bloqueado" ? "Relato bloqueado: revise as verificações ou recuse com justificativa" : undefined}
              className="flex items-center gap-1.5 rounded-lg bg-marca px-4 py-2 text-[13px] font-semibold text-white disabled:bg-slate-300"
            >
              <Check className="h-4 w-4" /> Aprovar e gerar ordem de serviço
            </button>
          </>
        )}
        {o.status === "agendado" && (
          <button onClick={iniciar} className="flex items-center gap-1.5 rounded-lg bg-marca px-4 py-2 text-[13px] font-semibold text-white">
            <Play className="h-4 w-4" /> Equipe iniciou o serviço
          </button>
        )}
        {o.status === "em_execucao" && (
          <button onClick={concluir} className="flex items-center gap-1.5 rounded-lg bg-ok px-4 py-2 text-[13px] font-semibold text-white">
            <Camera className="h-4 w-4" /> Concluir com foto do depois
          </button>
        )}
        {o.status === "aguardando_confirmacao" && <span className="text-[13px] text-marca">Aguardando o cidadão confirmar ou contestar (até 7 dias).</span>}
      </div>
    </div>
  );
}

function Linha({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-suave">{rotulo}</dt>
      <dd className="font-semibold">{valor}</dd>
    </div>
  );
}

/* ---------------- Mapa ---------------- */

function VistaMapa({ lista, abrir }: { lista: Ocorrencia[]; abrir: (o: Ocorrencia) => void }) {
  const abertas = lista.filter((o) => o.status !== "encerrado" && o.status !== "recusado");
  return (
    <div className="p-5">
      <h1 className="text-[22px] font-bold">Mapa de ocorrências abertas</h1>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <p className="text-[12.5px] text-suave">Clique num ponto para abrir a ocorrência. Cor do pino = selo de verificação:</p>
        {(["verificado", "em_analise", "bloqueado"] as Selo[]).map((s) => (
          <span key={s} className="flex items-center gap-1.5 text-[12px]">
            <span className="h-2.5 w-2.5 rounded-full ring-2 ring-white" style={{ background: corSelo(s) }} />
            {s === "verificado" ? "Verificado" : s === "em_analise" ? "Em análise" : "Bloqueado"} ({abertas.filter((o) => o.selo === s).length})
          </span>
        ))}
      </div>
      <div className="mt-3 h-[calc(100dvh-170px)] min-h-[420px] overflow-hidden rounded-xl ring-1 ring-slate-200/70">
        <Mapa
          centro={CENTRO}
          zoom={16}
          className="h-full w-full"
          marcadores={[
            ...PONTOS_SENSIVEIS.map((s) => ({ id: s.nome, lat: s.lat, lng: s.lng, cor: "#334155", tipo: "escola" as const, rotulo: s.nome })),
            ...abertas.map((o) => ({ id: o.id, lat: o.lat, lng: o.lng, cor: corSelo(o.selo), rotulo: `${o.protocolo} · ${categoria(o.categoria).nome}`, aoClicar: () => abrir(o) })),
          ]}
        />
      </div>
    </div>
  );
}

/* ---------------- Ordens de serviço ---------------- */

function Ordens({ ordens, abrir, iniciar, concluir }: { ordens: Ocorrencia[]; abrir: (o: Ocorrencia) => void; iniciar: (o: Ocorrencia) => void; concluir: (o: Ocorrencia) => void }) {
  return (
    <div className="p-5">
      <h1 className="text-[22px] font-bold">Ordens de serviço</h1>
      <p className="text-[12.5px] text-suave">
        Na versão final, a equipe de campo registra a foto do depois no próprio app, com as mesmas verificações do cidadão (RF015). No MVP, ela é simulada aqui.
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {ordens.length === 0 && <p className="text-suave">Nenhuma ordem de serviço aberta.</p>}
        {ordens.map((o) => (
          <div key={o.id} className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200/70">
            <div className="flex gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={o.miniatura} alt="" className="h-14 w-16 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-semibold">{categoria(o.categoria).nome}</p>
                <p className="protocolo text-[11.5px] text-suave">{o.protocolo} · {o.os?.numero}</p>
                <div className="mt-1"><StatusChip status={o.status} /></div>
              </div>
            </div>
            <p className="mt-2 text-[12px] text-suave">{o.rua}, {o.bairro} · {o.os?.equipe} · previsão {o.os ? fmtDiaMes(o.os.previsao) : "—"}</p>
            <div className="mt-2 flex gap-2">
              <button onClick={() => abrir(o)} className="flex-1 rounded-lg border border-slate-200 py-1.5 text-[12.5px] font-medium">Ver detalhe</button>
              {o.status === "agendado" && (
                <button onClick={() => iniciar(o)} className="flex-1 rounded-lg bg-marca py-1.5 text-[12.5px] font-semibold text-white">Iniciar</button>
              )}
              {o.status === "em_execucao" && (
                <button onClick={() => concluir(o)} className="flex-1 rounded-lg bg-ok py-1.5 text-[12.5px] font-semibold text-white">Concluir com foto</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Registro pelo atendente (RF016) ---------------- */

function Atendente({ criar }: { criar: (o: Ocorrencia) => Promise<void> }) {
  const [cat, setCat] = useState<Categoria>("buraco");
  const [rua, setRua] = useState(Object.keys(RUAS)[0]);
  const [canal, setCanal] = useState<"telefone" | "balcao">("telefone");
  const [desc, setDesc] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function salvar() {
    setEnviando(true);
    const r = RUAS[rua];
    const [lat, lng] = deslocar(CENTRO[0], CENTRO[1], r.n + (Math.random() - 0.5) * 60, r.e + (Math.random() - 0.5) * 60);
    const agora = Date.now();
    const o: Ocorrencia = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(agora),
      protocolo: protocolo(0),
      categoria: cat,
      descricao: desc.trim(),
      miniatura: "",
      hash: "",
      lat,
      lng,
      rua,
      bairro: r.bairro,
      precisao: null,
      fotoEm: agora,
      recebidaEm: agora,
      prazo: 0,
      selo: "em_analise",
      status: "em_triagem",
      verificacoes: [
        { chave: "identidade", nome: "Identidade", ok: true, detalhe: "conferida pelo atendente Carlos M. (fictício)" },
        { chave: "integridade", nome: "Integridade do aparelho", ok: true, detalhe: "registro interno do painel" },
        { chave: "foto", nome: "Foto assinada", ok: false, detalhe: `sem foto (registro por ${canal === "telefone" ? "telefone" : "balcão"})` },
        { chave: "localizacao", nome: "Localização", ok: false, detalhe: "endereço informado, sem GPS" },
        { chave: "municipio", nome: "Município", ok: true, detalhe: "dentro de Maravilha" },
        { chave: "horario", nome: "Horário", ok: true, detalhe: "servidor" },
        { chave: "duplicidade", nome: "Duplicidade", ok: true, detalhe: "não se aplica" },
      ],
      apoios: [],
      autor: { nome: "Cidadão atendido (fictício)", nivel: "atendente" },
      dispositivoId: "painel",
      canal,
      pertoDe: undefined,
      secretaria: categoria(cat).secretaria,
      historico: [{ em: agora, texto: `Registrado pelo atendente (${canal === "telefone" ? "telefone" : "balcão"})`, status: "em_triagem" }],
    };
    const { urlIlustracao } = await import("@/lib/ilustracoes");
    o.miniatura = urlIlustracao(cat, false, 1);
    o.foto = o.miniatura;
    o.exemplo = true;
    await criar(o);
    setEnviando(false);
  }

  const campo = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13.5px]";
  return (
    <div className="max-w-xl p-5">
      <h1 className="text-[22px] font-bold">Registro pelo atendente</h1>
      <p className="text-[12.5px] text-suave">
        Para quem liga ou vai ao balcão (RF016). Sem foto e sem GPS, o relato entra como <b>Em análise</b>. A ilustração é só para a demonstração.
      </p>
      <div className="mt-4 space-y-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
        <label className="block text-[12.5px] font-medium">
          Canal
          <select value={canal} onChange={(e) => setCanal(e.target.value as "telefone" | "balcao")} className={`${campo} mt-1`}>
            <option value="telefone">Telefone</option>
            <option value="balcao">Balcão</option>
          </select>
        </label>
        <label className="block text-[12.5px] font-medium">
          Categoria
          <select value={cat} onChange={(e) => setCat(e.target.value as Categoria)} className={`${campo} mt-1`}>
            {CATEGORIAS.map((c) => (
              <option key={c.id} value={c.id}>{c.nome}</option>
            ))}
          </select>
        </label>
        <label className="block text-[12.5px] font-medium">
          Rua (fictícia)
          <select value={rua} onChange={(e) => setRua(e.target.value)} className={`${campo} mt-1`}>
            {Object.entries(RUAS).map(([n, r]) => (
              <option key={n} value={n}>{n} — {r.bairro}</option>
            ))}
          </select>
        </label>
        <label className="block text-[12.5px] font-medium">
          Descrição
          <textarea value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={200} rows={3} className={`${campo} mt-1 resize-none`} placeholder="O que o cidadão relatou" />
        </label>
        <p className="text-[11.5px] text-suave">Cidadão: “Cidadão atendido (fictício)”. Nenhum dado pessoal é pedido no MVP.</p>
        <button onClick={salvar} disabled={enviando} className="w-full rounded-lg bg-marca py-2.5 text-[14px] font-semibold text-white disabled:bg-slate-300">
          {enviando ? "Registrando…" : "Registrar ocorrência"}
        </button>
      </div>
    </div>
  );
}

/* ---------------- modais ---------------- */

function ModalAcao({ tipo, o, fechar, confirmar }: { tipo: "recusar" | "encaminhar" | "aprovar"; o: Ocorrencia; fechar: () => void; confirmar: (v: string) => void }) {
  const [motivo, setMotivo] = useState(MOTIVOS[0]);
  const [texto, setTexto] = useState("");
  const [sec, setSec] = useState(SECRETARIAS.find((s) => s !== o.secretaria) ?? SECRETARIAS[0]);
  const [equipe, setEquipe] = useState("Equipe própria — Obras");
  const [dias, setDias] = useState(4);
  const titulo = tipo === "recusar" ? "Recusar com justificativa" : tipo === "encaminhar" ? "Encaminhar para outra secretaria" : "Aprovar e gerar ordem de serviço";
  const campo = "mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-[13.5px]";
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-black/40 p-4" onClick={fechar}>
      <div className="subir w-full max-w-md rounded-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-[17px] font-bold">{titulo}</h2>
            <p className="protocolo text-[12.5px] text-suave">{o.protocolo} · {categoria(o.categoria).nome}</p>
          </div>
          <button onClick={fechar} aria-label="Fechar" className="rounded-full p-1 text-suave hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>
        <div className="mt-4 space-y-3 text-[13px]">
          {tipo === "recusar" && (
            <>
              <div className="space-y-1.5">
                {MOTIVOS.map((m) => (
                  <label key={m} className="flex cursor-pointer items-start gap-2">
                    <input type="radio" checked={motivo === m} onChange={() => setMotivo(m)} className="mt-0.5 accent-[#c53030]" /> {m}
                  </label>
                ))}
              </div>
              <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={2} placeholder="Complemento para o cidadão (opcional)" className={`${campo} resize-none`} />
              <p className="text-[11.5px] text-suave">O cidadão recebe o motivo. Pela Lei 13.460/2017, toda manifestação recebe resposta.</p>
            </>
          )}
          {tipo === "encaminhar" && (
            <label className="block font-medium">
              Secretaria de destino
              <select value={sec} onChange={(e) => setSec(e.target.value)} className={campo}>
                {SECRETARIAS.map((s) => (
                  <option key={s} disabled={s === o.secretaria}>{s}{s === o.secretaria ? " (atual)" : ""}</option>
                ))}
              </select>
            </label>
          )}
          {tipo === "aprovar" && (
            <>
              <label className="block font-medium">
                Equipe
                <select value={equipe} onChange={(e) => setEquipe(e.target.value)} className={campo}>
                  <option>Equipe própria — Obras</option>
                  <option>Equipe própria — Meio Ambiente</option>
                  <option>Terceirizada — Contrato 012/2026 (fictício)</option>
                </select>
              </label>
              <label className="block font-medium">
                Previsão de atendimento
                <select value={dias} onChange={(e) => setDias(Number(e.target.value))} className={campo}>
                  {[1, 2, 4, 7, 15].map((d) => (
                    <option key={d} value={d}>{d} {d === 1 ? "dia" : "dias"}</option>
                  ))}
                </select>
              </label>
              {o.selo === "em_analise" && <p className="rounded-lg bg-alerta-claro px-3 py-2 text-[12px] text-alerta">Relato em análise: confira as verificações antes de aprovar.</p>}
            </>
          )}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={fechar} className="rounded-lg border border-slate-200 px-4 py-2 text-[13px] font-semibold">Cancelar</button>
          <button
            onClick={() => confirmar(tipo === "recusar" ? `${motivo}${texto.trim() ? " " + texto.trim() : ""}` : tipo === "encaminhar" ? sec : `${equipe}|${dias}`)}
            className={`rounded-lg px-4 py-2 text-[13px] font-semibold text-white ${tipo === "recusar" ? "bg-perigo" : "bg-marca"}`}
          >
            {tipo === "recusar" ? "Recusar" : tipo === "encaminhar" ? "Encaminhar" : "Aprovar e gerar OS"}
          </button>
        </div>
      </div>
    </div>
  );
}

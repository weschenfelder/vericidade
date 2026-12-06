"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Camera,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  MapPin,
  ShieldAlert,
  Trash2,
  User,
} from "lucide-react";
import { FaixaMvp, Logo, SeloChip, StatusChip } from "@/components/ui";
import { TelaAviso, TelaEntrada } from "./Entrada";
import { CartaoAvaliar, FolhaBiometria, TelaCamera, TelaConfirmar, TelaDuplicata, TelaEnviado, type PontoTeste, type Rascunho } from "./Registro";
import { TelaPedidos } from "./Pedidos";
import { TelaAvaliacao } from "./Avaliacao";
import { categoria, NOMES_NIVEL, pertoDe, RAIO_BUSCA, sortearPontoDeTeste } from "@/lib/dados";
import { fotoDeExemplo } from "@/lib/foto";
import { fluxo } from "@/lib/fluxo";
import { CENTRO, distancia } from "@/lib/geo";
import { repositorio } from "@/lib/repositorio";
import { dispositivoId, segredo, sessao } from "@/lib/sessao";
import { calcularSelo, verificar } from "@/lib/verificacao";
import type { Categoria, Ocorrencia, Persona } from "@/lib/tipos";

const Mapa = dynamic(() => import("@/components/Mapa"), { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-slate-200" /> });

type Tela = "carregando" | "aviso" | "entrada" | "inicio" | "camera" | "confirmar" | "duplicata" | "enviado" | "pedidos" | "perfil" | "avaliacao";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const aberta = (o: Ocorrencia) => o.status !== "encerrado" && o.status !== "recusado";

export default function AppCidadao() {
  const repo = useMemo(() => repositorio(), []);
  const [tela, setTela] = useState<Tela>("carregando");
  const [voltarDoAviso, setVoltarDoAviso] = useState<Tela | null>(null);
  const [persona, setPersona] = useState<Persona | null>(null);
  const [dispId, setDispId] = useState("");
  const [lista, setLista] = useState<Ocorrencia[]>([]);
  const [ponto, setPonto] = useState<PontoTeste | null>(null);
  const [inicioCamera, setInicioCamera] = useState(0);
  const [r, setR] = useState<Rascunho | null>(null);
  const [dup, setDup] = useState<{ o: Ocorrencia; d: number } | null>(null);
  const [bio, setBio] = useState<null | "novo" | "apoio">(null);
  const [enviado, setEnviado] = useState<{ o: Ocorrencia; modo: "novo" | "apoio" } | null>(null);
  const [pedidoAberto, setPedidoAberto] = useState<string>();
  const [aviso, setAviso] = useState<string | null>(null);
  const [avaliou, setAvaliou] = useState(false);
  const [simFalso, setSimFalso] = useState(false);

  const mostrar = (msg: string) => {
    setAviso(msg);
    setTimeout(() => setAviso(null), 2800);
  };

  const carregar = useCallback(async () => {
    try {
      setLista(await repo.listar());
    } catch {
      mostrar("Não foi possível carregar os dados agora.");
    }
  }, [repo]);

  useEffect(() => {
    (async () => {
      setDispId(await dispositivoId());
      const p = sessao.persona();
      setPersona(p);
      setAvaliou(sessao.avaliou());
      setSimFalso(sessao.simularLocalFalso());
      await carregar();
      setTela(!sessao.avisoAceito() ? "aviso" : p ? "inicio" : "entrada");
    })();
  }, [carregar]);

  useEffect(() => {
    if (tela !== "inicio" && tela !== "pedidos") return;
    const t = setInterval(carregar, 6000);
    return () => clearInterval(t);
  }, [tela, carregar]);

  const meus = useMemo(() => lista.filter((o) => o.dispositivoId === dispId).sort((a, b) => b.recebidaEm - a.recebidaEm), [lista, dispId]);

  function abrirCamera() {
    setPonto(sortearPontoDeTeste());
    setInicioCamera(Date.now());
    setTela("camera");
  }

  function continuar() {
    if (!r) return;
    const perto = lista
      .filter((o) => aberta(o) && o.categoria === r.categoria && o.dispositivoId !== dispId)
      .map((o) => ({ o, d: distancia(r.lat, r.lng, o.lat, o.lng) }))
      .filter((x) => x.d <= RAIO_BUSCA)
      .sort((a, b) => a.d - b.d)[0];
    if (perto) {
      setDup(perto);
      setTela("duplicata");
    } else setBio("novo");
  }

  async function enviarNovo() {
    if (!r || !persona) return;
    try {
      const agora = Date.now();
      const verificacoes = verificar({
        nivel: persona.nivel,
        precisao: r.precisao,
        simularLocalFalso: simFalso,
        lat: r.lat,
        lng: r.lng,
        hash: r.foto.hash,
        fotoEm: r.foto.em,
        recebidaEm: agora,
        hashesExistentes: new Map(lista.map((o) => [o.hash, o.protocolo])),
        exemplo: r.foto.exemplo,
      });
      const novo: Ocorrencia = {
        id: crypto.randomUUID ? crypto.randomUUID() : `${agora}-${Math.random().toString(16).slice(2)}`,
        protocolo: "",
        categoria: r.categoria,
        descricao: r.descricao.trim(),
        miniatura: r.foto.miniatura,
        foto: r.foto.dataUrl,
        hash: r.foto.hash,
        lat: r.lat,
        lng: r.lng,
        rua: r.ponto.rua,
        bairro: r.ponto.bairro,
        precisao: r.precisao,
        fotoEm: r.foto.em,
        recebidaEm: agora,
        prazo: 0,
        selo: calcularSelo(verificacoes),
        status: "em_triagem",
        verificacoes,
        apoios: [],
        autor: { nome: persona.nome, nivel: persona.nivel },
        dispositivoId: dispId,
        canal: "app",
        pertoDe: pertoDe(r.lat, r.lng),
        secretaria: categoria(r.categoria).secretaria,
        historico: [{ em: agora, texto: "Relato recebido", status: "em_triagem" }],
        tempoRegistroMs: agora - r.inicio,
        exemplo: r.foto.exemplo,
      };
      const criado = await repo.criar(novo);
      setEnviado({ o: criado, modo: "novo" });
      setBio(null);
      setTela("enviado");
      carregar();
    } catch {
      setBio(null);
      mostrar("Falha ao enviar. Tente de novo.");
    }
  }

  async function enviarApoio() {
    if (!dup || !persona) return;
    try {
      const o = await repo.atualizar(dup.o.id, (x) => fluxo.apoiar(x, dup.d, `Apoio de ${persona.nome.split(" ")[0]}`));
      if (o) setEnviado({ o, modo: "apoio" });
      setBio(null);
      setTela("enviado");
      carregar();
    } catch {
      setBio(null);
      mostrar("Falha ao registrar o apoio.");
    }
  }

  async function mudarPedido(o: Ocorrencia, f: (x: Ocorrencia) => Ocorrencia | Promise<Ocorrencia>, msg: string) {
    let novo: Ocorrencia | undefined;
    try {
      const pronto = await f(o);
      novo = await repo.atualizar(o.id, () => pronto);
    } catch {
      /* falha tratada abaixo */
    }
    if (!novo) return mostrar("Não foi possível atualizar o pedido.");
    setLista((l) => l.map((x) => (x.id === o.id ? novo! : x)));
    mostrar(msg);
  }

  async function simularPasso(o: Ocorrencia) {
    if (o.status === "em_triagem") return mudarPedido(o, (x) => fluxo.aprovar(x), "Simulado: aprovado e agendado.");
    if (o.status === "agendado") return mudarPedido(o, (x) => fluxo.iniciar(x), "Simulado: equipe em execução.");
    if (o.status === "em_execucao")
      return mudarPedido(
        o,
        async (x) => fluxo.concluir(x, (await fotoDeExemplo(x.categoria as Categoria, true, Math.floor(Math.random() * 3))).dataUrl),
        "Simulado: serviço concluído. Confira a foto do depois.",
      );
  }

  async function apagarMeusDados() {
    if (!confirm("Apagar todos os seus relatos e avaliações de teste deste aparelho? Isso não pode ser desfeito.")) return;
    await repo.apagarMeusDados(segredo(), dispId);
    // A avaliação também foi apagada: libera responder de novo.
    sessao.desmarcarAvaliou();
    setAvaliou(false);
    await carregar();
    mostrar("Seus dados de teste foram apagados.");
  }

  /* ---------------- telas ---------------- */

  let conteudo: React.ReactNode = null;
  let comNavegacao = false;

  if (tela === "carregando") conteudo = <div className="grid h-full place-items-center"><Logo tamanho="lg" /></div>;
  else if (tela === "aviso")
    conteudo = (
      <TelaAviso
        aoAceitar={() => {
          sessao.aceitarAviso();
          setTela(voltarDoAviso ?? (persona ? "inicio" : "entrada"));
          setVoltarDoAviso(null);
        }}
      />
    );
  else if (tela === "entrada" || !persona)
    conteudo = (
      <TelaEntrada
        aoEntrar={(p) => {
          sessao.definirPersona(p);
          setPersona(p);
          setTela("inicio");
        }}
      />
    );
  else if (tela === "camera" && ponto)
    conteudo = (
      <TelaCamera
        ponto={ponto}
        aoFechar={() => setTela("inicio")}
        aoCapturar={(foto, precisao, sugerida) => {
          setR({ foto, precisao, ponto, lat: ponto.lat, lng: ponto.lng, categoria: sugerida, sugerida, descricao: "", inicio: inicioCamera });
          setTela("confirmar");
        }}
      />
    );
  else if (tela === "confirmar" && r)
    conteudo = <TelaConfirmar r={r} mudar={(p) => setR((x) => (x ? { ...x, ...p } : x))} aoVoltar={abrirCamera} aoContinuar={continuar} />;
  else if (tela === "duplicata" && r && dup)
    conteudo = (
      <TelaDuplicata
        r={r}
        existente={dup.o}
        distancia={dup.d}
        aoVoltar={() => setTela("confirmar")}
        aoApoiar={() => setBio("apoio")}
        aoOutro={() => setBio("novo")}
      />
    );
  else if (tela === "enviado" && enviado)
    conteudo = (
      <TelaEnviado
        o={enviado.o}
        modo={enviado.modo}
        aoInicio={() => setTela("inicio")}
        aoAcompanhar={() => {
          setPedidoAberto(enviado.o.id);
          setTela("pedidos");
        }}
        aoAvaliar={avaliou ? undefined : () => setTela("avaliacao")}
      />
    );
  else if (tela === "avaliacao")
    conteudo = (
      <TelaAvaliacao
        aoVoltar={() => setTela("inicio")}
        aoEnviar={async (a) => {
          await repo.salvarAvaliacao({
            ...a,
            id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
            em: Date.now(),
            dispositivoId: dispId,
            dispositivo: matchMedia("(pointer: coarse)").matches ? "celular" : "computador",
          });
          sessao.marcarAvaliou();
          setAvaliou(true);
        }}
      />
    );
  else if (tela === "pedidos") {
    comNavegacao = true;
    conteudo = (
      <TelaPedidos
        key={pedidoAberto}
        meus={meus}
        abertoInicial={pedidoAberto}
        aoRegistrar={abrirCamera}
        aoSimular={simularPasso}
        aoConfirmar={(o) => mudarPedido(o, (x) => fluxo.confirmar(x), "Resolução confirmada. Obrigado!")}
        aoContestar={(o) => mudarPedido(o, (x) => fluxo.contestar(x), "Contestação registrada. O serviço foi reaberto.")}
      />
    );
  } else if (tela === "perfil") {
    comNavegacao = true;
    conteudo = (
      <Perfil
        persona={persona}
        avaliou={avaliou}
        simFalso={simFalso}
        modo={repo.modo}
        aoSimFalso={(v) => {
          sessao.definirSimularLocalFalso(v);
          setSimFalso(v);
        }}
        aoAvaliar={() => setTela("avaliacao")}
        aoAviso={() => {
          setVoltarDoAviso("perfil");
          setTela("aviso");
        }}
        aoApagar={apagarMeusDados}
        aoSair={() => {
          sessao.definirPersona(null);
          setPersona(null);
          setTela("entrada");
        }}
      />
    );
  } else {
    comNavegacao = true;
    conteudo = (
      <Inicio
        persona={persona}
        lista={lista}
        avaliou={avaliou}
        aoRegistrar={abrirCamera}
        aoAvaliar={() => setTela("avaliacao")}
        aoPedidos={() => setTela("pedidos")}
        abertosMeus={meus.filter(aberta).length}
      />
    );
  }

  return (
    <div className="relative mx-auto flex h-dvh max-w-[480px] flex-col overflow-hidden bg-white shadow-xl shadow-slate-300/40">
      <div className="relative min-h-0 flex-1">{conteudo}</div>
      {comNavegacao && <Navegacao tela={tela} ir={setTela} registrar={abrirCamera} />}
      {bio && <FolhaBiometria aoCancelar={() => setBio(null)} aoConfirmar={bio === "novo" ? enviarNovo : enviarApoio} />}
      {aviso && (
        <div className="subir absolute left-4 right-4 top-4 z-50 rounded-xl bg-tinta px-4 py-3 text-center text-[13px] font-medium text-white shadow-lg">
          {aviso}
        </div>
      )}
    </div>
  );
}

/* ---------------- navegação inferior ---------------- */

function Navegacao({ tela, ir, registrar }: { tela: Tela; ir: (t: Tela) => void; registrar: () => void }) {
  const item = (t: Tela, nome: string, Icone: typeof Home) => (
    <button onClick={() => ir(t)} className={`flex flex-1 flex-col items-center gap-0.5 pt-2 text-[10.5px] font-medium ${tela === t ? "text-marca" : "text-suave"}`}>
      <span className={`grid h-7 w-12 place-items-center rounded-full ${tela === t ? "bg-marca-clara" : ""}`}>
        <Icone className="h-5 w-5" />
      </span>
      {nome}
    </button>
  );
  return (
    <nav className="relative flex border-t border-slate-200 bg-white pb-[max(env(safe-area-inset-bottom),8px)]">
      {item("inicio", "Início", Home)}
      <button onClick={registrar} className="flex flex-1 flex-col items-center text-[10.5px] font-semibold text-marca">
        <span className="-mt-5 grid h-14 w-14 place-items-center rounded-full bg-marca text-white shadow-lg shadow-marca/30 ring-4 ring-white">
          <Camera className="h-6 w-6" />
        </span>
        Registrar
      </button>
      {item("pedidos", "Meus pedidos", ClipboardList)}
      {item("perfil", "Perfil", User)}
    </nav>
  );
}

/* ---------------- Início ---------------- */

function Inicio({
  persona,
  lista,
  avaliou,
  aoRegistrar,
  aoAvaliar,
  aoPedidos,
  abertosMeus,
}: {
  persona: Persona;
  lista: Ocorrencia[];
  avaliou: boolean;
  aoRegistrar: () => void;
  aoAvaliar: () => void;
  aoPedidos: () => void;
  abertosMeus: number;
}) {
  const abertas = lista.filter(aberta);
  const resolvidas = lista.filter((o) => o.status === "encerrado");
  const tempos = resolvidas
    .map((o) => (o.historico.find((e) => e.status === "encerrado")?.em ?? 0) - o.recebidaEm)
    .filter((t) => t > 0);
  const media = tempos.length ? tempos.reduce((a, b) => a + b, 0) / tempos.length / 86_400_000 : 0;
  const recentes = [...lista].filter((o) => o.selo !== "bloqueado" && o.status !== "recusado").sort((a, b) => b.recebidaEm - a.recebidaEm).slice(0, 5);

  return (
    <div className="sem-barra h-full overflow-y-auto bg-fundo">
      <header className="flex items-center justify-between bg-white px-4 pb-3 pt-4">
        <Logo tamanho="sm" />
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-suave">{NOMES_NIVEL[persona.nivel]}</span>
      </header>
      <div className="space-y-3 px-3 pb-4">
        <div className="rounded-2xl bg-gradient-to-br from-marca to-marca-escura p-4 text-white">
          <p className="text-[13px] opacity-85">Olá, {persona.nome.split(" ")[0]} <span className="opacity-70">(pessoa fictícia)</span></p>
          <p className="mt-1 text-[19px] font-bold leading-snug">Viu um problema na rua?</p>
          <p className="text-[12.5px] opacity-85">Fotografe, envie e acompanhe até a solução.</p>
          <button onClick={aoRegistrar} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-white py-3 text-[15px] font-semibold text-marca">
            <Camera className="h-5 w-5" /> Registrar agora
          </button>
        </div>

        {abertosMeus > 0 && (
          <button onClick={aoPedidos} className="flex w-full items-center justify-between rounded-xl bg-white p-3 text-left shadow-sm ring-1 ring-slate-200/70">
            <span className="text-[13.5px] font-medium">Você tem {abertosMeus} {abertosMeus === 1 ? "pedido aberto" : "pedidos abertos"}</span>
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </button>
        )}

        {!avaliou && <CartaoAvaliar aoAvaliar={aoAvaliar} />}

        <section className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200/70">
          <h2 className="text-[14px] font-semibold">Maravilha agora</h2>
          <p className="text-[11px] text-suave">Portal público (RF018): sem identificar quem relatou.</p>
          <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
            <Numero valor={String(abertas.length)} rotulo="abertas" />
            <Numero valor={String(resolvidas.length)} rotulo="resolvidas" />
            <Numero valor={media ? `${media.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} d` : "—"} rotulo="tempo médio" />
          </div>
          <div className="mt-3 h-40 overflow-hidden rounded-xl">
            <Mapa
              centro={CENTRO}
              zoom={15}
              className="h-full w-full"
              marcadores={abertas.map((o) => ({
                id: o.id,
                lat: o.lat,
                lng: o.lng,
                cor: o.selo === "verificado" ? "#1f8a4c" : o.selo === "em_analise" ? "#a86207" : "#c53030",
                tipo: "ponto" as const,
                rotulo: categoria(o.categoria).nome,
              }))}
            />
          </div>
        </section>

        <section className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200/70">
          <h2 className="mb-1 text-[14px] font-semibold">Relatos recentes</h2>
          <ul className="divide-y divide-slate-100">
            {recentes.map((o) => (
              <li key={o.id} className="flex items-center gap-3 py-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={o.miniatura} alt="" className="h-11 w-12 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold">{categoria(o.categoria).nome}</p>
                  <p className="flex items-center gap-1 truncate text-[11.5px] text-suave">
                    <MapPin className="h-3 w-3 shrink-0" /> {o.rua}, {o.bairro}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <SeloChip selo={o.selo} />
                  <StatusChip status={o.status} visao="cidadao" />
                </div>
              </li>
            ))}
          </ul>
        </section>
        <FaixaMvp />
      </div>
    </div>
  );
}

function Numero({ valor, rotulo }: { valor: string; rotulo: string }) {
  return (
    <div className="rounded-xl bg-fundo py-2">
      <p className="text-[18px] font-bold text-marca">{valor}</p>
      <p className="text-[11px] text-suave">{rotulo}</p>
    </div>
  );
}

/* ---------------- Perfil ---------------- */

function Perfil({
  persona,
  avaliou,
  simFalso,
  modo,
  aoSimFalso,
  aoAvaliar,
  aoAviso,
  aoApagar,
  aoSair,
}: {
  persona: Persona;
  avaliou: boolean;
  simFalso: boolean;
  modo: "local" | "nuvem";
  aoSimFalso: (v: boolean) => void;
  aoAvaliar: () => void;
  aoAviso: () => void;
  aoApagar: () => void;
  aoSair: () => void;
}) {
  const linha = "flex w-full items-center gap-3 px-4 py-3.5 text-left text-[14px]";
  return (
    <div className="sem-barra h-full overflow-y-auto bg-fundo">
      <header className="bg-white px-4 pb-5 pt-5">
        <h1 className="text-[22px] font-bold">Perfil</h1>
        <div className="mt-4 flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-marca-clara text-[15px] font-bold text-marca">
            {persona.nome.split(" ").map((x) => x[0]).join("").slice(0, 2)}
          </span>
          <div>
            <p className="text-[16px] font-semibold">{persona.nome}</p>
            <p className="text-[12.5px] text-suave">Pessoa fictícia · {NOMES_NIVEL[persona.nivel]}</p>
          </div>
        </div>
      </header>
      <div className="space-y-3 p-3">
        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
          <button onClick={aoAvaliar} className={linha}>
            <ClipboardList className="h-5 w-5 text-marca" />
            <span className="flex-1">{avaliou ? "Avaliar de novo" : "Avaliar o app"}</span>
            {avaliou && <span className="text-[12px] text-ok">enviada ✓</span>}
          </button>
          <a href={`${base}/painel/`} target="_blank" rel="noreferrer" className={linha}>
            <LayoutDashboard className="h-5 w-5 text-marca" />
            <span className="flex-1">Abrir o painel da prefeitura</span>
            <ExternalLink className="h-4 w-4 text-slate-400" />
          </a>
          <a href={`${base}/requisitos/`} target="_blank" rel="noreferrer" className={linha}>
            <FileText className="h-5 w-5 text-marca" />
            <span className="flex-1">Requisitos do MVP</span>
            <ExternalLink className="h-4 w-4 text-slate-400" />
          </a>
          <button onClick={aoAviso} className={linha}>
            <ShieldAlert className="h-5 w-5 text-marca" />
            <span className="flex-1">Ler o aviso de novo</span>
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
          <label className="flex cursor-pointer items-start gap-3 px-4 py-3.5">
            <input type="checkbox" checked={simFalso} onChange={(e) => aoSimFalso(e.target.checked)} className="mt-1 h-[18px] w-[18px] accent-[#c53030]" />
            <span>
              <span className="block text-[14px]">Testar a antifraude</span>
              <span className="block text-[12px] text-suave">
                Os próximos relatos fingem uma localização falsa e devem sair com o selo <b className="text-perigo">Bloqueado</b>.
              </span>
            </span>
          </label>
        </div>

        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
          <button onClick={aoSair} className={linha}>
            <LogOut className="h-5 w-5 text-suave" />
            <span className="flex-1">Trocar de pessoa fictícia</span>
          </button>
          <button onClick={aoApagar} className={`${linha} text-perigo`}>
            <Trash2 className="h-5 w-5" />
            <span className="flex-1">Apagar meus dados de teste</span>
          </button>
        </div>
        <p className="px-2 text-center text-[11px] text-suave">
          Dados: {modo === "nuvem" ? "compartilhados entre os testadores" : "guardados só neste navegador"} · versão MVP 1.0
        </p>
        <FaixaMvp />
      </div>
    </div>
  );
}

"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { App, Block, BlockFooter, BlockTitle, Button, Dialog, DialogButton, List, ListItem, Navbar, Page, Tabbar, TabbarLink, Toast, Toggle } from "konsta/react";
import {
  Camera,
  ClipboardList,
  ExternalLink,
  FileText,
  House,
  LayoutDashboard,
  LogOut,
  ShieldAlert,
  ShieldX,
  Trash2,
  User,
} from "lucide-react";
import { Logo } from "@/components/ui";
import { TelaAviso, TelaEntrada } from "./Entrada";
import { FolhaBiometria, ItemAvaliar, TelaCamera, TelaConfirmar, TelaDuplicata, TelaEnviado, type PontoTeste, type Rascunho } from "./Registro";
import { Estado, IconeAjuste, Iniciais, Miniatura, Rodape, Selo } from "./kit";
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

const Mapa = dynamic(() => import("@/components/Mapa"), { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-black/5" /> });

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
  const [confirmarApagar, setConfirmarApagar] = useState(false);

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
    setConfirmarApagar(false);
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

  if (tela === "carregando") conteudo = <Page className="grid place-items-center !bg-white"><Logo tamanho="lg" /></Page>;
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
        aoApagar={() => setConfirmarApagar(true)}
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
    <App theme="ios" safeAreas className="!min-h-0 bg-[#d9dce3]">
      <div className="relative mx-auto h-dvh max-w-[480px] overflow-hidden bg-[#f2f2f7] sm:shadow-2xl">
        {conteudo}
        {comNavegacao && <Navegacao tela={tela} ir={setTela} registrar={abrirCamera} />}
        <FolhaBiometria aberta={bio !== null} aoCancelar={() => setBio(null)} aoConfirmar={bio === "apoio" ? enviarApoio : enviarNovo} />
        <Toast position="center" opened={aviso !== null} className="!bottom-24">
          <span className="text-[14px]">{aviso}</span>
        </Toast>
        <Dialog
          opened={confirmarApagar}
          onBackdropClick={() => setConfirmarApagar(false)}
          title="Apagar dados de teste?"
          content="Seus relatos e avaliações de teste feitos neste aparelho serão apagados. Isso não pode ser desfeito."
          buttons={
            <>
              <DialogButton onClick={() => setConfirmarApagar(false)}>Cancelar</DialogButton>
              <DialogButton strong onClick={apagarMeusDados} className="!text-[#d70015]">
                Apagar
              </DialogButton>
            </>
          }
        />
      </div>
    </App>
  );
}

/* ---------------- navegação inferior ---------------- */

function Navegacao({ tela, ir, registrar }: { tela: Tela; ir: (t: Tela) => void; registrar: () => void }) {
  const icone = (I: typeof House) => <I className="h-6 w-6" strokeWidth={1.8} />;
  return (
    <Tabbar labels icons className="!absolute bottom-0 left-0">
      <TabbarLink active={tela === "inicio"} onClick={() => ir("inicio")} icon={icone(House)} label="Início" />
      <TabbarLink active={false} onClick={registrar} icon={icone(Camera)} label="Registrar" />
      <TabbarLink active={tela === "pedidos"} onClick={() => ir("pedidos")} icon={icone(ClipboardList)} label="Meus pedidos" />
      <TabbarLink active={tela === "perfil"} onClick={() => ir("perfil")} icon={icone(User)} label="Perfil" />
    </Tabbar>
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
    <Page className="pb-28">
      <Navbar
        large
        title={`Olá, ${persona.nome.split(" ")[0]}`}
        subtitle="Pessoa fictícia"
        right={<span className="pr-1 text-[13px] text-black/45">{NOMES_NIVEL[persona.nivel]}</span>}
      />
      <Block strong inset className="!mt-2 text-center">
        <p className="text-[17px] font-semibold">Viu um problema na rua?</p>
        <p className="mt-0.5 text-[14px] text-black/50">Fotografe, envie e acompanhe até a solução.</p>
        <Button large rounded className="mt-3" onClick={aoRegistrar}>
          <Camera className="mr-2 h-5 w-5" /> Registrar agora
        </Button>
      </Block>

      {(abertosMeus > 0 || !avaliou) && (
        <List strong inset dividers>
          {abertosMeus > 0 && (
            <ListItem
              link
              onClick={aoPedidos}
              media={
                <IconeAjuste cor="#ff9500">
                  <ClipboardList className="h-[18px] w-[18px]" />
                </IconeAjuste>
              }
              title="Meus pedidos abertos"
              after={String(abertosMeus)}
            />
          )}
          {!avaliou && <ItemAvaliar aoAvaliar={aoAvaliar} />}
        </List>
      )}

      <BlockTitle>Maravilha agora</BlockTitle>
      <List strong inset>
        <li className="grid grid-cols-3 divide-x divide-black/10 py-3 text-center">
          <Numero valor={String(abertas.length)} rotulo="abertas" />
          <Numero valor={String(resolvidas.length)} rotulo="resolvidas" />
          <Numero valor={media ? `${media.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} d` : "—"} rotulo="tempo médio" />
        </li>
        <li className="h-44 overflow-hidden">
          <Mapa
            centro={CENTRO}
            zoom={15}
            className="h-full w-full"
            marcadores={abertas.map((o) => ({
              id: o.id,
              lat: o.lat,
              lng: o.lng,
              cor: o.selo === "verificado" ? "#248a3d" : o.selo === "em_analise" ? "#b25000" : "#d70015",
              tipo: "ponto" as const,
              rotulo: categoria(o.categoria).nome,
            }))}
          />
        </li>
      </List>
      <BlockFooter>Portal público (RF018): mostra as ocorrências sem identificar quem relatou.</BlockFooter>

      <BlockTitle>Relatos recentes</BlockTitle>
      <List strong inset dividers>
        {recentes.map((o) => (
          <ListItem
            key={o.id}
            media={<Miniatura src={o.miniatura} />}
            title={categoria(o.categoria).nome}
            after={<Selo selo={o.selo} />}
            subtitle={
              <span className="text-black/50">
                {o.rua}, {o.bairro}
              </span>
            }
            text={<Estado status={o.status} />}
          />
        ))}
      </List>
      <Rodape />
    </Page>
  );
}

function Numero({ valor, rotulo }: { valor: string; rotulo: string }) {
  return (
    <div>
      <p className="text-[22px] font-semibold tabular-nums">{valor}</p>
      <p className="text-[12px] text-black/45">{rotulo}</p>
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
  const externo = <ExternalLink className="h-4 w-4 text-black/25" />;
  return (
    <Page className="pb-28">
      <Navbar large title="Perfil" />
      <List strong inset>
        <ListItem
          media={<Iniciais nome={persona.nome} tamanho={56} />}
          title={<span className="text-[19px] font-semibold">{persona.nome}</span>}
          subtitle={<span className="text-black/50">Pessoa fictícia · {NOMES_NIVEL[persona.nivel]}</span>}
        />
      </List>

      <List strong inset dividers>
        <ListItem
          link
          onClick={aoAvaliar}
          media={
            <IconeAjuste cor="#1e4fa3">
              <ClipboardList className="h-[18px] w-[18px]" />
            </IconeAjuste>
          }
          title={avaliou ? "Avaliar de novo" : "Avaliar o app"}
          after={avaliou ? "enviada" : undefined}
        />
        <ListItem
          link
          href={`${base}/painel/`}
          target="_blank"
          chevronIcon={externo}
          media={
            <IconeAjuste cor="#5856d6">
              <LayoutDashboard className="h-[18px] w-[18px]" />
            </IconeAjuste>
          }
          title="Abrir o painel da prefeitura"
        />
        <ListItem
          link
          href={`${base}/requisitos/`}
          target="_blank"
          chevronIcon={externo}
          media={
            <IconeAjuste cor="#8e8e93">
              <FileText className="h-[18px] w-[18px]" />
            </IconeAjuste>
          }
          title="Requisitos do MVP"
        />
        <ListItem
          link
          onClick={aoAviso}
          media={
            <IconeAjuste cor="#34c759">
              <ShieldAlert className="h-[18px] w-[18px]" />
            </IconeAjuste>
          }
          title="Ler o aviso de novo"
        />
      </List>

      <List strong inset>
        <ListItem
          label
          media={
            <IconeAjuste cor="#ff3b30">
              <ShieldX className="h-[18px] w-[18px]" />
            </IconeAjuste>
          }
          title="Testar a antifraude"
          after={<Toggle component="div" checked={simFalso} onChange={() => aoSimFalso(!simFalso)} />}
        />
      </List>
      <BlockFooter>Com esta opção ligada, os próximos relatos fingem uma localização falsa e devem sair com o selo Bloqueado.</BlockFooter>

      <List strong inset dividers>
        <ListItem
          link
          onClick={aoSair}
          media={
            <IconeAjuste cor="#8e8e93">
              <LogOut className="h-[18px] w-[18px]" />
            </IconeAjuste>
          }
          title="Trocar de pessoa fictícia"
        />
        <ListItem
          link
          onClick={aoApagar}
          chevron={false}
          media={
            <IconeAjuste cor="#ff3b30">
              <Trash2 className="h-[18px] w-[18px]" />
            </IconeAjuste>
          }
          title={<span className="text-[#d70015]">Apagar meus dados de teste</span>}
        />
      </List>
      <BlockFooter>
        Dados: {modo === "nuvem" ? "compartilhados entre os testadores" : "guardados só neste navegador"} · versão MVP 1.1
      </BlockFooter>
      <Rodape />
    </Page>
  );
}

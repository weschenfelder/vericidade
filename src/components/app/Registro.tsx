"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Block, BlockFooter, BlockTitle, Button, Chip, Link, List, ListInput, ListItem, Navbar, NavbarBackLink, Page, Sheet } from "konsta/react";
import { CheckCircle2, ChevronRight, Clock, Crosshair, Fingerprint, ImageIcon, Info, MapPin, RefreshCw, ThumbsUp, X, XCircle } from "lucide-react";
import { CATEGORIAS, categoria, PRECISAO_MAXIMA, RAIO_AJUSTE } from "@/lib/dados";
import { capturarDoVideo, fotoDeExemplo, type FotoPronta } from "@/lib/foto";
import { fmtData } from "@/lib/verificacao";
import type { Categoria, Ocorrencia } from "@/lib/tipos";
import { COR_SELO, Estado, Miniatura, Rodape, Selo } from "./kit";

const Mapa = dynamic(() => import("@/components/Mapa"), { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-black/5" /> });

export interface PontoTeste {
  lat: number;
  lng: number;
  rua: string;
  bairro: string;
}

export interface Rascunho {
  foto: FotoPronta;
  precisao: number | null;
  ponto: PontoTeste;
  lat: number;
  lng: number;
  categoria: Categoria;
  sugerida: Categoria;
  descricao: string;
  inicio: number;
}

/** Folha inferior do app, limitada à largura do celular quando aberta no computador. */
export function Folha({ aberta, aoFechar, children }: { aberta: boolean; aoFechar?: () => void; children: React.ReactNode }) {
  return (
    <Sheet className="w-full max-w-[480px] rounded-t-2xl pb-safe sm:left-1/2 sm:-translate-x-1/2" opened={aberta} onBackdropClick={aoFechar}>
      {children}
    </Sheet>
  );
}

/* ---------------- câmera ---------------- */

export function TelaCamera({
  ponto,
  aoCapturar,
  aoFechar,
}: {
  ponto: PontoTeste;
  aoCapturar: (f: FotoPronta, precisao: number | null, sugerida: Categoria) => void;
  aoFechar: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const fluxo = useRef<MediaStream | null>(null);
  const [frontal, setFrontal] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pronta, setPronta] = useState(false);
  const [precisao, setPrecisao] = useState<number | null>(null);
  const [gps, setGps] = useState<"buscando" | "ok" | "negado">("buscando");
  const [agora, setAgora] = useState(Date.now());
  const [exemplos, setExemplos] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 1000);
    let id: number | null = null;
    if ("geolocation" in navigator) {
      id = navigator.geolocation.watchPosition(
        (p) => {
          // Só a precisão sai daqui. As coordenadas reais são descartadas.
          setPrecisao(p.coords.accuracy);
          setGps("ok");
        },
        () => setGps("negado"),
        { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
      );
    } else setGps("negado");
    return () => {
      clearInterval(t);
      if (id != null) navigator.geolocation.clearWatch(id);
    };
  }, []);

  useEffect(() => {
    let cancelado = false;
    (async () => {
      setPronta(false);
      fluxo.current?.getTracks().forEach((t) => t.stop());
      if (!navigator.mediaDevices?.getUserMedia) {
        setErro("Este navegador não libera a câmera (é preciso abrir o app em HTTPS).");
        return;
      }
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: frontal ? "user" : "environment" }, width: { ideal: 1280 }, height: { ideal: 960 } },
          audio: false,
        });
        if (cancelado) return s.getTracks().forEach((t) => t.stop());
        fluxo.current = s;
        if (video.current) {
          video.current.srcObject = s;
          await video.current.play().catch(() => {});
        }
        setErro(null);
        setPronta(true);
      } catch {
        setErro("Câmera não autorizada ou indisponível.");
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [frontal]);

  useEffect(() => () => fluxo.current?.getTracks().forEach((t) => t.stop()), []);

  async function fotografar() {
    if (!video.current || ocupado) return;
    setOcupado(true);
    const f = await capturarDoVideo(video.current);
    fluxo.current?.getTracks().forEach((t) => t.stop());
    aoCapturar(f, precisao, "buraco");
  }

  async function usarExemplo(c: Categoria) {
    setOcupado(true);
    const f = await fotoDeExemplo(c, false, Math.floor(Math.random() * 3));
    fluxo.current?.getTracks().forEach((t) => t.stop());
    aoCapturar(f, precisao, c);
  }

  const gpsBom = gps === "ok" && precisao != null && precisao <= PRECISAO_MAXIMA;
  const corGps = gpsBom ? "text-[#30d158]" : gps === "ok" ? "text-[#ffd60a]" : "text-white/60";

  return (
    <div className="absolute inset-0 flex flex-col bg-black text-white">
      <video ref={video} playsInline muted className={`absolute inset-0 h-full w-full object-cover ${frontal ? "-scale-x-100" : ""}`} />
      {!pronta && !erro && <div className="absolute inset-0 grid place-items-center text-[15px] text-white/70">Abrindo a câmera…</div>}

      <div className="relative z-10 bg-black/55 px-4 pb-3 pt-[max(env(safe-area-inset-top),14px)] backdrop-blur-md">
        <div className="flex items-center justify-between gap-3">
          <button onClick={aoFechar} aria-label="Fechar câmera" className="grid h-9 w-9 place-items-center rounded-full bg-white/15">
            <X className="h-5 w-5" />
          </button>
          <span className={`flex items-center gap-1.5 text-[13px] font-semibold ${corGps}`}>
            <Crosshair className="h-4 w-4" />
            {gps === "ok" && precisao != null ? `GPS ±${Math.round(precisao)} m` : gps === "buscando" ? "Buscando GPS…" : "GPS indisponível"}
          </span>
          <span className="flex items-center gap-1 text-[13px] tabular-nums text-white/85">
            <Clock className="h-4 w-4" /> {new Date(agora).toLocaleTimeString("pt-BR")}
          </span>
        </div>
        <p className="mt-2 flex items-center justify-center gap-1.5 text-[13px] text-white/85">
          <MapPin className="h-3.5 w-3.5" /> {ponto.rua}, {ponto.bairro} <span className="text-white/50">(ponto de teste)</span>
        </p>
      </div>

      {erro && (
        <div className="relative z-10 mx-4 mt-6 rounded-2xl bg-white p-4 text-black">
          <p className="text-[15px] font-semibold">{erro}</p>
          <p className="mt-1 text-[13px] text-black/55">Sem problema: use uma foto de exemplo fictícia para continuar o teste.</p>
          <Button large rounded className="mt-3" onClick={() => setExemplos(true)}>
            Escolher foto de exemplo
          </Button>
        </div>
      )}

      <div className="pointer-events-none relative flex flex-1 items-center justify-center">
        {pronta && (
          <div className="relative h-56 w-64">
            {["left-0 top-0 border-l-[3px] border-t-[3px]", "right-0 top-0 border-r-[3px] border-t-[3px]", "bottom-0 left-0 border-b-[3px] border-l-[3px]", "bottom-0 right-0 border-b-[3px] border-r-[3px]"].map(
              (c) => (
                <span key={c} className={`absolute h-7 w-7 border-[#ffd60a] ${c}`} />
              ),
            )}
          </div>
        )}
      </div>

      <div className="relative z-10 bg-black/55 px-6 pb-[max(env(safe-area-inset-bottom),20px)] pt-4 backdrop-blur-md">
        <p className="mb-1 flex items-center justify-center gap-1.5 text-[12.5px] text-white/75">
          <Info className="h-3.5 w-3.5" /> Só fotos tiradas agora, pelo app. Sem galeria.
        </p>
        <p className="mb-4 text-center text-[13px] font-semibold text-[#ffd60a]">FOTO</p>
        <div className="flex items-center justify-between">
          <button onClick={() => setExemplos(true)} className="flex w-16 flex-col items-center gap-1 text-[11px] text-white/85">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-white/15"><ImageIcon className="h-5 w-5" /></span>
            Exemplo
          </button>
          <button
            onClick={fotografar}
            disabled={!pronta || ocupado}
            aria-label="Fotografar"
            className="grid h-[76px] w-[76px] place-items-center rounded-full border-[4px] border-white disabled:opacity-40"
          >
            <span className="h-[62px] w-[62px] rounded-full bg-white transition active:scale-90" />
          </button>
          <button onClick={() => setFrontal((f) => !f)} className="flex w-16 flex-col items-center gap-1 text-[11px] text-white/85">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-white/15"><RefreshCw className="h-5 w-5" /></span>
            Virar
          </button>
        </div>
      </div>

      <Folha aberta={exemplos} aoFechar={() => setExemplos(false)}>
        <div className="text-black">
          <div className="flex items-center justify-between px-4 pb-1 pt-4">
            <h2 className="text-[17px] font-semibold">Foto de exemplo (fictícia)</h2>
            <Link onClick={() => setExemplos(false)}>Fechar</Link>
          </div>
          <BlockFooter className="!mt-1">A foto é desenhada na hora e recebe data, hora e hash, como uma foto real.</BlockFooter>
          <List strong inset dividers className="!mb-8">
            {CATEGORIAS.map((c) => (
              <ListItem key={c.id} link onClick={() => !ocupado && usarExemplo(c.id)} title={c.nome} />
            ))}
          </List>
        </div>
      </Folha>
    </div>
  );
}

/* ---------------- confirmar relato ---------------- */

export function TelaConfirmar({
  r,
  mudar,
  aoContinuar,
  aoVoltar,
}: {
  r: Rascunho;
  mudar: (p: Partial<Rascunho>) => void;
  aoContinuar: () => void;
  aoVoltar: () => void;
}) {
  return (
    <Page className="flex flex-col">
      <Navbar title="Confirmar relato" left={<NavbarBackLink text="Câmera" showText onClick={aoVoltar} />} />
      <div className="flex-1">
        <List strong inset className="!mt-4">
          <ListItem
            media={<Miniatura src={r.foto.miniatura} l={64} a={52} />}
            title={r.foto.exemplo ? "Foto de exemplo" : "Foto tirada agora"}
            subtitle={<span className="text-black/50">{fmtData(r.foto.em)} às {new Date(r.foto.em).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} · câmera do app</span>}
          />
        </List>

        <BlockTitle>Categoria</BlockTitle>
        <Block strong inset className="!py-3">
          <div className="flex flex-wrap gap-2">
            {CATEGORIAS.map((c) => {
              const ativo = r.categoria === c.id;
              return (
                <Chip
                  key={c.id}
                  component="button"
                  onClick={() => mudar({ categoria: c.id })}
                  outline={!ativo}
                  className={`!m-0 !h-8 !px-3 !text-[14px] ${ativo ? "!bg-primary !text-white" : ""}`}
                >
                  {c.curto}
                  {c.id === r.sugerida && <span className={`ml-1.5 text-[11px] ${ativo ? "text-white/80" : "text-primary"}`}>sugerido</span>}
                </Chip>
              );
            })}
          </div>
        </Block>
        <BlockFooter>A sugestão automática pela foto (RF005) é simulada no MVP{r.foto.exemplo ? " e usa a categoria da foto de exemplo" : ""}. Confirme ou troque.</BlockFooter>

        <BlockTitle>Local</BlockTitle>
        <List strong inset>
          <div className="h-44 overflow-hidden">
            <Mapa
              centro={[r.ponto.lat, r.ponto.lng]}
              zoom={18}
              className="h-full w-full"
              circulos={[{ lat: r.ponto.lat, lng: r.ponto.lng, raio: RAIO_AJUSTE, cor: "#1e4fa3", tracejado: true }]}
              arrastavel={{ lat: r.lat, lng: r.lng, ancora: [r.ponto.lat, r.ponto.lng], raioMax: RAIO_AJUSTE, aoMover: (lat, lng) => mudar({ lat, lng }) }}
            />
          </div>
          <ListItem media={<MapPin className="h-5 w-5 text-primary" />} title={`${r.ponto.rua}, ${r.ponto.bairro}`} subtitle={<span className="text-black/50">Maravilha – SC · ponto fictício de teste</span>} />
        </List>
        <BlockFooter>Arraste o pino para ajustar (até {RAIO_AJUSTE} m). Sua localização real não é enviada.</BlockFooter>

        <BlockTitle>Descrição (opcional)</BlockTitle>
        <List strong inset>
          <ListInput
            type="textarea"
            value={r.descricao}
            maxLength={200}
            placeholder="Ex.: buraco grande perto da faixa de pedestres"
            inputClassName="!h-24 resize-none"
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => mudar({ descricao: e.target.value })}
          />
        </List>
        <BlockFooter>{r.descricao.length}/200 · não escreva nomes, telefones ou outros dados pessoais.</BlockFooter>
      </div>
      <div className="sticky bottom-0 z-10 border-t border-black/10 bg-[#f2f2f7]/95 pt-3 backdrop-blur">
        <Block className="!my-0">
          <Button large rounded onClick={aoContinuar}>
            Continuar
          </Button>
        </Block>
        <Rodape />
      </div>
    </Page>
  );
}

/* ---------------- já existe aqui? ---------------- */

export function TelaDuplicata({
  r,
  existente,
  distancia,
  aoApoiar,
  aoOutro,
  aoVoltar,
}: {
  r: Rascunho;
  existente: Ocorrencia;
  distancia: number;
  aoApoiar: () => void;
  aoOutro: () => void;
  aoVoltar: () => void;
}) {
  return (
    <Page className="flex flex-col">
      <Navbar title="Relato parecido" left={<NavbarBackLink text="Voltar" showText onClick={aoVoltar} />} />
      <div className="flex-1">
        <div className="px-4 pt-5">
          <h1 className="text-[26px] font-bold leading-tight tracking-tight">Já existe um relato aqui</h1>
          <p className="mt-1 text-[15px] text-black/55">
            Há 1 ocorrência aberta da mesma categoria a {Math.round(distancia)} m de você.
          </p>
        </div>
        <List strong inset>
          <div className="h-44 overflow-hidden">
            <Mapa
              centro={[r.lat, r.lng]}
              zoom={18}
              enquadrar
              className="h-full w-full"
              linhas={[[[r.lat, r.lng], [existente.lat, existente.lng]]]}
              marcadores={[
                { id: "voce", lat: r.lat, lng: r.lng, cor: "#1e4fa3", tipo: "voce", rotulo: "Você" },
                { id: existente.id, lat: existente.lat, lng: existente.lng, cor: "#b25000", rotulo: `${Math.round(distancia)} m` },
              ]}
            />
          </div>
          <ListItem
            media={<Miniatura src={existente.miniatura} l={64} a={52} />}
            title={categoria(existente.categoria).nome}
            after={<Estado status={existente.status} />}
            subtitle={<span className="protocolo text-black/50">{existente.protocolo}</span>}
            text={
              <span className="text-black/50">
                Aberta em {fmtData(existente.recebidaEm)} · {existente.apoios.length} {existente.apoios.length === 1 ? "apoio" : "apoios"}
              </span>
            }
          />
        </List>
        <BlockFooter>Azul: seu local. Laranja: ocorrência existente. Apoiar aumenta a prioridade e evita relatos repetidos.</BlockFooter>
      </div>
      <div className="sticky bottom-0 z-10 border-t border-black/10 bg-[#f2f2f7]/95 pt-3 backdrop-blur">
        <Block className="!my-0 space-y-2">
          <Button large rounded onClick={aoApoiar}>
            <ThumbsUp className="mr-2 h-5 w-5" /> Eu também vi (+1 apoio)
          </Button>
          <Button large rounded clear onClick={aoOutro}>
            É outro problema, continuar meu relato
          </Button>
        </Block>
        <Rodape />
      </div>
    </Page>
  );
}

/* ---------------- confirmação biométrica (simulada) ---------------- */

export function FolhaBiometria({ aberta, aoConfirmar, aoCancelar }: { aberta: boolean; aoConfirmar: () => Promise<void>; aoCancelar: () => void }) {
  const [estado, setEstado] = useState<"espera" | "lendo" | "enviando">("espera");
  useEffect(() => {
    if (aberta) setEstado("espera");
  }, [aberta]);
  async function tocar() {
    setEstado("lendo");
    await new Promise((r) => setTimeout(r, 900));
    setEstado("enviando");
    await aoConfirmar();
  }
  return (
    <Folha aberta={aberta} aoFechar={estado === "espera" ? aoCancelar : undefined}>
      <div className="px-6 pb-8 pt-6 text-center">
        <h2 className="text-[19px] font-semibold">Confirme o envio</h2>
        <p className="mt-1 text-[15px] text-black/55">Use a biometria do aparelho (digital ou rosto).</p>
        <button
          onClick={tocar}
          disabled={estado !== "espera"}
          className={`mx-auto mt-6 grid h-24 w-24 place-items-center rounded-full transition ${estado === "espera" ? "bg-primary/10 text-primary" : "bg-[#248a3d]/12 text-[#248a3d]"}`}
          aria-label="Tocar para confirmar com a biometria"
        >
          <Fingerprint className={`h-14 w-14 ${estado === "lendo" ? "animate-pulse" : ""}`} strokeWidth={1.5} />
        </button>
        <p className="mt-4 text-[15px] font-medium">
          {estado === "espera" ? "Toque no sensor para confirmar" : estado === "lendo" ? "Lendo biometria…" : "Enviando relato…"}
        </p>
        <p className="mt-1 text-[12px] text-black/45">No MVP esta etapa é simulada; nenhum dado biométrico é lido ou guardado.</p>
        {estado === "espera" && (
          <Button clear large rounded className="mt-4" onClick={aoCancelar}>
            Cancelar
          </Button>
        )}
      </div>
    </Folha>
  );
}

/* ---------------- envio e selo ---------------- */

export function TelaEnviado({
  o,
  modo,
  aoAcompanhar,
  aoInicio,
  aoAvaliar,
}: {
  o: Ocorrencia;
  modo: "novo" | "apoio";
  aoAcompanhar: () => void;
  aoInicio: () => void;
  aoAvaliar?: () => void;
}) {
  const [copiado, setCopiado] = useState(false);
  async function copiar() {
    try {
      await navigator.clipboard.writeText(o.protocolo);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1500);
    } catch {
      /* área de transferência bloqueada: ignora */
    }
  }

  if (modo === "apoio") {
    return (
      <Page className="flex flex-col">
        <div className="flex-1 px-6 pt-20 text-center">
          <ThumbsUp className="mx-auto h-14 w-14 text-[#248a3d]" strokeWidth={1.6} />
          <h1 className="mt-4 text-[26px] font-bold tracking-tight">Apoio registrado</h1>
          <p className="protocolo mt-1 text-[17px] font-semibold text-primary">{o.protocolo}</p>
          <p className="mt-3 text-[15px] text-black/55">
            Agora são {o.apoios.length} apoios. Cada apoio aumenta a prioridade da ocorrência na fila da prefeitura.
          </p>
        </div>
        {aoAvaliar && (
          <List strong inset>
            <ItemAvaliar aoAvaliar={aoAvaliar} />
          </List>
        )}
        <Block>
          <Button large rounded onClick={aoInicio}>
            Voltar ao início
          </Button>
        </Block>
        <Rodape />
      </Page>
    );
  }

  const segundos = o.tempoRegistroMs ? Math.round(o.tempoRegistroMs / 1000) : null;
  return (
    <Page className="flex flex-col">
      <div className="flex-1">
        <div className="px-6 pt-10 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-[#248a3d]" strokeWidth={1.6} />
          <h1 className="mt-3 text-[26px] font-bold tracking-tight">Relato enviado</h1>
          <p className="mt-1 flex items-center justify-center gap-1 text-[13px] text-black/50">
            <Fingerprint className="h-3.5 w-3.5" /> Envio confirmado com a biometria do aparelho
          </p>
          <div className="mt-4">
            <Selo selo={o.selo} grande />
          </div>
          {o.selo !== "verificado" && (
            <p className="mx-auto mt-2 max-w-[300px] text-[13px] text-black/55">
              {o.selo === "em_analise"
                ? "Uma verificação não passou. Um servidor revisa o relato antes de encaminhar."
                : "Uma verificação grave falhou. Um servidor revisa e você recebe a resposta com o motivo."}
            </p>
          )}
        </div>

        <List strong inset dividers>
          <ListItem
            header="Protocolo"
            title={<span className="protocolo text-[20px] font-semibold text-primary">{o.protocolo}</span>}
            after={
              <Button small rounded tonal inline onClick={copiar}>
                {copiado ? "Copiado" : "Copiar"}
              </Button>
            }
          />
          <ListItem title="Prazo de resposta" after={fmtData(o.prazo)} />
          {segundos != null && <ListItem title="Tempo de registro" after={`${segundos} s`} />}
        </List>

        <BlockTitle>Verificações</BlockTitle>
        <List strong inset dividers>
          {o.verificacoes.map((v) => (
            <ListItem
              key={v.chave}
              media={
                v.ok ? (
                  <CheckCircle2 className="h-5 w-5" style={{ color: COR_SELO.verificado }} />
                ) : (
                  <XCircle className="h-5 w-5" style={{ color: v.grave ? COR_SELO.bloqueado : COR_SELO.em_analise }} />
                )
              }
              title={v.nome}
              text={<span className="text-black/50">{v.detalhe}</span>}
            />
          ))}
        </List>

        {aoAvaliar && (
          <List strong inset>
            <ItemAvaliar aoAvaliar={aoAvaliar} />
          </List>
        )}
      </div>
      <div className="sticky bottom-0 z-10 border-t border-black/10 bg-[#f2f2f7]/95 pt-3 backdrop-blur">
        <Block className="!my-0 space-y-1">
          <Button large rounded onClick={aoAcompanhar}>
            Acompanhar pedido
          </Button>
          <Button large rounded clear onClick={aoInicio}>
            Voltar ao início
          </Button>
        </Block>
        <Rodape />
      </div>
    </Page>
  );
}

/** Convite para a avaliação, como item de lista. */
export function ItemAvaliar({ aoAvaliar }: { aoAvaliar: () => void }) {
  return (
    <ListItem
      link
      onClick={aoAvaliar}
      media={
        <span className="grid h-[29px] w-[29px] place-items-center rounded-[7px] bg-primary text-white">
          <CheckCircle2 className="h-[18px] w-[18px]" />
        </span>
      }
      title="Avalie o app (1 minuto)"
      subtitle={<span className="text-black/50">10 perguntas rápidas e anônimas</span>}
      chevronIcon={<ChevronRight className="h-4 w-4 text-black/25" />}
    />
  );
}

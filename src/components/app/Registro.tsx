"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Camera,
  CheckCircle2,
  Clock,
  Copy,
  Crosshair,
  Fingerprint,
  ImageIcon,
  Info,
  MapPin,
  Move,
  RefreshCw,
  ThumbsUp,
  Timer,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { FaixaMvp, SeloChip, StatusChip } from "@/components/ui";
import { CATEGORIAS, categoria, PRECISAO_MAXIMA, RAIO_AJUSTE } from "@/lib/dados";
import { capturarDoVideo, fotoDeExemplo, type FotoPronta } from "@/lib/foto";
import { fmtData } from "@/lib/verificacao";
import type { Categoria, Ocorrencia } from "@/lib/tipos";

const Mapa = dynamic(() => import("@/components/Mapa"), { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-slate-200" /> });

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

/* ---------------- Tela 02: câmera ---------------- */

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

  const corGps = gps === "ok" && precisao != null && precisao <= PRECISAO_MAXIMA ? "bg-ok" : gps === "ok" ? "bg-alerta" : "bg-slate-500";

  return (
    <div className="relative flex h-full flex-col bg-black text-white">
      <video ref={video} playsInline muted className={`absolute inset-0 h-full w-full object-cover ${frontal ? "-scale-x-100" : ""}`} />
      {!pronta && !erro && <div className="absolute inset-0 grid place-items-center text-sm text-white/70">Abrindo a câmera…</div>}

      <div className="relative z-10 space-y-2 bg-gradient-to-b from-black/70 to-transparent px-4 pb-6 pt-4">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 text-[12px] font-medium backdrop-blur">
            <MapPin className="h-3.5 w-3.5" /> {ponto.rua}, {ponto.bairro} <span className="opacity-70">(teste)</span>
          </span>
          <button onClick={aoFechar} aria-label="Fechar câmera" className="rounded-full bg-black/45 p-2 backdrop-blur">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ${corGps}`}>
            <Crosshair className="h-3.5 w-3.5" />
            {gps === "ok" && precisao != null ? `GPS ±${Math.round(precisao)} m` : gps === "buscando" ? "Buscando GPS…" : "GPS indisponível"}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 text-[12px] font-medium backdrop-blur">
            <Clock className="h-3.5 w-3.5" /> {new Date(agora).toLocaleString("pt-BR")}
          </span>
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-marca/90 px-3 py-2 text-[12px] font-medium">
          <Info className="h-4 w-4 shrink-0" /> Só são aceitas fotos tiradas agora, pelo app. Sem galeria.
        </div>
      </div>

      {erro && (
        <div className="relative z-10 mx-4 mt-6 rounded-2xl bg-white p-4 text-tinta">
          <p className="text-[14px] font-semibold">{erro}</p>
          <p className="mt-1 text-[12.5px] text-suave">Sem problema: use uma foto de exemplo fictícia para continuar o teste.</p>
          <button onClick={() => setExemplos(true)} className="mt-3 w-full rounded-xl bg-marca py-3 text-[14px] font-semibold text-white">
            Escolher foto de exemplo
          </button>
        </div>
      )}

      {pronta && (
        <div className="pointer-events-none relative z-0 flex flex-1 items-center justify-center">
          <div className="relative h-56 w-64">
            {["left-0 top-0 border-l-4 border-t-4", "right-0 top-0 border-r-4 border-t-4", "bottom-0 left-0 border-b-4 border-l-4", "bottom-0 right-0 border-b-4 border-r-4"].map(
              (c) => (
                <span key={c} className={`absolute h-8 w-8 rounded-sm border-white/90 ${c}`} />
              ),
            )}
          </div>
        </div>
      )}
      {!pronta && <div className="flex-1" />}

      <div className="relative z-10 bg-gradient-to-t from-black/80 to-transparent px-6 pb-6 pt-8">
        <p className="mb-4 text-center text-[13px] font-medium">Enquadre o problema e toque para fotografar</p>
        <div className="flex items-center justify-between">
          <button onClick={() => setExemplos(true)} className="flex w-16 flex-col items-center gap-1 text-[10.5px] text-white/85">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-white/15"><ImageIcon className="h-5 w-5" /></span>
            Exemplo
          </button>
          <button
            onClick={fotografar}
            disabled={!pronta || ocupado}
            aria-label="Fotografar"
            className="grid h-[74px] w-[74px] place-items-center rounded-full border-4 border-white disabled:opacity-40"
          >
            <span className="h-[58px] w-[58px] rounded-full bg-white" />
          </button>
          <button onClick={() => setFrontal((f) => !f)} className="flex w-16 flex-col items-center gap-1 text-[10.5px] text-white/85">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-white/15"><RefreshCw className="h-5 w-5" /></span>
            Virar
          </button>
        </div>
      </div>

      {exemplos && (
        <div className="absolute inset-0 z-30 flex items-end bg-black/50" onClick={() => setExemplos(false)}>
          <div className="subir w-full rounded-t-3xl bg-white px-5 pb-6 pt-4 text-tinta" onClick={(e) => e.stopPropagation()}>
            <div className="mb-1 flex items-center justify-between">
              <h2 className="text-[16px] font-bold">Foto de exemplo (fictícia)</h2>
              <button onClick={() => setExemplos(false)} aria-label="Fechar" className="rounded-full p-1.5 text-suave hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-[12.5px] text-suave">A foto é desenhada na hora e recebe data, hora e hash, como uma foto real.</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {CATEGORIAS.map((c) => (
                <button
                  key={c.id}
                  disabled={ocupado}
                  onClick={() => usarExemplo(c.id)}
                  className="rounded-xl border border-slate-200 px-2 py-3 text-[12.5px] font-medium hover:border-marca/50 hover:bg-marca-clara/40"
                >
                  {c.curto}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Tela 03: confirmar relato ---------------- */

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
    <div className="flex h-full flex-col bg-white">
      <header className="flex items-center gap-2 border-b border-slate-100 px-3 py-3">
        <button onClick={aoVoltar} aria-label="Voltar" className="rounded-full p-1.5 hover:bg-slate-100">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="whitespace-nowrap text-[17px] font-bold">Confirmar relato</h1>
      </header>
      <div className="sem-barra flex-1 space-y-5 overflow-y-auto px-4 pb-4 pt-4">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={r.foto.miniatura} alt="Foto do problema" className="h-16 w-20 rounded-lg object-cover" />
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-marca-clara px-2.5 py-1 text-[11.5px] font-semibold text-marca">
              <Camera className="h-3.5 w-3.5" /> {r.foto.exemplo ? "Foto de exemplo" : "Foto tirada agora"} · {new Date(r.foto.em).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
            </span>
            <p className="mt-1 text-[11.5px] text-suave">{fmtData(r.foto.em)} · câmera do app</p>
          </div>
        </div>

        <section>
          <h2 className="mb-2 text-[13px] font-semibold">Categoria</h2>
          <div className="flex flex-wrap gap-2">
            {CATEGORIAS.map((c) => {
              const ativo = r.categoria === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => mudar({ categoria: c.id })}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-medium ${
                    ativo ? "border-marca bg-marca text-white" : "border-slate-200 text-tinta hover:border-slate-300"
                  }`}
                >
                  {ativo && <CheckCircle2 className="h-3.5 w-3.5" />}
                  {c.curto}
                  {c.id === r.sugerida && (
                    <span className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold ${ativo ? "bg-white/20" : "bg-marca-clara text-marca"}`}>
                      sugerido
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-[11px] text-suave">
            A sugestão automática pela foto (RF005) é simulada no MVP{r.foto.exemplo ? ": usa a categoria da foto de exemplo." : "."} Confirme ou troque.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-[13px] font-semibold">Local</h2>
          <div className="h-44 overflow-hidden rounded-xl border border-slate-200">
            <Mapa
              centro={[r.ponto.lat, r.ponto.lng]}
              zoom={18}
              className="h-full w-full"
              circulos={[{ lat: r.ponto.lat, lng: r.ponto.lng, raio: RAIO_AJUSTE, cor: "#1e4fa3", tracejado: true }]}
              arrastavel={{ lat: r.lat, lng: r.lng, ancora: [r.ponto.lat, r.ponto.lng], raioMax: RAIO_AJUSTE, aoMover: (lat, lng) => mudar({ lat, lng }) }}
            />
          </div>
          <p className="mt-1.5 flex items-center gap-1.5 text-[11.5px] text-suave">
            <Move className="h-3.5 w-3.5" /> Arraste o pino para ajustar (até {RAIO_AJUSTE} m).
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-[13px] font-semibold">
            <MapPin className="h-4 w-4 text-marca" /> {r.ponto.rua}, {r.ponto.bairro}, Maravilha – SC
          </p>
          <p className="ml-5 text-[11px] text-suave">Ponto fictício de teste. Sua localização real não é enviada.</p>
        </section>

        <section>
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-[13px] font-semibold">
              Descrição <span className="font-normal text-suave">(opcional)</span>
            </h2>
            <span className="text-[11px] text-suave">{r.descricao.length}/200</span>
          </div>
          <textarea
            value={r.descricao}
            maxLength={200}
            rows={3}
            onChange={(e) => mudar({ descricao: e.target.value })}
            placeholder="Ex.: buraco grande perto da faixa de pedestres"
            className="w-full resize-none rounded-xl border border-slate-200 px-3 py-2.5 text-[14px] outline-none focus:border-marca"
          />
          <p className="text-[11px] text-suave">Não escreva nomes, telefones ou outros dados pessoais.</p>
        </section>
      </div>
      <div className="border-t border-slate-100 px-4 pb-3 pt-3">
        <button onClick={aoContinuar} className="flex w-full items-center justify-center gap-2 rounded-xl bg-marca py-3.5 text-[15px] font-semibold text-white">
          Continuar <ArrowRight className="h-4 w-4" />
        </button>
        <FaixaMvp className="mt-2" />
      </div>
    </div>
  );
}

/* ---------------- Tela 04: já existe aqui? ---------------- */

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
    <div className="flex h-full flex-col bg-white">
      <header className="px-3 pt-3">
        <button onClick={aoVoltar} aria-label="Voltar" className="rounded-full p-1.5 hover:bg-slate-100">
          <ArrowLeft className="h-5 w-5" />
        </button>
      </header>
      <div className="sem-barra flex-1 overflow-y-auto px-4">
        <h1 className="text-[21px] font-bold leading-tight">Já existe um relato aqui</h1>
        <p className="mt-1 text-[13px] text-suave">
          Encontramos 1 ocorrência aberta da mesma categoria a {Math.round(distancia)} m de você.
        </p>
        <div className="mt-4 h-44 overflow-hidden rounded-xl border border-slate-200">
          <Mapa
            centro={[r.lat, r.lng]}
            zoom={18}
            enquadrar
            className="h-full w-full"
            linhas={[[[r.lat, r.lng], [existente.lat, existente.lng]]]}
            marcadores={[
              { id: "voce", lat: r.lat, lng: r.lng, cor: "#1e4fa3", tipo: "voce", rotulo: "Você" },
              { id: existente.id, lat: existente.lat, lng: existente.lng, cor: "#d97706", rotulo: `${Math.round(distancia)} m` },
            ]}
          />
        </div>
        <div className="mt-2 flex gap-4 text-[11.5px] text-suave">
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-marca" /> Seu local</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-amber-600" /> Ocorrência existente</span>
        </div>
        <div className="mt-4 flex gap-3 rounded-2xl border border-slate-200 p-3 shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={existente.miniatura} alt="" className="h-[72px] w-[84px] rounded-lg object-cover" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[14px] font-semibold">{categoria(existente.categoria).nome}</span>
              <StatusChip status={existente.status} visao="cidadao" />
            </div>
            <p className="protocolo mt-0.5 text-[12px] text-suave">{existente.protocolo}</p>
            <p className="mt-1 flex items-center gap-1 text-[12px] text-suave">
              <CalendarDays className="h-3.5 w-3.5" /> Aberta em {fmtData(existente.recebidaEm)}
            </p>
            <p className="flex items-center gap-1 text-[12px] text-suave">
              <Users className="h-3.5 w-3.5" /> {existente.apoios.length} {existente.apoios.length === 1 ? "apoio" : "apoios"}
            </p>
          </div>
        </div>
      </div>
      <div className="px-4 pb-3 pt-3">
        <button onClick={aoApoiar} className="flex w-full items-center justify-center gap-2 rounded-xl bg-marca py-3.5 text-[15px] font-semibold text-white">
          <ThumbsUp className="h-[18px] w-[18px]" /> Eu também vi (+1 apoio)
        </button>
        <p className="mt-1.5 text-center text-[11.5px] text-suave">Apoiar aumenta a prioridade e evita relatos repetidos.</p>
        <button onClick={aoOutro} className="mt-2 w-full rounded-xl border border-marca/40 py-3 text-[14px] font-semibold text-marca">
          É outro problema, continuar meu relato
        </button>
        <FaixaMvp className="mt-2" />
      </div>
    </div>
  );
}

/* ---------------- confirmação biométrica (simulada) ---------------- */

export function FolhaBiometria({ aoConfirmar, aoCancelar }: { aoConfirmar: () => Promise<void>; aoCancelar: () => void }) {
  const [estado, setEstado] = useState<"espera" | "lendo" | "enviando">("espera");
  async function tocar() {
    setEstado("lendo");
    await new Promise((r) => setTimeout(r, 900));
    setEstado("enviando");
    await aoConfirmar();
  }
  return (
    <div className="absolute inset-0 z-40 flex items-end bg-black/45">
      <div className="subir w-full rounded-t-3xl bg-white px-6 pb-7 pt-5 text-center">
        <h2 className="text-[17px] font-bold">Confirme o envio</h2>
        <p className="mt-1 text-[13px] text-suave">Use a biometria do aparelho (digital ou rosto).</p>
        <button
          onClick={tocar}
          disabled={estado !== "espera"}
          className={`mx-auto mt-5 grid h-24 w-24 place-items-center rounded-full border-2 transition ${
            estado === "espera" ? "border-marca/30 bg-marca-clara text-marca" : "border-ok/40 bg-ok-claro text-ok"
          }`}
          aria-label="Tocar para confirmar com a biometria"
        >
          <Fingerprint className={`h-12 w-12 ${estado === "lendo" ? "animate-pulse" : ""}`} />
        </button>
        <p className="mt-3 text-[13px] font-medium">
          {estado === "espera" ? "Toque no sensor para confirmar" : estado === "lendo" ? "Lendo biometria…" : "Enviando relato…"}
        </p>
        <p className="mt-1 text-[11px] text-suave">No MVP esta etapa é simulada; nenhum dado biométrico é lido ou guardado.</p>
        {estado === "espera" && (
          <button onClick={aoCancelar} className="mt-4 text-[13px] font-semibold text-suave underline">
            Cancelar
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------------- Tela 05: envio e selo ---------------- */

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
      <div className="flex h-full flex-col items-center bg-white px-6 pb-4 pt-14 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-ok-claro text-ok">
          <ThumbsUp className="h-8 w-8" />
        </span>
        <h1 className="mt-4 text-[22px] font-bold">Apoio registrado</h1>
        <p className="protocolo mt-1 text-[15px] font-semibold text-marca">{o.protocolo}</p>
        <p className="mt-3 text-[14px] text-suave">
          Agora são <b className="text-tinta">{o.apoios.length} apoios</b>. Cada apoio aumenta a prioridade da ocorrência na fila da prefeitura.
        </p>
        <div className="mt-auto w-full space-y-2">
          {aoAvaliar && <CartaoAvaliar aoAvaliar={aoAvaliar} />}
          <button onClick={aoInicio} className="w-full rounded-xl bg-marca py-3.5 text-[15px] font-semibold text-white">
            Voltar ao início
          </button>
          <FaixaMvp />
        </div>
      </div>
    );
  }

  const segundos = o.tempoRegistroMs ? Math.round(o.tempoRegistroMs / 1000) : null;
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="sem-barra flex-1 overflow-y-auto px-5 pt-4">
        <div className="mx-auto flex w-fit items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11.5px] text-suave">
          <Fingerprint className="h-3.5 w-3.5" /> Envio confirmado com a biometria do aparelho
        </div>
        <div className="mt-4 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-ok-claro text-ok">
            <CheckCircle2 className="h-8 w-8" />
          </span>
          <h1 className="mt-3 text-[22px] font-bold">Relato enviado</h1>
        </div>
        <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
          <div>
            <p className="text-[10.5px] font-semibold tracking-wider text-suave">PROTOCOLO</p>
            <p className="protocolo text-[19px] font-bold text-marca">{o.protocolo}</p>
          </div>
          <button onClick={copiar} className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[12px] font-medium">
            <Copy className="h-3.5 w-3.5" /> {copiado ? "Copiado" : "Copiar"}
          </button>
        </div>
        <div className="mt-4 text-center">
          <SeloChip selo={o.selo} grande />
          {o.selo !== "verificado" && (
            <p className="mx-auto mt-2 max-w-[300px] text-[12px] text-suave">
              {o.selo === "em_analise"
                ? "Uma verificação não passou. Um servidor revisa o relato antes de encaminhar."
                : "Uma verificação grave falhou. Um servidor revisa e você recebe a resposta com o motivo."}
            </p>
          )}
        </div>
        <div className="mt-4 rounded-xl bg-slate-50 p-3.5">
          <p className="mb-2 text-[13px] font-semibold">Verificações</p>
          <ul className="space-y-1.5">
            {o.verificacoes.map((v) => (
              <li key={v.chave} className="flex items-start gap-2 text-[12.5px]">
                {v.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ok" /> : <XCircle className={`mt-0.5 h-4 w-4 shrink-0 ${v.grave ? "text-perigo" : "text-alerta"}`} />}
                <span>
                  <b className="font-medium">{v.nome}:</b> <span className="text-suave">{v.detalhe}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[12.5px] text-suave">
          <span className="flex items-center gap-1">
            <CalendarDays className="h-4 w-4" /> Prazo de resposta: até <b className="text-tinta">{fmtData(o.prazo)}</b>
          </span>
          {segundos != null && (
            <span className="flex items-center gap-1">
              <Timer className="h-4 w-4" /> Registrado em <b className="text-tinta">{segundos} s</b>
            </span>
          )}
        </div>
        {aoAvaliar && (
          <div className="mt-4">
            <CartaoAvaliar aoAvaliar={aoAvaliar} />
          </div>
        )}
      </div>
      <div className="px-5 pb-3 pt-3">
        <button onClick={aoAcompanhar} className="flex w-full items-center justify-center gap-2 rounded-xl bg-marca py-3.5 text-[15px] font-semibold text-white">
          Acompanhar pedido <ArrowRight className="h-4 w-4" />
        </button>
        <button onClick={aoInicio} className="mt-2 w-full py-1.5 text-[13.5px] font-semibold text-marca underline">
          Voltar ao início
        </button>
        <FaixaMvp className="mt-1" />
      </div>
    </div>
  );
}

export function CartaoAvaliar({ aoAvaliar }: { aoAvaliar: () => void }) {
  return (
    <button onClick={aoAvaliar} className="flex w-full items-center gap-3 rounded-xl border border-marca/30 bg-marca-clara/60 p-3 text-left">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-marca text-white">
        <CheckCircle2 className="h-5 w-5" />
      </span>
      <span className="flex-1">
        <span className="block text-[13.5px] font-semibold text-marca">Avalie o app (1 minuto)</span>
        <span className="block text-[12px] text-suave">10 perguntas rápidas e anônimas. Sua resposta entra no trabalho.</span>
      </span>
      <ArrowRight className="h-4 w-4 text-marca" />
    </button>
  );
}

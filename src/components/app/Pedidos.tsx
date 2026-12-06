"use client";

import { useState } from "react";
import { Camera, Check, ChevronDown, ChevronUp, Clock, FastForward, MapPin, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { SeloChip, StatusChip } from "@/components/ui";
import { categoria } from "@/lib/dados";
import { diasAte, fmtData, fmtDataHora, fmtDiaMes } from "@/lib/verificacao";
import type { Ocorrencia, Status } from "@/lib/tipos";

const PASSOS: { status: Status | "recebido"; nome: string }[] = [
  { status: "recebido", nome: "Recebido" },
  { status: "em_triagem", nome: "Em triagem" },
  { status: "agendado", nome: "Agendado" },
  { status: "em_execucao", nome: "Em execução" },
  { status: "aguardando_confirmacao", nome: "Aguardando sua confirmação" },
  { status: "encerrado", nome: "Resolvido" },
];
const ORDEM: (Status | "recebido")[] = PASSOS.map((p) => p.status);

function quando(o: Ocorrencia, s: Status | "recebido"): number | undefined {
  if (s === "recebido") return o.recebidaEm;
  // "Em triagem" termina quando o próximo passo começa.
  if (s === "em_triagem") return o.historico.find((e) => e.status && e.status !== "em_triagem")?.em;
  return o.historico.filter((e) => e.status === s).at(-1)?.em;
}

function LinhaDoTempo({ o }: { o: Ocorrencia }) {
  if (o.status === "recusado") {
    return (
      <div className="space-y-2 pl-1">
        <Passo feito nome="Recebido" hora={o.recebidaEm} />
        <Passo feito nome="Em triagem" hora={quando(o, "em_triagem")} />
        <div className="flex gap-3">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-perigo text-white"><X className="h-3.5 w-3.5" /></span>
          <div className="text-[13px]">
            <p className="font-semibold text-perigo">Recusado</p>
            <p className="text-[12px] text-suave">{o.motivoRecusa}</p>
          </div>
        </div>
      </div>
    );
  }
  const atual = ORDEM.indexOf(o.status);
  return (
    <div className="relative space-y-2 pl-1">
      <span className="absolute bottom-3 left-[12px] top-3 w-0.5 bg-slate-200" />
      {PASSOS.map((p, i) => {
        const feito = i < atual || (o.status === "encerrado" && i === atual);
        const corrente = i === atual && o.status !== "encerrado";
        return (
          <Passo
            key={p.status}
            nome={p.nome}
            feito={feito}
            corrente={corrente}
            hora={feito ? quando(o, p.status) : undefined}
            extra={corrente && o.status === "agendado" && o.os ? `Previsão: ${fmtDiaMes(o.os.previsao)}` : undefined}
          />
        );
      })}
    </div>
  );
}

function Passo({ nome, feito, corrente, hora, extra }: { nome: string; feito?: boolean; corrente?: boolean; hora?: number; extra?: string }) {
  return (
    <div className={`relative flex items-center gap-3 ${corrente ? "-mx-1 rounded-lg bg-marca-clara px-1 py-1" : ""}`}>
      <span
        className={`z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${
          feito ? "border-ok bg-ok text-white" : corrente ? "border-marca bg-marca text-white" : "border-slate-300 bg-white"
        }`}
      >
        {feito ? <Check className="h-3.5 w-3.5" /> : corrente ? <Clock className="h-3 w-3" /> : null}
      </span>
      <div className="flex flex-1 items-center justify-between text-[13px]">
        <span className={feito || corrente ? "font-medium" : "text-suave"}>
          {nome}
          {feito && <span className="font-normal text-suave"> · concluído</span>}
          {corrente && <span className="block text-[11px] font-normal text-marca">Etapa atual</span>}
        </span>
        <span className="text-[11.5px] text-suave">{extra ?? (hora ? fmtDataHora(hora) : "")}</span>
      </div>
    </div>
  );
}

export function TelaPedidos({
  meus,
  abertoInicial,
  aoConfirmar,
  aoContestar,
  aoSimular,
  aoRegistrar,
}: {
  meus: Ocorrencia[];
  abertoInicial?: string;
  aoConfirmar: (o: Ocorrencia) => void;
  aoContestar: (o: Ocorrencia) => void;
  aoSimular: (o: Ocorrencia) => void;
  aoRegistrar: () => void;
}) {
  const [aba, setAba] = useState<"abertos" | "encerrados">("abertos");
  const [aberto, setAberto] = useState<string | undefined>(abertoInicial ?? meus[0]?.id);
  const abertos = meus.filter((o) => o.status !== "encerrado" && o.status !== "recusado");
  const encerrados = meus.filter((o) => o.status === "encerrado" || o.status === "recusado");
  const lista = aba === "abertos" ? abertos : encerrados;

  return (
    <div className="flex h-full flex-col">
      <header className="bg-white px-4 pt-5">
        <h1 className="text-[22px] font-bold">Meus pedidos</h1>
        <div className="mt-3 grid grid-cols-2 text-center text-[14px] font-medium">
          {(["abertos", "encerrados"] as const).map((a) => (
            <button
              key={a}
              onClick={() => setAba(a)}
              className={`border-b-2 pb-2.5 ${aba === a ? "border-marca text-marca" : "border-transparent text-suave"}`}
            >
              {a === "abertos" ? `Abertos (${abertos.length})` : `Encerrados (${encerrados.length})`}
            </button>
          ))}
        </div>
      </header>
      <div className="sem-barra flex-1 space-y-3 overflow-y-auto bg-fundo px-3 py-3">
        {lista.length === 0 && (
          <div className="mt-10 px-6 text-center">
            <p className="text-[14px] font-semibold">{aba === "abertos" ? "Nenhum pedido aberto" : "Nenhum pedido encerrado"}</p>
            <p className="mt-1 text-[12.5px] text-suave">
              {aba === "abertos" ? "Registre um problema e acompanhe aqui cada etapa." : "Pedidos resolvidos ou recusados aparecem aqui."}
            </p>
            {aba === "abertos" && (
              <button onClick={aoRegistrar} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-marca px-5 py-3 text-[14px] font-semibold text-white">
                <Camera className="h-4 w-4" /> Registrar problema
              </button>
            )}
          </div>
        )}
        {lista.map((o) => {
          const exp = aberto === o.id;
          const dias = diasAte(o.prazo);
          return (
            <div key={o.id} className="rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
              <button onClick={() => setAberto(exp ? undefined : o.id)} className="flex w-full items-start gap-3 p-3 text-left">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={o.miniatura} alt="" className="h-14 w-16 shrink-0 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold">{categoria(o.categoria).nome}</p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                    <span className="protocolo text-[11.5px] text-suave">{o.protocolo}</span>
                    <SeloChip selo={o.selo} />
                  </div>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-[11.5px] text-suave">
                    <MapPin className="h-3 w-3 shrink-0" /> {o.rua}, {o.bairro}
                  </p>
                  {!exp && (
                    <div className="mt-1">
                      <StatusChip status={o.status} visao="cidadao" />
                    </div>
                  )}
                </div>
                {exp ? <ChevronUp className="h-5 w-5 text-slate-400" /> : <ChevronDown className="h-5 w-5 text-slate-400" />}
              </button>
              {exp && (
                <div className="border-t border-slate-100 px-3 pb-3 pt-3">
                  <LinhaDoTempo o={o} />

                  {o.status === "aguardando_confirmacao" && o.fotoDepois && (
                    <div className="mt-3 rounded-xl border border-marca/30 bg-marca-clara/50 p-3">
                      <p className="text-[13px] font-semibold">A equipe concluiu o serviço. Está resolvido?</p>
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        {[
                          ["Antes", o.foto ?? o.miniatura],
                          ["Depois", o.fotoDepois],
                        ].map(([rot, src]) => (
                          <figure key={rot}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={src} alt={`Foto ${rot}`} className="aspect-[4/3] w-full rounded-lg object-cover" />
                            <figcaption className="mt-0.5 text-center text-[11px] text-suave">{rot}</figcaption>
                          </figure>
                        ))}
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <button onClick={() => aoConfirmar(o)} className="flex items-center justify-center gap-1.5 rounded-lg bg-ok py-2.5 text-[13px] font-semibold text-white">
                          <ThumbsUp className="h-4 w-4" /> Confirmar
                        </button>
                        <button onClick={() => aoContestar(o)} className="flex items-center justify-center gap-1.5 rounded-lg border border-perigo/40 bg-white py-2.5 text-[13px] font-semibold text-perigo">
                          <ThumbsDown className="h-4 w-4" /> Contestar
                        </button>
                      </div>
                      <p className="mt-1.5 text-[11px] text-suave">Você tem 7 dias para confirmar ou contestar (RF010).</p>
                    </div>
                  )}

                  {o.status === "encerrado" && o.fotoDepois && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {[
                        ["Antes", o.foto ?? o.miniatura],
                        ["Depois", o.fotoDepois],
                      ].map(([rot, src]) => (
                        <figure key={rot}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={src} alt={`Foto ${rot}`} className="aspect-[4/3] w-full rounded-lg object-cover" />
                          <figcaption className="mt-0.5 text-center text-[11px] text-suave">{rot}</figcaption>
                        </figure>
                      ))}
                    </div>
                  )}

                  {o.status !== "encerrado" && o.status !== "recusado" && (
                    <p className="mt-3 flex items-center gap-1.5 border-t border-slate-100 pt-2.5 text-[12px] text-suave">
                      <Clock className="h-3.5 w-3.5" /> Prazo de resposta: até <b className="text-tinta">{fmtData(o.prazo)}</b>
                      {dias <= 5 && <span className="text-alerta">({dias} dias)</span>}
                    </p>
                  )}

                  {(o.status === "em_triagem" || o.status === "agendado" || o.status === "em_execucao") && (
                    <button
                      onClick={() => aoSimular(o)}
                      className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 py-2 text-[12px] font-medium text-suave hover:bg-slate-50"
                    >
                      <FastForward className="h-3.5 w-3.5" /> Simular o próximo passo da prefeitura (demonstração)
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

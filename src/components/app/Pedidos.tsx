"use client";

import { useState } from "react";
import { Block, BlockFooter, Button, List, ListItem, Navbar, Page, Segmented, SegmentedButton } from "konsta/react";
import { Camera, Check, ChevronDown, ChevronUp, Clock, FastForward, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { categoria } from "@/lib/dados";
import { diasAte, fmtData, fmtDataHora, fmtDiaMes } from "@/lib/verificacao";
import type { Ocorrencia, Status } from "@/lib/tipos";
import { useFotos } from "@/lib/useFotos";
import { COR_SELO, Estado, Miniatura, Selo } from "./kit";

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

function Marca({ tipo }: { tipo: "feito" | "atual" | "futuro" | "recusado" }) {
  if (tipo === "feito")
    return (
      <span className="grid h-[22px] w-[22px] place-items-center rounded-full text-white" style={{ background: COR_SELO.verificado }}>
        <Check className="h-3.5 w-3.5" strokeWidth={3} />
      </span>
    );
  if (tipo === "atual")
    return (
      <span className="grid h-[22px] w-[22px] place-items-center rounded-full bg-primary text-white">
        <Clock className="h-3 w-3" strokeWidth={2.6} />
      </span>
    );
  if (tipo === "recusado")
    return (
      <span className="grid h-[22px] w-[22px] place-items-center rounded-full text-white" style={{ background: COR_SELO.bloqueado }}>
        <X className="h-3.5 w-3.5" strokeWidth={3} />
      </span>
    );
  return <span className="h-[22px] w-[22px] rounded-full border-2 border-black/15" />;
}

function LinhaDoTempo({ o }: { o: Ocorrencia }) {
  const hora = (t?: number) => <span className="text-[13px] tabular-nums text-black/45">{t ? fmtDataHora(t) : ""}</span>;
  if (o.status === "recusado") {
    return (
      <>
        <ListItem media={<Marca tipo="feito" />} title="Recebido" after={hora(o.recebidaEm)} />
        <ListItem media={<Marca tipo="feito" />} title="Em triagem" after={hora(quando(o, "em_triagem"))} />
        <ListItem
          media={<Marca tipo="recusado" />}
          title={<span style={{ color: COR_SELO.bloqueado }}>Recusado</span>}
          text={<span className="text-black/55">{o.motivoRecusa}</span>}
        />
      </>
    );
  }
  const atual = ORDEM.indexOf(o.status);
  return (
    <>
      {PASSOS.map((p, i) => {
        const feito = i < atual || (o.status === "encerrado" && i === atual);
        const corrente = i === atual && o.status !== "encerrado";
        const extra = corrente && o.status === "agendado" && o.os ? `Previsão: ${fmtDiaMes(o.os.previsao)}` : undefined;
        return (
          <ListItem
            key={p.status}
            media={<Marca tipo={feito ? "feito" : corrente ? "atual" : "futuro"} />}
            title={<span className={feito || corrente ? "" : "text-black/40"}>{p.nome}</span>}
            subtitle={corrente ? <span className="text-primary">Etapa atual</span> : undefined}
            after={extra ? <span className="text-[13px] text-black/45">{extra}</span> : hora(feito ? quando(o, p.status) : undefined)}
          />
        );
      })}
    </>
  );
}

function AntesDepois({ antes, depois }: { antes?: string; depois?: string }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {[
        ["Antes", antes],
        ["Depois", depois],
      ].map(([rot, src]) => (
        <figure key={rot}>
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt={`Foto ${rot}`} className="aspect-[4/3] w-full rounded-lg object-cover" />
          ) : (
            <div className="aspect-[4/3] w-full animate-pulse rounded-lg bg-black/5" aria-label="Carregando foto" />
          )}
          <figcaption className="mt-1 text-center text-[12px] text-black/50">{rot}</figcaption>
        </figure>
      ))}
    </div>
  );
}

/** Foto do depois com Confirmar/Contestar (RF010), ou o antes e depois de um pedido resolvido. */
function Conclusao({ o, aoConfirmar, aoContestar }: { o: Ocorrencia; aoConfirmar: (o: Ocorrencia) => void; aoContestar: (o: Ocorrencia) => void }) {
  const ativo = o.status === "aguardando_confirmacao" || o.status === "encerrado";
  const f = useFotos(o, ativo);
  if (o.status === "aguardando_confirmacao") {
    return (
      <div className="border-t border-black/10 px-4 py-4">
        <p className="mb-3 text-[15px] font-semibold">A equipe concluiu o serviço. Está resolvido?</p>
        <AntesDepois antes={f.foto} depois={f.fotoDepois} />
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button large rounded onClick={() => aoConfirmar(o)} className="!bg-[#248a3d]">
            <ThumbsUp className="mr-1.5 h-4 w-4" /> Confirmar
          </Button>
          <Button large rounded tonal onClick={() => aoContestar(o)} className="!bg-[#d70015]/10 !text-[#d70015]">
            <ThumbsDown className="mr-1.5 h-4 w-4" /> Contestar
          </Button>
        </div>
        <p className="mt-2 text-[12px] text-black/45">Você tem 7 dias para confirmar ou contestar (RF010).</p>
      </div>
    );
  }
  if (o.status === "encerrado" && f.temDepois)
    return (
      <div className="border-t border-black/10 px-4 py-4">
        <AntesDepois antes={f.foto} depois={f.fotoDepois} />
      </div>
    );
  return null;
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
    <Page className="pb-28">
      <Navbar
        large
        title="Meus pedidos"
        subnavbar={
          <Segmented strong>
            <SegmentedButton active={aba === "abertos"} onClick={() => setAba("abertos")}>
              Abertos ({abertos.length})
            </SegmentedButton>
            <SegmentedButton active={aba === "encerrados"} onClick={() => setAba("encerrados")}>
              Encerrados ({encerrados.length})
            </SegmentedButton>
          </Segmented>
        }
      />
      {lista.length === 0 && (
        <div className="px-8 pt-16 text-center">
          <p className="text-[17px] font-semibold">{aba === "abertos" ? "Nenhum pedido aberto" : "Nenhum pedido encerrado"}</p>
          <p className="mt-1 text-[15px] text-black/50">
            {aba === "abertos" ? "Registre um problema e acompanhe aqui cada etapa." : "Pedidos resolvidos ou recusados aparecem aqui."}
          </p>
          {aba === "abertos" && (
            <Button large rounded inline className="mx-auto mt-5 !px-6" onClick={aoRegistrar}>
              <Camera className="mr-2 h-5 w-5" /> Registrar problema
            </Button>
          )}
        </div>
      )}
      {lista.map((o) => {
        const exp = aberto === o.id;
        const dias = diasAte(o.prazo);
        const andamento = o.status === "em_triagem" || o.status === "agendado" || o.status === "em_execucao";
        return (
          <div key={o.id}>
            <List strong inset dividers className="!mb-2">
              <ListItem
                link
                onClick={() => setAberto(exp ? undefined : o.id)}
                chevronIcon={exp ? <ChevronUp className="h-4 w-4 text-black/30" /> : <ChevronDown className="h-4 w-4 text-black/30" />}
                media={<Miniatura src={o.miniatura} l={58} a={48} />}
                title={<span className="font-semibold">{categoria(o.categoria).nome}</span>}
                subtitle={<span className="protocolo text-black/50">{o.protocolo}</span>}
                text={
                  <span className="flex flex-wrap items-center gap-x-2">
                    <Selo selo={o.selo} />
                    {!exp && <Estado status={o.status} />}
                  </span>
                }
              />
              {exp && <LinhaDoTempo o={o} />}
              {exp && o.status !== "encerrado" && o.status !== "recusado" && (
                <ListItem
                  title="Prazo de resposta"
                  after={
                    <span className={dias <= 5 ? "text-[#b25000]" : ""}>
                      {fmtData(o.prazo)}
                      {dias <= 5 ? ` (${dias} dias)` : ""}
                    </span>
                  }
                />
              )}
            </List>
            {exp && (o.status === "aguardando_confirmacao" || o.status === "encerrado") && (
              <div className="mx-4 mb-2 overflow-hidden rounded-[10px] bg-white">
                <Conclusao o={o} aoConfirmar={aoConfirmar} aoContestar={aoContestar} />
              </div>
            )}
            {exp && andamento && (
              <Block className="!mt-1 !mb-2">
                <Button small rounded tonal onClick={() => aoSimular(o)}>
                  <FastForward className="mr-1.5 h-3.5 w-3.5" /> Simular o próximo passo da prefeitura
                </Button>
              </Block>
            )}
            {exp && andamento && <BlockFooter className="!mt-0 !mb-5">Demonstração: no MVP não há equipe de campo real, então o andamento é simulado.</BlockFooter>}
          </div>
        );
      })}
    </Page>
  );
}

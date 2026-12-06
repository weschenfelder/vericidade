"use client";

/* Peças pequenas do app do cidadão, no estilo do iOS (Konsta UI). */
import { Ban, CheckCircle2, Clock } from "lucide-react";
import { NOME_STATUS } from "@/components/ui";
import type { Selo, Status } from "@/lib/tipos";

// Cores do sistema iOS (variantes acessíveis, com contraste em fundo claro).
export const COR_SELO: Record<Selo, string> = { verificado: "#248a3d", em_analise: "#b25000", bloqueado: "#d70015" };
const NOME_SELO: Record<Selo, string> = { verificado: "Verificado", em_analise: "Em análise", bloqueado: "Bloqueado" };
const ICONE_SELO = { verificado: CheckCircle2, em_analise: Clock, bloqueado: Ban };

export function Selo({ selo, grande = false }: { selo: Selo; grande?: boolean }) {
  const Icone = ICONE_SELO[selo];
  if (grande)
    return (
      <span className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[17px] font-semibold text-white" style={{ background: COR_SELO[selo] }}>
        <Icone className="h-[18px] w-[18px]" strokeWidth={2.2} /> {NOME_SELO[selo]}
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-[13px] font-medium" style={{ color: COR_SELO[selo] }}>
      <Icone className="h-3.5 w-3.5" strokeWidth={2.2} /> {NOME_SELO[selo]}
    </span>
  );
}

export function Estado({ status }: { status: Status }) {
  const destaque = status === "aguardando_confirmacao";
  return (
    <span className={`whitespace-nowrap text-[13px] ${destaque ? "font-semibold text-primary" : "text-black/50"}`}>{NOME_STATUS[status].cidadao}</span>
  );
}

export function Iniciais({ nome, tamanho = 40 }: { nome: string; tamanho?: number }) {
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full bg-primary/12 font-semibold text-primary"
      style={{ width: tamanho, height: tamanho, fontSize: tamanho * 0.38 }}
    >
      {nome.split(" ").map((x) => x[0]).join("").slice(0, 2)}
    </span>
  );
}

/** Ícone em quadrado colorido, como nos Ajustes do iPhone. */
export function IconeAjuste({ cor, children }: { cor: string; children: React.ReactNode }) {
  return (
    <span className="grid h-[29px] w-[29px] place-items-center rounded-[7px] text-white" style={{ background: cor }}>
      {children}
    </span>
  );
}

export function Miniatura({ src, l = 52, a = 44 }: { src: string; l?: number; a?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" className="shrink-0 rounded-lg object-cover" style={{ width: l, height: a }} />;
}

export function Rodape() {
  return <p className="px-4 pb-6 pt-2 text-center text-[11px] text-black/40">MVP acadêmico · dados fictícios · sem vínculo com a prefeitura</p>;
}

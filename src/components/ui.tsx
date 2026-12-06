import { Ban, CheckCircle2, Clock, ShieldCheck } from "lucide-react";
import type { Selo, Status } from "@/lib/tipos";

export function Logo({ claro = false, tamanho = "md" }: { claro?: boolean; tamanho?: "sm" | "md" | "lg" }) {
  const caixa = tamanho === "lg" ? "h-10 w-10 rounded-xl" : tamanho === "sm" ? "h-7 w-7 rounded-lg" : "h-8 w-8 rounded-lg";
  const texto = tamanho === "lg" ? "text-2xl" : tamanho === "sm" ? "text-base" : "text-lg";
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`${caixa} grid place-items-center ${claro ? "bg-white text-marca" : "bg-marca text-white"}`}>
        <ShieldCheck className={tamanho === "lg" ? "h-6 w-6" : "h-[18px] w-[18px]"} strokeWidth={2.2} />
      </span>
      <span className={`${texto} font-bold tracking-tight ${claro ? "text-white" : "text-marca"}`}>Vericidade</span>
    </span>
  );
}

const SELO: Record<Selo, { nome: string; cls: string; Icone: typeof CheckCircle2 }> = {
  verificado: { nome: "Verificado", cls: "bg-ok-claro text-ok border-ok/25", Icone: CheckCircle2 },
  em_analise: { nome: "Em análise", cls: "bg-alerta-claro text-alerta border-alerta/25", Icone: Clock },
  bloqueado: { nome: "Bloqueado", cls: "bg-perigo-claro text-perigo border-perigo/25", Icone: Ban },
};

export function SeloChip({ selo, grande = false }: { selo: Selo; grande?: boolean }) {
  const s = SELO[selo];
  if (grande) {
    const cheio =
      selo === "verificado" ? "bg-ok text-white" : selo === "em_analise" ? "bg-alerta text-white" : "bg-perigo text-white";
    return (
      <span className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-lg font-semibold ${cheio}`}>
        <s.Icone className="h-5 w-5" /> {s.nome}
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold ${s.cls}`}>
      <s.Icone className="h-3 w-3" /> {s.nome}
    </span>
  );
}

export const NOME_STATUS: Record<Status, { cidadao: string; painel: string }> = {
  em_triagem: { cidadao: "Em triagem", painel: "Em triagem" },
  agendado: { cidadao: "Agendado", painel: "Agendado" },
  em_execucao: { cidadao: "Em execução", painel: "Em execução" },
  aguardando_confirmacao: { cidadao: "Aguardando sua confirmação", painel: "Aguardando cidadão" },
  encerrado: { cidadao: "Resolvido", painel: "Encerrado" },
  recusado: { cidadao: "Recusado", painel: "Recusado" },
};

/* Status usa pílula contornada e neutra; selo usa cor. Assim não se confundem. */
export function StatusChip({ status, visao = "painel" }: { status: Status; visao?: "cidadao" | "painel" }) {
  const cor =
    status === "encerrado"
      ? "text-ok border-ok/40"
      : status === "recusado"
        ? "text-perigo border-perigo/40"
        : status === "aguardando_confirmacao"
          ? "text-marca border-marca/50 bg-marca-clara"
          : "text-suave border-slate-300";
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-md border bg-white px-1.5 py-0.5 text-[11px] font-medium ${cor}`}>
      {NOME_STATUS[status][visao]}
    </span>
  );
}

export function FaixaMvp({ className = "" }: { className?: string }) {
  return <p className={`text-center text-[10px] text-slate-500 ${className}`}>MVP acadêmico · dados fictícios · sem vínculo com a prefeitura</p>;
}

"use client";

import { useState } from "react";
import { CheckCircle2, ChevronRight, Lock, LogIn, Smartphone, X } from "lucide-react";
import { ListaAviso } from "@/components/TextoAviso";
import { FaixaMvp, Logo } from "@/components/ui";
import { NOMES_NIVEL, PERSONAS_GOVBR } from "@/lib/dados";
import type { Persona } from "@/lib/tipos";

export function TelaAviso({ aoAceitar }: { aoAceitar: () => void }) {
  const [li, setLi] = useState(false);
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="sem-barra flex-1 overflow-y-auto px-5 pb-4 pt-6">
        <Logo />
        <h1 className="mt-5 text-[22px] font-bold leading-tight">Antes de começar</h1>
        <p className="mt-1 text-[13px] text-suave">Leia com atenção. Leva menos de um minuto.</p>
        <div className="mt-5">
          <ListaAviso />
        </div>
      </div>
      <div className="border-t border-slate-200 bg-white px-5 pb-4 pt-3">
        <label className="flex cursor-pointer items-start gap-2.5 text-[13px] leading-snug">
          <input
            type="checkbox"
            checked={li}
            onChange={(e) => setLi(e.target.checked)}
            className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-[#1e4fa3]"
          />
          <span>Li e entendi. Sei que é um teste acadêmico com dados fictícios e que nada registrado aqui será atendido.</span>
        </label>
        <button
          disabled={!li}
          onClick={aoAceitar}
          className="mt-3 w-full rounded-xl bg-marca py-3.5 text-[15px] font-semibold text-white transition disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          Concordo e quero testar
        </button>
      </div>
    </div>
  );
}

function Ilustracao() {
  return (
    <svg viewBox="0 0 320 150" className="w-full rounded-2xl" aria-hidden>
      <rect width="320" height="150" fill="#e6eefa" />
      <circle cx="270" cy="34" r="14" fill="#fbe7a1" />
      <rect x="22" y="40" width="58" height="66" rx="3" fill="#b9c7dc" />
      <rect x="92" y="22" width="48" height="84" rx="3" fill="#cdd7e6" />
      <rect x="214" y="48" width="74" height="58" rx="3" fill="#b9c7dc" />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={32 + i * 16} y={54} width={9} height={9} fill="#fff" />
      ))}
      <rect x="166" y="70" width="5" height="36" fill="#7a5a3a" />
      <circle cx="168" cy="62" r="14" fill="#5b9a62" />
      <rect y="106" width="320" height="44" fill="#6b7280" />
      <rect x="20" y="126" width="34" height="4" fill="#f3f4f6" />
      <rect x="250" y="126" width="34" height="4" fill="#f3f4f6" />
      <ellipse cx="160" cy="130" rx="38" ry="9" fill="#1f2328" />
      <path d="M160 116s16-15 16-28a16 16 0 0 0-32 0c0 13 16 28 16 28z" fill="#1e4fa3" stroke="#fff" strokeWidth="2.5" />
      <path d="M153 88l5 5 9-10" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function TelaEntrada({ aoEntrar }: { aoEntrar: (p: Persona) => void }) {
  const [folha, setFolha] = useState<"govbr" | "cpf" | null>(null);
  const [cpf] = useState(() => {
    const d = () => Math.floor(Math.random() * 10);
    return `***.${d()}${d()}${d()}.${d()}${d()}${d()}-**`;
  });
  const [visitante] = useState(() => `Visitante ${1000 + Math.floor(Math.random() * 9000)}`);

  return (
    <div className="relative flex h-full flex-col bg-white px-5 pb-4 pt-8">
      <div className="text-center">
        <Logo tamanho="lg" />
        <p className="mt-1 text-[12px] text-suave">Zeladoria urbana · Maravilha – SC</p>
      </div>
      <div className="mt-6">
        <Ilustracao />
      </div>
      <h1 className="mt-6 text-center text-[19px] font-bold leading-snug">
        Viu um problema na rua?
        <br />
        Registre com foto e acompanhe até a solução.
      </h1>
      <div className="mt-6 space-y-3">
        <button
          onClick={() => setFolha("govbr")}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-marca py-3.5 text-[15px] font-semibold text-white"
        >
          <LogIn className="h-[18px] w-[18px]" /> Entrar com gov.br <span className="font-normal opacity-80">(simulado)</span>
        </button>
        <p className="flex items-center justify-center gap-1.5 text-[11.5px] text-suave">
          <CheckCircle2 className="h-3.5 w-3.5 text-ok" /> Contas prata e ouro recebem o selo <b className="text-ok">Verificado</b>.
        </p>
        <button
          onClick={() => setFolha("cpf")}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-marca/40 py-3 text-[14px] font-semibold text-marca"
        >
          <Smartphone className="h-4 w-4" /> Não tenho gov.br — CPF e celular <span className="font-normal opacity-80">(fictícios)</span>
        </button>
      </div>
      <div className="mt-auto">
        <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[11.5px] leading-snug text-suave">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Nenhum dado pessoal é pedido nesta versão de teste. Na versão real, o nome do autor nunca aparece publicamente (LGPD).
        </div>
        <FaixaMvp className="mt-3" />
      </div>

      {folha && (
        <div className="absolute inset-0 z-20 flex items-end bg-black/40" onClick={() => setFolha(null)}>
          <div className="subir w-full rounded-t-3xl bg-white px-5 pb-6 pt-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[17px] font-bold">{folha === "govbr" ? "Login gov.br simulado" : "Cadastro simulado"}</h2>
              <button onClick={() => setFolha(null)} aria-label="Fechar" className="rounded-full p-1.5 text-suave hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            {folha === "govbr" ? (
              <>
                <p className="text-[12.5px] leading-snug text-suave">
                  Escolha uma pessoa fictícia. O nível da conta muda o selo do relato: prata e ouro saem <b>Verificado</b>, bronze vai
                  para <b>Em análise</b>.
                </p>
                <div className="mt-4 space-y-2">
                  {PERSONAS_GOVBR.map((p) => (
                    <button
                      key={p.nome}
                      onClick={() => aoEntrar(p)}
                      className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left hover:border-marca/50 hover:bg-marca-clara/40"
                    >
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-marca-clara text-[13px] font-bold text-marca">
                        {p.nome.split(" ").map((x) => x[0]).join("").slice(0, 2)}
                      </span>
                      <span className="flex-1">
                        <span className="block text-[14px] font-semibold">{p.nome}</span>
                        <span className="block text-[12px] text-suave">Pessoa fictícia · {NOMES_NIVEL[p.nivel]}</span>
                      </span>
                      <NivelSelo nivel={p.nivel} />
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p className="text-[12.5px] leading-snug text-suave">
                  Na versão real, quem não tem gov.br informa CPF, e-mail e celular, confirmado por SMS (RF002). Aqui tudo já vem
                  preenchido com dados fictícios. Sem gov.br, o relato vai para <b>Em análise</b>.
                </p>
                <dl className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3 text-[13px]">
                  <div className="flex justify-between"><dt className="text-suave">Nome</dt><dd className="font-medium">{visitante}</dd></div>
                  <div className="flex justify-between"><dt className="text-suave">CPF</dt><dd className="font-medium">{cpf} (fictício)</dd></div>
                  <div className="flex justify-between"><dt className="text-suave">Celular</dt><dd className="font-medium">(49) 9****-**** (fictício)</dd></div>
                  <div className="flex justify-between"><dt className="text-suave">Código SMS</dt><dd className="font-medium">123456 (teste)</dd></div>
                </dl>
                <button
                  onClick={() => aoEntrar({ nome: visitante, nivel: "cpf" })}
                  className="mt-4 w-full rounded-xl bg-marca py-3.5 text-[15px] font-semibold text-white"
                >
                  Entrar como {visitante}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function NivelSelo({ nivel }: { nivel: Persona["nivel"] }) {
  const cls =
    nivel === "ouro" ? "bg-amber-100 text-amber-800" : nivel === "prata" ? "bg-slate-200 text-slate-700" : "bg-orange-100 text-orange-800";
  return <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold capitalize ${cls}`}>{nivel}</span>;
}

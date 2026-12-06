"use client";

import { useState } from "react";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { FaixaMvp } from "@/components/ui";
import type { Avaliacao } from "@/lib/tipos";

/* System Usability Scale (Brooke, 1996), em português. */
export const PERGUNTAS_SUS = [
  "Eu acho que gostaria de usar este sistema com frequência.",
  "Eu achei o sistema desnecessariamente complexo.",
  "Eu achei o sistema fácil de usar.",
  "Eu acho que precisaria de ajuda de uma pessoa com conhecimentos técnicos para usar o sistema.",
  "Eu acho que as várias funções do sistema estão muito bem integradas.",
  "Eu acho que o sistema apresenta muita inconsistência.",
  "Eu imagino que as pessoas aprenderão a usar este sistema rapidamente.",
  "Eu achei o sistema atrapalhado de usar.",
  "Eu me senti confiante ao usar o sistema.",
  "Eu precisei aprender várias coisas novas antes de conseguir usar o sistema.",
];

export const PERFIS = ["Colega de curso", "Morador(a) de Maravilha", "Morador(a) de outra cidade", "Servidor(a) público(a)", "Outro"];

export const COMO_COMUNICA = [
  "Não costumo comunicar",
  "Telefone ou balcão da prefeitura",
  "Site, e-mail ou Fala.BR",
  "Redes sociais ou WhatsApp",
  "Vereador ou conhecido",
  "Outro",
];

export function notaSus(r: number[]): number {
  const soma = r.reduce((s, v, i) => s + (i % 2 === 0 ? v - 1 : 5 - v), 0);
  return soma * 2.5;
}

export function TelaAvaliacao({
  aoEnviar,
  aoVoltar,
}: {
  aoEnviar: (a: Omit<Avaliacao, "id" | "em" | "dispositivoId" | "dispositivo">) => Promise<void>;
  aoVoltar: () => void;
}) {
  const [resp, setResp] = useState<(number | null)[]>(Array(10).fill(null));
  const [perfil, setPerfil] = useState("");
  const [como, setComo] = useState("");
  const [comentario, setComentario] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [nota, setNota] = useState<number | null>(null);
  const completo = resp.every((x) => x != null) && perfil && como;

  async function enviar() {
    if (!completo) return;
    setEnviando(true);
    const r = resp as number[];
    const n = notaSus(r);
    await aoEnviar({ respostas: r, nota: n, perfil, comoComunica: como, comentario: comentario.trim().slice(0, 400) });
    setNota(n);
    setEnviando(false);
  }

  if (nota != null) {
    return (
      <div className="flex h-full flex-col items-center bg-white px-6 pb-4 pt-16 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-ok-claro text-ok">
          <CheckCircle2 className="h-9 w-9" />
        </span>
        <h1 className="mt-4 text-[22px] font-bold">Obrigado!</h1>
        <p className="mt-2 text-[14px] text-suave">Sua avaliação foi registrada de forma anônima e entra nos resultados do trabalho.</p>
        <p className="mt-5 text-[12px] font-semibold uppercase tracking-wider text-suave">Sua nota de usabilidade (SUS)</p>
        <p className="text-[44px] font-bold text-marca">{nota.toLocaleString("pt-BR")}</p>
        <p className="text-[12px] text-suave">de 0 a 100. A média de referência do SUS é 68.</p>
        <div className="mt-auto w-full">
          <button onClick={aoVoltar} className="w-full rounded-xl bg-marca py-3.5 text-[15px] font-semibold text-white">
            Voltar ao início
          </button>
          <FaixaMvp className="mt-2" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-white">
      <header className="flex items-center gap-2 border-b border-slate-100 px-3 py-3">
        <button onClick={aoVoltar} aria-label="Voltar" className="rounded-full p-1.5 hover:bg-slate-100">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-[17px] font-bold leading-tight">Avalie o app</h1>
          <p className="text-[11.5px] text-suave">Anônimo · cerca de 1 minuto</p>
        </div>
      </header>
      <div className="sem-barra flex-1 space-y-5 overflow-y-auto px-4 pb-6 pt-4">
        <section>
          <h2 className="text-[13px] font-semibold">Você é…</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {PERFIS.map((p) => (
              <Opcao key={p} ativo={perfil === p} onClick={() => setPerfil(p)}>{p}</Opcao>
            ))}
          </div>
        </section>
        <section>
          <h2 className="text-[13px] font-semibold">Hoje, quando você vê um problema na rua, como avisa a prefeitura?</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {COMO_COMUNICA.map((p) => (
              <Opcao key={p} ativo={como === p} onClick={() => setComo(p)}>{p}</Opcao>
            ))}
          </div>
        </section>
        <section>
          <h2 className="text-[13px] font-semibold">Sobre o app, marque de 1 (discordo totalmente) a 5 (concordo totalmente)</h2>
          <ol className="mt-3 space-y-4">
            {PERGUNTAS_SUS.map((q, i) => (
              <li key={i}>
                <p className="text-[13px] leading-snug">
                  <span className="font-semibold text-marca">{i + 1}.</span> {q}
                </p>
                <div className="mt-1.5 grid grid-cols-5 gap-1.5">
                  {[1, 2, 3, 4, 5].map((v) => (
                    <button
                      key={v}
                      onClick={() => setResp((r) => r.map((x, k) => (k === i ? v : x)))}
                      aria-label={`Resposta ${v} para a pergunta ${i + 1}`}
                      className={`rounded-lg border py-2 text-[14px] font-semibold ${
                        resp[i] === v ? "border-marca bg-marca text-white" : "border-slate-200 text-tinta hover:border-slate-300"
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
                <div className="mt-0.5 flex justify-between text-[10px] text-suave">
                  <span>Discordo</span>
                  <span>Concordo</span>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h2 className="text-[13px] font-semibold">
            Comentário <span className="font-normal text-suave">(opcional)</span>
          </h2>
          <textarea
            value={comentario}
            maxLength={400}
            rows={3}
            onChange={(e) => setComentario(e.target.value)}
            placeholder="O que ajudou, o que atrapalhou, o que faltou…"
            className="mt-2 w-full resize-none rounded-xl border border-slate-200 px-3 py-2.5 text-[14px] outline-none focus:border-marca"
          />
          <p className="text-[11px] text-suave">Não escreva seu nome nem outros dados pessoais.</p>
        </section>
      </div>
      <div className="border-t border-slate-100 px-4 pb-3 pt-3">
        <button
          disabled={!completo || enviando}
          onClick={enviar}
          className="w-full rounded-xl bg-marca py-3.5 text-[15px] font-semibold text-white disabled:bg-slate-300"
        >
          {enviando ? "Enviando…" : completo ? "Enviar avaliação" : `Responda tudo (${resp.filter((x) => x != null).length}/10)`}
        </button>
      </div>
    </div>
  );
}

function Opcao({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-[12.5px] font-medium ${
        ativo ? "border-marca bg-marca text-white" : "border-slate-200 text-tinta hover:border-slate-300"
      }`}
    >
      {children}
    </button>
  );
}

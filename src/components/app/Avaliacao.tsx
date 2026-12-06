"use client";

import { useState } from "react";
import { Block, BlockFooter, BlockTitle, Button, List, ListInput, ListItem, Navbar, NavbarBackLink, Page, Radio, Segmented, SegmentedButton } from "konsta/react";
import { CheckCircle2 } from "lucide-react";
import type { Avaliacao } from "@/lib/tipos";
import { Rodape } from "./kit";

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

function Escolha({ nome, opcoes, valor, mudar }: { nome: string; opcoes: string[]; valor: string; mudar: (v: string) => void }) {
  return (
    <List strong inset dividers>
      {opcoes.map((p) => (
        <ListItem
          key={p}
          label
          title={p}
          media={<Radio component="div" name={nome} value={p} checked={valor === p} onChange={() => mudar(p)} />}
        />
      ))}
    </List>
  );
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
      <Page className="flex flex-col">
        <div className="flex-1 px-6 pt-20 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-[#248a3d]" strokeWidth={1.6} />
          <h1 className="mt-4 text-[26px] font-bold tracking-tight">Obrigado!</h1>
          <p className="mt-2 text-[15px] text-black/55">Sua avaliação foi registrada de forma anônima e entra nos resultados do trabalho.</p>
        </div>
        <List strong inset>
          <ListItem title="Sua nota de usabilidade (SUS)" after={<span className="text-[20px] font-semibold text-primary">{nota.toLocaleString("pt-BR")}</span>} />
        </List>
        <BlockFooter>De 0 a 100. A média de referência do SUS é 68.</BlockFooter>
        <Block>
          <Button large rounded onClick={aoVoltar}>
            Voltar ao início
          </Button>
        </Block>
        <Rodape />
      </Page>
    );
  }

  const respondidas = resp.filter((x) => x != null).length;
  return (
    <Page className="flex flex-col">
      <Navbar title="Avalie o app" subtitle="Anônimo · cerca de 1 minuto" left={<NavbarBackLink text="Voltar" showText onClick={aoVoltar} />} />
      <div className="flex-1">
        <BlockTitle>Você é…</BlockTitle>
        <Escolha nome="perfil" opcoes={PERFIS} valor={perfil} mudar={setPerfil} />

        <BlockTitle className="!whitespace-normal !leading-snug">Hoje, quando você vê um problema na rua, como avisa a prefeitura?</BlockTitle>
        <Escolha nome="como" opcoes={COMO_COMUNICA} valor={como} mudar={setComo} />

        <BlockTitle className="!whitespace-normal !leading-snug">Sobre o app: de 1 (discordo totalmente) a 5 (concordo totalmente)</BlockTitle>
        <List strong inset dividers>
          {PERGUNTAS_SUS.map((q, i) => (
            <li key={i} className="px-4 py-3">
              <p className="text-[15px] leading-snug">
                <span className="font-semibold text-primary">{i + 1}.</span> {q}
              </p>
              <Segmented strong className="mt-2.5">
                {[1, 2, 3, 4, 5].map((v) => (
                  <SegmentedButton
                    key={v}
                    active={resp[i] === v}
                    aria-label={`Resposta ${v} para a pergunta ${i + 1}`}
                    onClick={() => setResp((r) => r.map((x, k) => (k === i ? v : x)))}
                  >
                    {v}
                  </SegmentedButton>
                ))}
              </Segmented>
              <div className="mt-1 flex justify-between text-[11px] text-black/40">
                <span>Discordo</span>
                <span>Concordo</span>
              </div>
            </li>
          ))}
        </List>

        <BlockTitle>Comentário (opcional)</BlockTitle>
        <List strong inset>
          <ListInput
            type="textarea"
            value={comentario}
            maxLength={400}
            placeholder="O que ajudou, o que atrapalhou, o que faltou…"
            inputClassName="!h-24 resize-none"
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setComentario(e.target.value)}
          />
        </List>
        <BlockFooter>Não escreva seu nome nem outros dados pessoais.</BlockFooter>
      </div>
      <div className="sticky bottom-0 z-10 border-t border-black/10 bg-[#f2f2f7]/95 pb-4 pt-3 backdrop-blur">
        <Block className="!my-0">
          <Button large rounded disabled={!completo || enviando} onClick={enviar}>
            {enviando ? "Enviando…" : completo ? "Enviar avaliação" : `Responda tudo (${respondidas}/10)`}
          </Button>
        </Block>
      </div>
    </Page>
  );
}

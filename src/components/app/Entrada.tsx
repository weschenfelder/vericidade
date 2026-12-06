"use client";

import { useState } from "react";
import { Block, BlockFooter, Button, Checkbox, Link, List, ListItem, Navbar, Page, Sheet } from "konsta/react";
import { Lock, LogIn, Smartphone } from "lucide-react";
import { ITENS_AVISO } from "@/components/TextoAviso";
import { Logo } from "@/components/ui";
import { NOMES_NIVEL, PERSONAS_GOVBR } from "@/lib/dados";
import type { Persona } from "@/lib/tipos";
import { Iniciais, Rodape } from "./kit";

export function TelaAviso({ aoAceitar }: { aoAceitar: () => void }) {
  const [li, setLi] = useState(false);
  return (
    <Page className="flex flex-col">
      <Navbar large title="Antes de começar" subtitle="Leia com atenção. Leva menos de um minuto." />
      <div className="flex-1">
        <List strong inset dividers>
          {ITENS_AVISO.map(({ Icone, titulo, texto }) => (
            <ListItem
              key={titulo}
              media={<Icone className="h-[22px] w-[22px] text-primary" strokeWidth={1.8} />}
              title={
                <span className="block whitespace-normal py-0.5">
                  <span className="block font-semibold">{titulo}</span>
                  <span className="mt-0.5 block text-[14px] leading-snug text-black/60">{texto}</span>
                </span>
              }
            />
          ))}
        </List>
      </div>
      <div className="sticky bottom-0 z-10 border-t border-black/10 bg-[#f2f2f7]/95 pb-4 backdrop-blur">
        <List inset strong className="!my-3">
          <ListItem
            label
            media={<Checkbox component="div" checked={li} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setLi(e.target.checked)} />}
            title={<span className="text-[14px] leading-snug">Li e entendi. Sei que é um teste acadêmico com dados fictícios e que nada registrado aqui será atendido.</span>}
          />
        </List>
        <Block className="!my-0">
          <Button large rounded disabled={!li} onClick={aoAceitar}>
            Concordo e quero testar
          </Button>
        </Block>
      </div>
    </Page>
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
    <Page className="flex flex-col !bg-white">
      <div className="px-6 pt-12 text-center">
        <Logo tamanho="lg" />
        <p className="mt-1 text-[13px] text-black/50">Zeladoria urbana · Maravilha – SC</p>
      </div>
      <div className="px-6 pt-8">
        <Ilustracao />
      </div>
      <h1 className="px-8 pt-7 text-center text-[22px] font-bold leading-tight tracking-tight">Viu um problema na rua? Registre com foto e acompanhe até a solução.</h1>
      <Block className="!mt-8 space-y-3">
        <Button large rounded onClick={() => setFolha("govbr")}>
          <LogIn className="mr-2 h-5 w-5" /> Entrar com gov.br <span className="ml-1 font-normal opacity-75">(simulado)</span>
        </Button>
        <Button large rounded tonal onClick={() => setFolha("cpf")}>
          <Smartphone className="mr-2 h-5 w-5" /> Não tenho gov.br — CPF e celular
        </Button>
        <p className="text-center text-[12.5px] text-black/50">Contas gov.br prata e ouro recebem o selo Verificado.</p>
      </Block>
      <div className="mt-auto px-6">
        <p className="flex items-start gap-2 text-[12px] leading-snug text-black/50">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Nenhum dado pessoal é pedido nesta versão de teste. Na versão real, o nome do autor nunca aparece publicamente (LGPD).
        </p>
      </div>
      <Rodape />

      <Sheet className="w-full max-w-[480px] rounded-t-2xl pb-safe sm:left-1/2 sm:-translate-x-1/2" opened={folha !== null} onBackdropClick={() => setFolha(null)}>
        <div className="flex items-center justify-between px-4 pb-1 pt-4">
          <h2 className="text-[17px] font-semibold">{folha === "cpf" ? "Cadastro simulado" : "Login gov.br simulado"}</h2>
          <Link onClick={() => setFolha(null)}>Fechar</Link>
        </div>
        {folha === "cpf" ? (
          <>
            <BlockFooter className="!mt-1">
              Na versão real, quem não tem gov.br informa CPF, e-mail e celular, confirmado por SMS (RF002). Aqui tudo vem preenchido com dados fictícios. Sem
              gov.br, o relato vai para Em análise.
            </BlockFooter>
            <List strong inset dividers>
              <ListItem title="Nome" after={visitante} />
              <ListItem title="CPF" after={`${cpf} (fictício)`} />
              <ListItem title="Celular" after="(49) 9****-**** (fictício)" />
              <ListItem title="Código SMS" after="123456 (teste)" />
            </List>
            <Block className="!mb-6">
              <Button large rounded onClick={() => aoEntrar({ nome: visitante, nivel: "cpf" })}>
                Entrar como {visitante}
              </Button>
            </Block>
          </>
        ) : (
          <>
            <BlockFooter className="!mt-1">
              Escolha uma pessoa fictícia. O nível da conta muda o selo do relato: prata e ouro saem Verificado; bronze vai para Em análise.
            </BlockFooter>
            <List strong inset dividers className="!mb-8">
              {PERSONAS_GOVBR.map((p) => (
                <ListItem
                  key={p.nome}
                  link
                  onClick={() => aoEntrar(p)}
                  media={<Iniciais nome={p.nome} tamanho={38} />}
                  title={p.nome}
                  subtitle={<span className="text-black/50">Pessoa fictícia · {NOMES_NIVEL[p.nivel]}</span>}
                  after={<span className="capitalize">{p.nivel}</span>}
                />
              ))}
            </List>
          </>
        )}
      </Sheet>
    </Page>
  );
}


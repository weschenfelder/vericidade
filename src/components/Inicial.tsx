"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { BarChart3, ExternalLink, FileText, LayoutDashboard, Smartphone } from "lucide-react";
import { ListaAviso } from "@/components/TextoAviso";
import { Logo } from "@/components/ui";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const L = 390;
const A = 844;

const ROTEIRO = [
  "Leia o aviso e entre com uma pessoa fictícia (nenhum dado real é pedido).",
  "Toque em Registrar e fotografe algo, ou use uma foto de exemplo.",
  "Confirme a categoria e o local. Se aparecer “Já existe um relato aqui”, apoie com “Eu também vi”.",
  "Confirme com a biometria (simulada) e veja o protocolo e as verificações.",
  "Em Meus pedidos, simule o andamento até a foto do depois e confirme ou conteste.",
  "Responda a avaliação: 10 perguntas rápidas e anônimas.",
];

export default function Inicial() {
  const [qr, setQr] = useState("");
  const [url, setUrl] = useState("");
  const [escala, setEscala] = useState(0.8);

  useEffect(() => {
    if (matchMedia("(max-width: 700px)").matches) {
      location.replace(`${base}/app/`);
      return;
    }
    const u = `${location.origin}${base}/app/`;
    setUrl(u);
    QRCode.toDataURL(u, { margin: 1, width: 360, color: { dark: "#12295a", light: "#ffffff" } }).then(setQr);
    const ajustar = () => setEscala(Math.min(1, (window.innerHeight - 48) / (A + 28)));
    ajustar();
    window.addEventListener("resize", ajustar);
    return () => window.removeEventListener("resize", ajustar);
  }, []);

  return (
    <div className="min-h-dvh bg-gradient-to-br from-[#eef3fb] via-fundo to-[#e9eef7]">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-6 lg:flex-row lg:items-start">
        <div className="flex shrink-0 justify-center" style={{ width: (L + 28) * escala, height: (A + 28) * escala }}>
          <div
            className="origin-top-left rounded-[54px] bg-[#111827] p-[14px] shadow-2xl shadow-slate-400/50"
            style={{ width: L + 28, height: A + 28, transform: `scale(${escala})` }}
          >
            <div className="relative h-full w-full overflow-hidden rounded-[42px] bg-white">
              <div className="absolute left-1/2 top-2 z-10 h-6 w-28 -translate-x-1/2 rounded-full bg-[#111827]" />
              <iframe
                src={`${base}/app/`}
                title="Vericidade — app do cidadão"
                allow="camera; geolocation; clipboard-write"
                className="h-full w-full border-0 pt-6"
              />
            </div>
          </div>
        </div>

        <div className="flex-1 pt-2">
          <Logo tamanho="lg" />
          <p className="mt-1 text-[13px] font-medium text-suave">Zeladoria urbana com relatos verificados · MVP acadêmico</p>
          <h1 className="mt-6 text-[30px] font-bold leading-tight text-tinta">Teste o protótipo funcional do Vericidade</h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-suave">
            Este MVP mostra o fluxo completo: o cidadão fotografa um problema de rua, o app verifica a foto e o local, e a prefeitura
            faz a triagem e só encerra o chamado com a foto do depois. Use o celular ao lado ou abra no seu.
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-[auto_1fr]">
            <div className="rounded-2xl bg-white p-4 text-center shadow-sm ring-1 ring-slate-200/70">
              {qr ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qr} alt="QR code para abrir o app no celular" className="mx-auto h-40 w-40" />
              ) : (
                <div className="mx-auto h-40 w-40 animate-pulse rounded bg-slate-100" />
              )}
              <p className="mt-2 flex items-center justify-center gap-1.5 text-[13px] font-semibold">
                <Smartphone className="h-4 w-4 text-marca" /> Abra no seu celular
              </p>
              <p className="mt-0.5 max-w-[170px] break-all text-[10.5px] text-suave">{url}</p>
            </div>
            <div className="space-y-2.5">
              <a href={`${base}/painel/`} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl bg-marca px-4 py-3 text-white shadow-sm hover:bg-marca-escura">
                <LayoutDashboard className="h-5 w-5" />
                <span className="flex-1">
                  <span className="block text-[14px] font-semibold">Painel da prefeitura</span>
                  <span className="block text-[12px] opacity-80">Fila de triagem, detalhe, ordens de serviço e mapa</span>
                </span>
                <ExternalLink className="h-4 w-4 opacity-70" />
              </a>
              <a href={`${base}/requisitos/`} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200/70 hover:bg-slate-50">
                <FileText className="h-5 w-5 text-marca" />
                <span className="flex-1">
                  <span className="block text-[14px] font-semibold">Requisitos do MVP</span>
                  <span className="block text-[12px] text-suave">O que está implementado, simulado ou fora do escopo</span>
                </span>
                <ExternalLink className="h-4 w-4 text-slate-400" />
              </a>
              <a href={`${base}/resultados/`} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200/70 hover:bg-slate-50">
                <BarChart3 className="h-5 w-5 text-marca" />
                <span className="flex-1">
                  <span className="block text-[14px] font-semibold">Resultados da avaliação</span>
                  <span className="block text-[12px] text-suave">Nota SUS, tempo de registro e respostas</span>
                </span>
                <ExternalLink className="h-4 w-4 text-slate-400" />
              </a>
            </div>
          </div>

          <div className="mt-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70">
            <h2 className="text-[15px] font-bold">Roteiro de teste (5 minutos)</h2>
            <ol className="mt-3 space-y-2">
              {ROTEIRO.map((p, i) => (
                <li key={i} className="flex gap-3 text-[13.5px]">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-marca-clara text-[12px] font-bold text-marca">{i + 1}</span>
                  <span className="pt-0.5">{p}</span>
                </li>
              ))}
            </ol>
          </div>

          <details className="group mt-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70">
            <summary className="cursor-pointer text-[15px] font-bold">Aviso aos testadores</summary>
            <div className="mt-4">
              <ListaAviso compacto />
            </div>
          </details>
          <p className="mt-6 text-[11.5px] text-suave">
            Trabalho da disciplina Prática Profissional e Inserção Comunitária II · Análise e Desenvolvimento de Sistemas · Unoesc · 2026. Sem vínculo
            com a Prefeitura de Maravilha nem com o gov.br. Mapa © colaboradores do OpenStreetMap.
          </p>
        </div>
      </div>
    </div>
  );
}

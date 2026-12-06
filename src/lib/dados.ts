import { CENTRO, deslocar, distancia } from "./geo";
import { urlIlustracao } from "./ilustracoes";
import type { Categoria, Evento, Ocorrencia, Persona, Selo, Status, Verificacao } from "./tipos";

/* Tudo aqui é fictício: ruas, pessoas, protocolos e locais. */

export const CATEGORIAS: { id: Categoria; nome: string; curto: string; gravidade: number; secretaria: string }[] = [
  { id: "buraco", nome: "Buraco na via", curto: "Buraco", gravidade: 4, secretaria: "Obras e Urbanismo" },
  { id: "vazamento", nome: "Vazamento de água", curto: "Vazamento", gravidade: 4, secretaria: "Saneamento" },
  { id: "lixo", nome: "Lixo acumulado", curto: "Lixo", gravidade: 2, secretaria: "Meio Ambiente" },
  { id: "galho", nome: "Galho ou árvore caída", curto: "Galho ou árvore", gravidade: 3, secretaria: "Meio Ambiente" },
  { id: "iluminacao", nome: "Iluminação apagada", curto: "Iluminação", gravidade: 3, secretaria: "Iluminação Pública" },
  { id: "outro", nome: "Outro problema", curto: "Outro", gravidade: 2, secretaria: "Ouvidoria" },
];

export const categoria = (id: Categoria) => CATEGORIAS.find((c) => c.id === id)!;

export const SECRETARIAS = ["Obras e Urbanismo", "Saneamento", "Meio Ambiente", "Iluminação Pública", "Ouvidoria"];

export const PRAZO_DIAS = 30;
export const RAIO_AJUSTE = 50; // RF006
export const RAIO_AGRUPAMENTO = 30; // RF013
export const RAIO_BUSCA = 60; // "Já existe aqui?" procura um pouco além do raio de agrupamento
export const PRECISAO_MAXIMA = 25; // RNF003

/** Ruas fictícias, posicionadas em metros a partir do centro. */
export const RUAS: Record<string, { bairro: string; n: number; e: number }> = {
  "Av. Euclides da Cunha": { bairro: "Centro", n: 0, e: 0 },
  "Rua Sete de Setembro": { bairro: "Centro", n: 180, e: -140 },
  "Rua Tiradentes": { bairro: "Centro", n: -160, e: 210 },
  "Rua das Acácias": { bairro: "Bairro Floresta", n: 520, e: 380 },
  "Rua dos Ipês": { bairro: "Bairro Floresta", n: 660, e: 140 },
  "Rua das Hortênsias": { bairro: "Bairro Floresta", n: 430, e: 640 },
  "Rua da Primavera": { bairro: "Bairro Progresso", n: -520, e: -420 },
};

export const PONTOS_SENSIVEIS = [
  { nome: "Escola (fictícia)", ...pos("Av. Euclides da Cunha", 70, 60) },
  { nome: "Hospital (fictício)", ...pos("Rua das Acácias", -80, 90) },
];

function pos(rua: string, dn = 0, de = 0) {
  const r = RUAS[rua];
  const [lat, lng] = deslocar(CENTRO[0], CENTRO[1], r.n + dn, r.e + de);
  return { lat, lng };
}

export function pertoDe(lat: number, lng: number): string | undefined {
  const p = PONTOS_SENSIVEIS.find((s) => distancia(lat, lng, s.lat, s.lng) <= 150);
  return p?.nome;
}

export const PERSONAS_GOVBR: Persona[] = [
  { nome: "Ana P. R.", nivel: "prata" },
  { nome: "Bruno T. S.", nivel: "ouro" },
  { nome: "Carla M. F.", nivel: "bronze" },
];

export const NOMES_NIVEL: Record<string, string> = {
  bronze: "gov.br bronze",
  prata: "gov.br prata",
  ouro: "gov.br ouro",
  cpf: "CPF e celular",
  atendente: "registro pelo atendente",
};

/* ---------- dados de demonstração ---------- */

const H = 3600_000;
const D = 24 * H;

interface Semente {
  numero: number;
  cat: Categoria;
  rua: string;
  dn: number;
  de: number;
  selo: Selo;
  status: Status;
  apoios: number;
  horasAtras: number;
  descricao: string;
  autor: string;
  nivel: Persona["nivel"];
  falha?: { chave: Verificacao["chave"]; detalhe: string; grave?: boolean };
  precisao?: number;
  recusa?: string;
}

const SEMENTES: Semente[] = [
  { numero: 123, cat: "buraco", rua: "Av. Euclides da Cunha", dn: 10, de: 20, selo: "verificado", status: "em_triagem", apoios: 3, horasAtras: 3, descricao: "Buraco grande perto da faixa de pedestres.", autor: "Ana P. R.", nivel: "prata", precisao: 8 },
  { numero: 121, cat: "vazamento", rua: "Rua das Acácias", dn: 0, de: 0, selo: "verificado", status: "em_triagem", apoios: 5, horasAtras: 5, descricao: "Água saindo da calçada desde cedo.", autor: "João V. L.", nivel: "ouro", precisao: 6 },
  { numero: 94, cat: "iluminacao", rua: "Rua Sete de Setembro", dn: 0, de: 0, selo: "verificado", status: "em_triagem", apoios: 2, horasAtras: 25 * 24 + 4, descricao: "Poste apagado na esquina, rua fica escura.", autor: "Marta S. C.", nivel: "prata", precisao: 11 },
  { numero: 120, cat: "lixo", rua: "Rua dos Ipês", dn: 0, de: 0, selo: "em_analise", status: "em_triagem", apoios: 4, horasAtras: 26, descricao: "Sacos de lixo acumulados ao lado da lixeira.", autor: "Pedro H. A.", nivel: "bronze", falha: { chave: "identidade", detalhe: "gov.br nível bronze" }, precisao: 9 },
  { numero: 91, cat: "galho", rua: "Rua das Hortênsias", dn: 0, de: 0, selo: "em_analise", status: "em_triagem", apoios: 1, horasAtras: 26 * 24 + 2, descricao: "Galho caído bloqueando metade da calçada.", autor: "Luiza F. M.", nivel: "prata", falha: { chave: "localizacao", detalhe: "precisão ±41 m (limite 25 m)" }, precisao: 41 },
  { numero: 122, cat: "buraco", rua: "Rua Tiradentes", dn: 0, de: 0, selo: "verificado", status: "em_triagem", apoios: 0, horasAtras: 6, descricao: "", autor: "Rafael G. O.", nivel: "ouro", precisao: 7 },
  { numero: 118, cat: "lixo", rua: "Av. Euclides da Cunha", dn: 150, de: -90, selo: "em_analise", status: "em_triagem", apoios: 0, horasAtras: 50, descricao: "Entulho de obra na calçada.", autor: "Visitante 4417", nivel: "cpf", falha: { chave: "identidade", detalhe: "CPF e celular (sem gov.br)" }, precisao: 14 },
  { numero: 116, cat: "iluminacao", rua: "Rua das Acácias", dn: 40, de: -60, selo: "bloqueado", status: "em_triagem", apoios: 0, horasAtras: 54, descricao: "Lâmpada queimada.", autor: "Visitante 9023", nivel: "cpf", falha: { chave: "localizacao", detalhe: "localização simulada detectada", grave: true }, precisao: 3 },
  { numero: 117, cat: "buraco", rua: "Av. Euclides da Cunha", dn: -70, de: -55, selo: "verificado", status: "em_triagem", apoios: 3, horasAtras: 49, descricao: "Buraco aumentando depois da chuva.", autor: "Sônia R. B.", nivel: "prata", precisao: 9 },
  { numero: 98, cat: "galho", rua: "Rua dos Ipês", dn: -90, de: 120, selo: "verificado", status: "em_execucao", apoios: 2, horasAtras: 10 * 24, descricao: "Galho caído na calçada depois da tempestade.", autor: "Tiago N. P.", nivel: "ouro", precisao: 10 },
  { numero: 85, cat: "iluminacao", rua: "Rua Tiradentes", dn: 120, de: 60, selo: "verificado", status: "aguardando_confirmacao", apoios: 1, horasAtras: 8 * 24, descricao: "Dois postes seguidos apagados.", autor: "Helena D. K.", nivel: "prata", precisao: 12 },
  { numero: 80, cat: "buraco", rua: "Rua da Primavera", dn: 0, de: 0, selo: "verificado", status: "encerrado", apoios: 4, horasAtras: 20 * 24, descricao: "Buraco na frente do ponto de ônibus.", autor: "Caio L. Z.", nivel: "ouro", precisao: 5 },
  { numero: 72, cat: "vazamento", rua: "Rua Sete de Setembro", dn: -60, de: 90, selo: "verificado", status: "encerrado", apoios: 2, horasAtras: 28 * 24, descricao: "Cano estourado na calçada.", autor: "Beatriz Q. T.", nivel: "prata", precisao: 8 },
  { numero: 101, cat: "outro", rua: "Rua da Primavera", dn: 90, de: 70, selo: "verificado", status: "recusado", apoios: 0, horasAtras: 15 * 24, descricao: "Vizinho com som alto à noite.", autor: "Visitante 3381", nivel: "cpf", precisao: 15, recusa: "Não é um problema de zeladoria urbana. Perturbação do sossego deve ser comunicada à Polícia Militar (190)." },
];

export function protocolo(numero: number): string {
  return `VRC-2026-${String(numero).padStart(6, "0")}`;
}

function hashFicticio(n: number): string {
  let s = "";
  let x = Math.imul(n, 2654435761) >>> 0;
  for (let i = 0; i < 64; i++) {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    s += ((x >>> 16) & 15).toString(16);
  }
  return s;
}

export function verificacoesPadrao(
  nivel: Persona["nivel"],
  precisao: number,
  fotoEm: number,
  recebidaEm: number,
  hash: string,
): Verificacao[] {
  return [
    { chave: "identidade", nome: "Identidade", ok: nivel === "prata" || nivel === "ouro", detalhe: NOMES_NIVEL[nivel] + " (simulado)" },
    { chave: "integridade", nome: "Integridade do aparelho", ok: true, detalhe: "navegador seguro (versão web)" },
    { chave: "foto", nome: "Foto assinada", ok: true, detalhe: `SHA-256 ${hash.slice(0, 4)}…${hash.slice(-3)}` },
    { chave: "localizacao", nome: "Localização", ok: precisao <= 25, detalhe: `precisão ±${Math.round(precisao)} m` },
    { chave: "municipio", nome: "Município", ok: true, detalhe: "dentro de Maravilha" },
    { chave: "horario", nome: "Horário", ok: true, detalhe: "servidor " + new Date(recebidaEm).toLocaleString("pt-BR") },
    { chave: "duplicidade", nome: "Duplicidade", ok: true, detalhe: "foto inédita" },
  ];
}

function historicoAte(status: Status, recebida: number, numero: number): { hist: Evento[]; os?: Ocorrencia["os"] } {
  const hist: Evento[] = [{ em: recebida, texto: "Relato recebido", status: "em_triagem" }];
  const ordem: Status[] = ["agendado", "em_execucao", "aguardando_confirmacao", "encerrado"];
  if (status === "recusado") {
    hist.push({ em: recebida + 20 * H, texto: "Recusado com justificativa", status: "recusado" });
    return { hist };
  }
  const alvo = ordem.indexOf(status);
  const os = alvo >= 0 ? { numero: `OS-2026-${String(400 + numero).padStart(5, "0")}`, equipe: "Equipe própria — Obras", previsao: recebida + 4 * D } : undefined;
  if (alvo >= 0) hist.push({ em: recebida + 5 * H, texto: `Aprovado na triagem. Ordem de serviço ${os!.numero}`, status: "agendado" });
  if (alvo >= 1) hist.push({ em: recebida + 3 * D, texto: "Equipe iniciou o serviço", status: "em_execucao" });
  if (alvo >= 2) hist.push({ em: recebida + 4 * D, texto: "Serviço concluído com foto do depois", status: "aguardando_confirmacao" });
  if (alvo >= 3) hist.push({ em: recebida + 5 * D, texto: "Cidadão confirmou a resolução", status: "encerrado" });
  return { hist, os };
}

export function gerarSementes(agora = Date.now()): Ocorrencia[] {
  return SEMENTES.map((s, i) => {
    const { lat, lng } = pos(s.rua, s.dn, s.de);
    const recebida = agora - s.horasAtras * H;
    const hash = hashFicticio(s.numero);
    const verif = verificacoesPadrao(s.nivel, s.precisao ?? 10, recebida - 4000, recebida, hash);
    if (s.falha) {
      const v = verif.find((x) => x.chave === s.falha!.chave)!;
      v.ok = false;
      v.detalhe = s.falha.detalhe;
      v.grave = s.falha.grave;
    }
    const { hist, os } = historicoAte(s.status, recebida, s.numero);
    const apoios = Array.from({ length: s.apoios }, (_, k) => ({
      em: recebida + (k + 1) * 1.4 * H,
      distancia: [12, 18, 27, 9, 22][k % 5],
      autor: ["Apoio de morador", "Apoio de morador", "Apoio de morador"][k % 3],
    }));
    const foto = urlIlustracao(s.cat, false, i);
    const comDepois = s.status === "aguardando_confirmacao" || s.status === "encerrado";
    const cat = categoria(s.cat);
    return {
      id: `semente-${s.numero}`,
      protocolo: protocolo(s.numero),
      categoria: s.cat,
      descricao: s.descricao,
      miniatura: foto,
      foto,
      fotoDepois: comDepois ? urlIlustracao(s.cat, true, i) : undefined,
      hash,
      lat,
      lng,
      rua: s.rua,
      bairro: RUAS[s.rua].bairro,
      precisao: s.precisao ?? 10,
      fotoEm: recebida - 4000,
      recebidaEm: recebida,
      prazo: recebida + PRAZO_DIAS * D,
      selo: s.selo,
      status: s.status,
      verificacoes: verif,
      apoios,
      autor: { nome: s.autor, nivel: s.nivel },
      dispositivoId: "semente",
      canal: "app",
      pertoDe: pertoDe(lat, lng),
      secretaria: cat.secretaria,
      historico: hist,
      os,
      motivoRecusa: s.recusa,
      semente: true,
    } satisfies Ocorrencia;
  });
}

/**
 * Ponto de teste: quem testa está em outra cidade, então o relato é marcado
 * num ponto fictício de Maravilha, perto de uma ocorrência de demonstração.
 * A localização real do aparelho nunca é enviada.
 */
export function sortearPontoDeTeste(): { lat: number; lng: number; rua: string; bairro: string } {
  const perto = [117, 121, 120, 91, 94];
  const sorteado = perto[Math.floor(Math.random() * perto.length)];
  const alvo = SEMENTES.find((s) => s.numero === sorteado)!;
  const ang = Math.random() * Math.PI * 2;
  const d = 10 + Math.random() * 15;
  const { lat, lng } = pos(alvo.rua, alvo.dn + Math.cos(ang) * d, alvo.de + Math.sin(ang) * d);
  return { lat, lng, rua: alvo.rua, bairro: RUAS[alvo.rua].bairro };
}

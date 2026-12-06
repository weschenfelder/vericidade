import type { Ocorrencia } from "./tipos";

/* Mudanças de status, iguais no painel e na simulação do app. */

const D = 24 * 3600_000;

function evento(o: Ocorrencia, texto: string, status?: Ocorrencia["status"]): Ocorrencia {
  return { ...o, ...(status ? { status } : {}), historico: [...o.historico, { em: Date.now(), texto, status }] };
}

let contadorOs = Math.floor(Math.random() * 300) + 600;

export const fluxo = {
  aprovar(o: Ocorrencia, equipe = "Equipe própria — Obras", previsaoDias = 4): Ocorrencia {
    const os = { numero: `OS-2026-${String(++contadorOs).padStart(5, "0")}`, equipe, previsao: Date.now() + previsaoDias * D };
    return { ...evento(o, `Aprovado na triagem. Ordem de serviço ${os.numero} (${equipe})`, "agendado"), os };
  },
  recusar(o: Ocorrencia, motivo: string): Ocorrencia {
    return { ...evento(o, "Recusado com justificativa", "recusado"), motivoRecusa: motivo };
  },
  encaminhar(o: Ocorrencia, secretaria: string): Ocorrencia {
    return { ...evento(o, `Encaminhado para ${secretaria}`), secretaria };
  },
  prorrogar(o: Ocorrencia): Ocorrencia {
    if (o.prorrogado) return o;
    return { ...evento(o, "Prazo prorrogado por mais 30 dias (Lei 13.460/2017, art. 16)"), prazo: o.prazo + 30 * D, prorrogado: true };
  },
  iniciar(o: Ocorrencia): Ocorrencia {
    return evento(o, "Equipe iniciou o serviço", "em_execucao");
  },
  concluir(o: Ocorrencia, fotoDepois: string): Ocorrencia {
    return { ...evento(o, "Serviço concluído com foto do depois", "aguardando_confirmacao"), fotoDepois };
  },
  confirmar(o: Ocorrencia): Ocorrencia {
    return evento(o, "Cidadão confirmou a resolução", "encerrado");
  },
  contestar(o: Ocorrencia): Ocorrencia {
    return evento(o, "Cidadão contestou a resolução. Serviço reaberto", "em_execucao");
  },
  apoiar(o: Ocorrencia, distancia: number, autor: string): Ocorrencia {
    return { ...o, apoios: [...o.apoios, { em: Date.now(), distancia: Math.round(distancia), autor }] };
  },
};

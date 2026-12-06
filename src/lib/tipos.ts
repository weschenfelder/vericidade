export type Categoria = "buraco" | "vazamento" | "lixo" | "galho" | "iluminacao" | "outro";

export type Selo = "verificado" | "em_analise" | "bloqueado";

export type Status =
  | "em_triagem"
  | "agendado"
  | "em_execucao"
  | "aguardando_confirmacao"
  | "encerrado"
  | "recusado";

export type Nivel = "bronze" | "prata" | "ouro" | "cpf" | "atendente";

export interface Verificacao {
  chave:
    | "identidade"
    | "integridade"
    | "foto"
    | "localizacao"
    | "municipio"
    | "horario"
    | "duplicidade";
  nome: string;
  ok: boolean;
  /** Falha grave bloqueia o relato; falha leve manda para análise humana. */
  grave?: boolean;
  detalhe: string;
}

export interface Evento {
  em: number;
  texto: string;
  status?: Status;
}

export interface Apoio {
  em: number;
  distancia: number;
  autor: string;
}

export interface OrdemServico {
  numero: string;
  equipe: string;
  previsao: number;
}

export interface Ocorrencia {
  id: string;
  protocolo: string;
  categoria: Categoria;
  descricao: string;
  /** Miniatura leve, usada nas listas. */
  miniatura: string;
  /** Foto completa (data URL). Na nuvem fica numa coluna à parte. */
  foto?: string;
  fotoDepois?: string;
  hash: string;
  lat: number;
  lng: number;
  rua: string;
  bairro: string;
  /** Precisão do GPS real do aparelho no momento da foto, em metros. */
  precisao: number | null;
  /** Horário da foto no aparelho. */
  fotoEm: number;
  /** Horário oficial: o do servidor no recebimento (RNF004). */
  recebidaEm: number;
  prazo: number;
  prorrogado?: boolean;
  selo: Selo;
  status: Status;
  verificacoes: Verificacao[];
  apoios: Apoio[];
  autor: { nome: string; nivel: Nivel };
  dispositivoId: string;
  canal: "app" | "telefone" | "balcao";
  pertoDe?: string;
  secretaria: string;
  historico: Evento[];
  os?: OrdemServico;
  motivoRecusa?: string;
  /** Tempo da abertura da câmera até o envio (RNF008). */
  tempoRegistroMs?: number;
  exemplo?: boolean;
  /** Dado de demonstração carregado com o MVP. */
  semente?: boolean;
}

export interface Avaliacao {
  id: string;
  em: number;
  respostas: number[]; // 10 itens do SUS, 1 a 5
  nota: number; // 0 a 100
  perfil: string;
  comoComunica: string;
  comentario: string;
  dispositivo: "celular" | "computador";
  dispositivoId: string;
}

export interface Persona {
  nome: string;
  nivel: Nivel;
}

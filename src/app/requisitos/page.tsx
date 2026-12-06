import type { Metadata } from "next";
import { Requisitos, type Requisito } from "@/components/desktop/Requisitos";

export const metadata: Metadata = { title: "Vericidade — requisitos do MVP" };

const RF: Requisito[] = [
  ["RF001", "Entrar com a conta gov.br e registrar o nível (bronze, prata ou ouro).", "Simulado", "Escolha de pessoa fictícia com nível. O nível muda o selo do relato. A integração real depende do município."],
  ["RF002", "Cadastro com CPF, e-mail e celular confirmado por SMS para quem não tem gov.br.", "Simulado", "Dados fictícios já preenchidos e código de teste. Nenhum dado pessoal é digitado."],
  ["RF003", "Foto tirada pela câmera do app, sem acesso à galeria.", "Implementado", "Câmera ao vivo do navegador, sem botão de galeria. Para quem testa sem câmera, há fotos de exemplo fictícias."],
  ["RF004", "Gravar data, hora, coordenadas e precisão do GPS no momento da foto.", "Parcial", "Data, hora e precisão do GPS são reais. As coordenadas reais ficam no aparelho; o relato usa um ponto fictício de Maravilha, por privacidade dos testadores."],
  ["RF005", "Sugerir a categoria a partir da foto, com confirmação do cidadão.", "Simulado", "A sugestão vem da foto de exemplo escolhida ou de um padrão. O cidadão confirma ou troca."],
  ["RF006", "Ajustar o ponto no mapa em até 50 m e escrever uma descrição curta.", "Implementado", "Pino arrastável limitado a 50 m e descrição de até 200 caracteres."],
  ["RF007", "Mostrar ocorrências abertas próximas e permitir apoiar (“Eu também vi”).", "Implementado", "Busca ocorrências da mesma categoria a até 60 m e soma o apoio."],
  ["RF008", "Confirmar o envio com a biometria do celular.", "Simulado", "Tela de confirmação biométrica. Nenhum dado biométrico é lido ou guardado."],
  ["RF009", "Gerar protocolo, mostrar a linha do tempo e notificar cada mudança.", "Parcial", "Protocolo e linha do tempo funcionam. Notificação push fica para a versão nativa."],
  ["RF010", "Ver a foto do depois e confirmar ou contestar em até 7 dias.", "Parcial", "Confirmar e contestar funcionam; contestar reabre o serviço. O encerramento automático após 7 dias não está implementado."],
  ["RF011", "Painel com o selo e o resultado de cada verificação.", "Implementado", "Fila e detalhe mostram o selo e as 7 verificações."],
  ["RF012", "Fila por prioridade; aprovar, recusar com justificativa ou encaminhar.", "Implementado", "Prioridade = gravidade × confiança do selo × (1 + 0,5 × apoios) × local (1,5 perto de escola ou hospital)."],
  ["RF013", "Agrupar automaticamente relatos da mesma categoria a até 30 m.", "Parcial", "O agrupamento acontece quando o cidadão aceita apoiar. O agrupamento automático no servidor fica para a versão final."],
  ["RF014", "Gerar ordens de serviço para equipes próprias ou terceirizadas.", "Implementado", "Aprovar gera a OS com equipe e previsão."],
  ["RF015", "Equipe de campo registra antes e depois no local, com as mesmas verificações.", "Simulado", "A foto do depois é gerada no painel. O app da equipe fica para a versão final."],
  ["RF016", "Atendente registra ocorrências recebidas por telefone ou balcão.", "Implementado", "Formulário no painel; o relato entra como Em análise."],
  ["RF017", "Controlar o prazo de 30 dias, prorrogável uma vez, e alertar antes do vencimento.", "Implementado", "Prazo calculado, alerta a 5 dias e prorrogação única."],
  ["RF018", "Portal público com ocorrências e tempo médio de resolução, sem identificar o autor.", "Parcial", "Resumo público na tela inicial do app (abertas, resolvidas, tempo médio e mapa). Falta a página por bairro."],
];

const RNF: Requisito[] = [
  ["RNF001", "Verificar integridade do aparelho e do app (Play Integrity / App Attest).", "Fora do MVP", "Não existe na web. O MVP faz uma verificação simplificada (contexto seguro e navegador não automatizado)."],
  ["RNF002", "Assinar a foto no aparelho e registrar o hash SHA-256.", "Parcial", "O hash SHA-256 é calculado no aparelho e detecta foto repetida. A assinatura com chave do aparelho fica para o app nativo."],
  ["RNF003", "Recusar localização simulada, exigir precisão de até 25 m e aceitar só pontos do município.", "Parcial", "Precisão real comparada com 25 m; localização falsa testável pelo Perfil; município por área aproximada."],
  ["RNF004", "Horário oficial do servidor; envios sem internet aceitos até 24 h.", "Parcial", "Com banco na nuvem, o horário vem do servidor. O envio sem internet não está implementado."],
  ["RNF005", "Não armazenar o rosto do cidadão e desfocar rostos e placas de terceiros.", "Parcial", "Nenhum dado biométrico é guardado. O desfoque automático não está implementado; o aviso orienta a não fotografar pessoas e placas."],
  ["RNF006", "Identidade do autor visível só para a prefeitura.", "Implementado", "O autor (fictício) aparece só no painel."],
  ["RNF007", "HTTPS e evidências em armazenamento que não permite apagar nem alterar.", "Parcial", "HTTPS na hospedagem. Armazenamento imutável fica para a versão final."],
  ["RNF008", "Registro em menos de 60 s e telas no padrão WCAG 2.1 AA.", "Parcial", "O tempo de cada registro é medido e aparece em Resultados. Acessibilidade revisada, sem auditoria formal."],
  ["RNF009", "Android 9+, iOS 15+ e navegadores atuais.", "Implementado", "Funciona como PWA no navegador do celular, sem loja de aplicativos."],
  ["RNF010", "Dados isolados por prefeitura e endereço oficial de cada uma.", "Fora do MVP", "O MVP atende uma prefeitura fictícia."],
  ["RNF011", "Flutter (app), Next.js (painel), FastAPI (API) e PostgreSQL com PostGIS.", "Alterado", "MVP em Next.js para app e painel (PWA) e PostgreSQL no Supabase. Flutter e FastAPI ficam para a versão nativa."],
];

export default function Pagina() {
  return <Requisitos rf={RF} rnf={RNF} />;
}

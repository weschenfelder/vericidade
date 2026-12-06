import type { Metadata } from "next";
import { Logo } from "@/components/ui";

export const metadata: Metadata = { title: "Vericidade — requisitos do MVP" };

type Situacao = "Implementado" | "Parcial" | "Simulado" | "Fora do MVP" | "Alterado";

const RF: [string, string, Situacao, string][] = [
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

const RNF: [string, string, Situacao, string][] = [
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

const COR: Record<Situacao, string> = {
  Implementado: "bg-ok-claro text-ok",
  Parcial: "bg-marca-clara text-marca",
  Simulado: "bg-alerta-claro text-alerta",
  "Fora do MVP": "bg-slate-200 text-slate-700",
  Alterado: "bg-purple-100 text-purple-800",
};

const PLURAL: Record<Situacao, string> = {
  Implementado: "implementados",
  Parcial: "parciais",
  Simulado: "simulados",
  "Fora do MVP": "fora do MVP",
  Alterado: "alterados",
};

function Tabela({ titulo, linhas }: { titulo: string; linhas: [string, string, Situacao, string][] }) {
  const cont = linhas.reduce<Record<string, number>>((a, l) => ((a[l[2]] = (a[l[2]] ?? 0) + 1), a), {});
  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-baseline gap-3">
        <h2 className="text-[18px] font-bold">{titulo}</h2>
        <p className="text-[12.5px] text-suave">
          {Object.entries(cont)
            .map(([k, v]) => `${v} ${v === 1 ? k.toLowerCase().replace("mvp", "MVP") : PLURAL[k as Situacao]}`)
            .join(" · ")}
        </p>
      </div>
      <div className="mt-3 overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200/70">
        <table className="w-full min-w-[760px] text-left text-[13px]">
          <thead className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-suave">
            <tr>
              <th className="px-3 py-2.5">Código</th>
              <th className="px-3 py-2.5">Requisito (Etapa 1)</th>
              <th className="px-3 py-2.5">No MVP</th>
              <th className="px-3 py-2.5">Como foi atendido</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map(([c, t, s, n]) => (
              <tr key={c} className="border-b border-slate-100 align-top">
                <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-marca">{c}</td>
                <td className="px-3 py-2.5">{t}</td>
                <td className="px-3 py-2.5">
                  <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${COR[s]}`}>{s}</span>
                </td>
                <td className="px-3 py-2.5 text-suave">{n}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function Pagina() {
  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <Logo />
      <h1 className="mt-5 text-[26px] font-bold">Requisitos e situação no MVP</h1>
      <p className="mt-1 max-w-3xl text-[14px] text-suave">
        Os 18 requisitos funcionais e 11 não funcionais definidos na Etapa 1, com o que o protótipo funcional entrega. “Simulado” quer dizer que
        a tela e o fluxo existem, mas a parte externa (gov.br, biometria, equipe de campo) é imitada com dados fictícios.
      </p>
      <Tabela titulo="Requisitos funcionais" linhas={RF} />
      <Tabela titulo="Requisitos não funcionais" linhas={RNF} />
      <p className="mt-8 text-[11.5px] text-suave">MVP acadêmico · dados fictícios · sem vínculo com a Prefeitura de Maravilha nem com o gov.br.</p>
    </div>
  );
}

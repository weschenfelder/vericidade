import { AlertTriangle, Camera, Database, GraduationCap, MapPin, ShieldOff, UserX } from "lucide-react";

/** Texto do aviso exibido antes de entrar no app (e na página inicial). */
export const ITENS_AVISO = [
  {
    Icone: GraduationCap,
    titulo: "Trabalho acadêmico em construção",
    texto:
      "O Vericidade é um MVP (produto mínimo viável) feito para a disciplina Prática Profissional e Inserção Comunitária II, do curso de Análise e Desenvolvimento de Sistemas da Unoesc. Pode ter falhas e mudar a qualquer momento.",
  },
  {
    Icone: AlertTriangle,
    titulo: "Não é um canal oficial",
    texto:
      "Não tem vínculo com a Prefeitura de Maravilha nem com o gov.br. Nada registrado aqui será atendido. Para um problema real, use os canais oficiais da prefeitura.",
  },
  {
    Icone: UserX,
    titulo: "Use só dados fictícios",
    texto:
      "O login gov.br e o cadastro são simulados: você escolhe uma pessoa fictícia. O app não pede e não guarda nome, CPF, telefone, e-mail ou senha.",
  },
  {
    Icone: MapPin,
    titulo: "Sua localização fica no aparelho",
    texto:
      "O GPS é usado só para medir a precisão do sinal. O relato é marcado num ponto fictício de Maravilha; sua posição real não é enviada.",
  },
  {
    Icone: Camera,
    titulo: "Cuidado com as fotos",
    texto:
      "As fotos enviadas ficam visíveis para outros testadores. Não fotografe pessoas, placas de carro, documentos ou a sua casa. Se preferir, use as fotos de exemplo.",
  },
  {
    Icone: Database,
    titulo: "Os dados de teste são temporários",
    texto:
      "Relatos e avaliações podem ser apagados a qualquer momento. Você pode apagar os seus em Perfil > Apagar meus dados de teste.",
  },
  {
    Icone: ShieldOff,
    titulo: "Sem garantias",
    texto:
      "O app é oferecido como está, só para teste e avaliação acadêmica. O desenvolvedor não se responsabiliza por uso indevido, por conteúdo enviado por terceiros nem por decisões tomadas com base nele.",
  },
];

export function ListaAviso({ compacto = false }: { compacto?: boolean }) {
  return (
    <ul className={compacto ? "space-y-2.5" : "space-y-3.5"}>
      {ITENS_AVISO.map(({ Icone, titulo, texto }) => (
        <li key={titulo} className="flex gap-3">
          <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-marca-clara text-marca">
            <Icone className="h-4 w-4" />
          </span>
          <span>
            <span className="block text-[13px] font-semibold text-tinta">{titulo}</span>
            <span className="block text-[12.5px] leading-snug text-suave">{texto}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActionIcon,
  Affix,
  Alert,
  AppShell,
  Avatar,
  Badge,
  Box,
  Burger,
  Button,
  Divider,
  Grid,
  Group,
  Image,
  Modal,
  NavLink,
  Notification,
  Paper,
  Progress,
  Radio,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Table,
  Text,
  TextInput,
  Textarea,
  Timeline,
  Title,
  Tooltip,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import {
  ArrowLeft,
  BarChart3,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Inbox,
  Map as MapaIcone,
  MapPin,
  Phone,
  Play,
  Plus,
  RotateCcw,
  Search,
  Send,
  Settings,
  Wrench,
  X,
  XCircle,
} from "lucide-react";
import { base, Bloco, BORDA, CabecalhoPagina, Marca, SELO, SeloBadge, StatusBadge } from "@/components/desktop/comum";
import { CATEGORIAS, categoria, PONTOS_SENSIVEIS, protocolo, RAIO_AGRUPAMENTO, RUAS, SECRETARIAS } from "@/lib/dados";
import { fotoDeExemplo } from "@/lib/foto";
import { fluxo } from "@/lib/fluxo";
import { CENTRO, deslocar } from "@/lib/geo";
import { repositorio } from "@/lib/repositorio";
import { diasAte, fmtData, fmtDataHora, fmtDiaMes, fmtNum, prioridade } from "@/lib/verificacao";
import type { Categoria, Ocorrencia, Selo } from "@/lib/tipos";
import { useFotos } from "@/lib/useFotos";

const Mapa = dynamic(() => import("@/components/Mapa"), { ssr: false, loading: () => <Skeleton h="100%" radius={0} /> });

type Vista = "fila" | "detalhe" | "mapa" | "ordens" | "atendente";
type Acao = "recusar" | "encaminhar" | "aprovar";
const corSelo = (s: Selo) => (s === "verificado" ? "#1f8a4c" : s === "em_analise" ? "#a86207" : "#c53030");
const hora = (t: number) => new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

const MOTIVOS = [
  "Não é um problema de zeladoria urbana.",
  "Local fora do município.",
  "Foto não mostra o problema descrito.",
  "Relato repetido de outra ocorrência.",
  "Indício de fraude confirmado na revisão.",
];

export default function Painel() {
  const repo = useMemo(() => repositorio(), []);
  const [lista, setLista] = useState<Ocorrencia[]>([]);
  const [vista, setVista] = useState<Vista>("fila");
  const [selId, setSelId] = useState<string | null>(null);
  const [sel, setSel] = useState<Ocorrencia | null>(null);
  const [fCat, setFCat] = useState<"" | Categoria>("");
  const [fSelo, setFSelo] = useState<"" | Selo>("");
  const [fBairro, setFBairro] = useState("");
  const [busca, setBusca] = useState("");
  const [modal, setModal] = useState<null | { tipo: Acao; o: Ocorrencia }>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [atualizado, setAtualizado] = useState<number>(0);
  const [menuAberto, menu] = useDisclosure(false);
  const timerAviso = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mostrar = useCallback((m: string) => {
    setAviso(m);
    if (timerAviso.current) clearTimeout(timerAviso.current);
    timerAviso.current = setTimeout(() => setAviso(null), 2600);
  }, []);

  const carregar = useCallback(async () => {
    try {
      setLista(await repo.listar());
      setAtualizado(Date.now());
    } catch {
      mostrar("Falha ao carregar os dados.");
    }
  }, [repo, mostrar]);

  useEffect(() => {
    carregar();
    const t = setInterval(carregar, 5000);
    return () => clearInterval(t);
  }, [carregar]);

  useEffect(() => {
    if (!selId) return setSel(null);
    repo.obter(selId).then((o) => setSel(o ?? null));
  }, [selId, repo, atualizado]);

  async function aplicar(o: Ocorrencia, f: (x: Ocorrencia) => Ocorrencia | Promise<Ocorrencia>, msg: string) {
    const pronto = await f(o);
    const novo = await repo.atualizar(o.id, () => pronto);
    if (novo) {
      setLista((l) => l.map((x) => (x.id === o.id ? { ...x, ...novo } : x)));
      if (sel?.id === o.id) setSel(novo);
    }
    setModal(null);
    mostrar(msg);
  }

  const concluirComFoto = (o: Ocorrencia) =>
    aplicar(
      o,
      async (x) => fluxo.concluir(x, (await fotoDeExemplo(x.categoria, true, Math.floor(Math.random() * 3))).dataUrl),
      "Concluído. O cidadão foi notificado para confirmar.",
    );

  function ir(v: Vista) {
    setVista(v);
    menu.close();
  }

  function abrir(o: Ocorrencia) {
    setSelId(o.id);
    ir("detalhe");
  }

  const fila = lista.filter((o) => o.status === "em_triagem");
  const ordens = lista.filter((o) => ["agendado", "em_execucao", "aguardando_confirmacao"].includes(o.status));
  const bairros = [...new Set(lista.map((o) => o.bairro))].sort();
  const filtrada = fila
    .filter((o) => (!fCat || o.categoria === fCat) && (!fSelo || o.selo === fSelo) && (!fBairro || o.bairro === fBairro))
    .filter((o) => !busca || o.protocolo.toLowerCase().includes(busca.toLowerCase().trim()))
    .sort((a, b) => prioridade(b).total - prioridade(a).total);

  const itensMenu: { v: Vista; nome: string; Icone: typeof Inbox; n?: number }[] = [
    { v: "fila", nome: "Fila de triagem", Icone: Inbox, n: fila.length },
    { v: "mapa", nome: "Mapa", Icone: MapaIcone },
    { v: "ordens", nome: "Ordens de serviço", Icone: Wrench, n: ordens.length },
    { v: "atendente", nome: "Registro pelo atendente", Icone: Phone },
  ];

  return (
    <>
      {/*
       * O modal fica fora de portal e antes do restante da página: assim, com ele
       * aberto, o botão de confirmar vem antes, na ordem do documento, do botão
       * de mesmo nome que ficou na barra de ações por baixo.
       */}
      {modal && (
        <ModalAcao
          tipo={modal.tipo}
          o={modal.o}
          fechar={() => setModal(null)}
          confirmar={(valor) => {
            if (modal.tipo === "recusar") return aplicar(modal.o, (x) => fluxo.recusar(x, valor), "Recusado. O cidadão recebe o motivo.");
            if (modal.tipo === "encaminhar") return aplicar(modal.o, (x) => fluxo.encaminhar(x, valor), `Encaminhado para ${valor}.`);
            const [equipe, dias] = valor.split("|");
            return aplicar(modal.o, (x) => fluxo.aprovar(x, equipe, Number(dias)), "Aprovado. Ordem de serviço gerada.");
          }}
        />
      )}

      <AppShell header={{ height: 56 }} navbar={{ width: 248, breakpoint: "sm", collapsed: { mobile: !menuAberto } }} padding={0}>
        <AppShell.Header>
          <Group h="100%" px="md" justify="space-between" wrap="nowrap">
            <Group gap="sm" wrap="nowrap">
              <Burger opened={menuAberto} onClick={menu.toggle} hiddenFrom="sm" size="sm" aria-label="Abrir menu" />
              <Marca />
              <Divider orientation="vertical" my={14} visibleFrom="md" />
              <Text size="sm" fw={500} visibleFrom="md">
                Painel da prefeitura
              </Text>
              <Badge variant="light" color="gray" radius="sm" visibleFrom="md">
                Demonstração
              </Badge>
            </Group>
            <Group gap="lg" wrap="nowrap">
              <Text size="xs" c="dimmed" visibleFrom="md">
                {atualizado ? `Atualizado às ${new Date(atualizado).toLocaleTimeString("pt-BR")}` : "Carregando…"}
              </Text>
              <Group gap={8} wrap="nowrap">
                <Avatar size={30} radius="xl" color="vericidade">
                  CM
                </Avatar>
                <Box visibleFrom="sm">
                  <Text size="sm" fw={500} lh={1.2}>
                    Carlos M.
                  </Text>
                  <Text size="xs" c="dimmed" lh={1.2}>
                    Servidor (fictício)
                  </Text>
                </Box>
              </Group>
            </Group>
          </Group>
        </AppShell.Header>

        <AppShell.Navbar p="sm">
          <AppShell.Section grow>
            <Text size="xs" fw={600} c="dimmed" px="sm" pt={4} pb={6}>
              Atendimento
            </Text>
            {itensMenu.map((m) => {
              const ativo = vista === m.v || (m.v === "fila" && vista === "detalhe");
              return (
                <NavLink
                  key={m.v}
                  component="button"
                  type="button"
                  label={m.nome}
                  leftSection={<m.Icone size={18} strokeWidth={1.8} />}
                  rightSection={
                    m.n != null ? (
                      <Badge size="sm" variant={ativo ? "filled" : "light"} color={ativo ? "vericidade" : "gray"} circle={m.n < 10}>
                        {m.n}
                      </Badge>
                    ) : undefined
                  }
                  active={ativo}
                  onClick={() => ir(m.v)}
                  fw={ativo ? 600 : 400}
                  style={{ borderRadius: "var(--mantine-radius-sm)" }}
                />
              );
            })}
            <Divider my="sm" />
            <Text size="xs" fw={600} c="dimmed" px="sm" pb={6}>
              Gestão
            </Text>
            <NavLink
              component="a"
              href={`${base}/resultados/`}
              target="_blank"
              rel="noreferrer"
              label="Relatórios"
              leftSection={<BarChart3 size={18} strokeWidth={1.8} />}
              rightSection={<ExternalLink size={14} />}
              style={{ borderRadius: "var(--mantine-radius-sm)" }}
            />
            <NavLink
              label="Configurações"
              description="Fora do escopo do MVP"
              leftSection={<Settings size={18} strokeWidth={1.8} />}
              disabled
              style={{ borderRadius: "var(--mantine-radius-sm)" }}
            />
          </AppShell.Section>
          <AppShell.Section>
            <Paper bg="gray.0" p="sm" withBorder>
              <Text size="xs" fw={600}>
                Ambiente de demonstração
              </Text>
              <Text size="xs" c="dimmed">
                Sem vínculo com a Prefeitura de Maravilha
              </Text>
            </Paper>
          </AppShell.Section>
        </AppShell.Navbar>

        <AppShell.Main>
          <Box bg="yellow.1" px="md" py={6} style={{ borderBottom: "1px solid var(--mantine-color-yellow-3)" }}>
            <Text size="xs" ta="center" c="dark.7">
              Demonstração acadêmica: qualquer pessoa com o link pode usar este painel. Todos os dados são fictícios.
              {repo.modo === "local" && " Modo local: aparecem só os relatos feitos neste navegador."}
            </Text>
          </Box>

          {vista === "fila" && (
            <Fila
              fila={fila}
              filtrada={filtrada}
              bairros={bairros}
              filtros={{ fCat, fSelo, fBairro, busca }}
              setFiltros={{ setFCat, setFSelo, setFBairro, setBusca }}
              abrir={abrir}
              agir={(tipo, o) => setModal({ tipo, o })}
              atendente={() => ir("atendente")}
            />
          )}
          {vista === "detalhe" && sel && (
            <Detalhe
              o={sel}
              todas={lista}
              voltar={() => ir("fila")}
              agir={(tipo) => setModal({ tipo, o: sel })}
              prorrogar={() => aplicar(sel, fluxo.prorrogar, "Prazo prorrogado por mais 30 dias.")}
              iniciar={() => aplicar(sel, fluxo.iniciar, "Serviço iniciado.")}
              concluir={() => concluirComFoto(sel)}
            />
          )}
          {vista === "mapa" && <VistaMapa lista={lista} abrir={abrir} />}
          {vista === "ordens" && <Ordens ordens={ordens} abrir={abrir} iniciar={(o) => aplicar(o, fluxo.iniciar, "Serviço iniciado.")} concluir={concluirComFoto} />}
          {vista === "atendente" && (
            <Atendente
              criar={async (o) => {
                const criado = await repo.criar(o);
                await carregar();
                mostrar(`Registrado: ${criado.protocolo}`);
                abrir(criado);
              }}
            />
          )}
        </AppShell.Main>
      </AppShell>

      {aviso && (
        <Affix position={{ top: 96, right: 20 }} zIndex={400}>
          <Notification withCloseButton={false} withBorder color={aviso.startsWith("Falha") ? "red" : "vericidade"} role="status" miw={300}>
            {aviso}
          </Notification>
        </Affix>
      )}
    </>
  );
}

/* ---------------- Fila de triagem (Tela 07) ---------------- */

function Fila({
  fila,
  filtrada,
  bairros,
  filtros,
  setFiltros,
  abrir,
  agir,
  atendente,
}: {
  fila: Ocorrencia[];
  filtrada: Ocorrencia[];
  bairros: string[];
  filtros: { fCat: string; fSelo: string; fBairro: string; busca: string };
  setFiltros: {
    setFCat: (v: "" | Categoria) => void;
    setFSelo: (v: "" | Selo) => void;
    setFBairro: (v: string) => void;
    setBusca: (v: string) => void;
  };
  abrir: (o: Ocorrencia) => void;
  agir: (t: Acao, o: Ocorrencia) => void;
  atendente: () => void;
}) {
  const vencendo = fila.filter((o) => diasAte(o.prazo) <= 5).length;
  const cards = [
    { nome: "Na fila", n: fila.length, cor: undefined },
    { nome: "Verificadas", n: fila.filter((o) => o.selo === "verificado").length, cor: "green.8" },
    { nome: "Em análise", n: fila.filter((o) => o.selo === "em_analise").length, cor: "orange.8" },
    { nome: "Bloqueadas", n: fila.filter((o) => o.selo === "bloqueado").length, cor: "red.8" },
    { nome: "Prazo vence em até 5 dias", n: vencendo, cor: vencendo ? "orange.8" : undefined },
  ];
  return (
    <Box p="lg">
      <CabecalhoPagina titulo="Fila de triagem" descricao="Relatos que aguardam decisão da prefeitura, com o selo e as verificações de cada um (RF011, RF012).">
        <TextInput
          value={filtros.busca}
          onChange={(e) => setFiltros.setBusca(e.currentTarget.value)}
          placeholder="Buscar por protocolo (VRC-…)"
          aria-label="Buscar por protocolo"
          leftSection={<Search size={16} />}
          w={260}
        />
        <Button leftSection={<Plus size={16} />} onClick={atendente}>
          Novo registro por telefone/balcão
        </Button>
      </CabecalhoPagina>

      <SimpleGrid cols={{ base: 2, md: 3, lg: 5 }} spacing="sm" mb="md">
        {cards.map((c) => (
          <Paper key={c.nome} withBorder p="md">
            <Text size="xs" c="dimmed" fw={500}>
              {c.nome}
            </Text>
            <Text fz={26} fw={700} lh={1.25} c={c.cor}>
              {c.n}
            </Text>
          </Paper>
        ))}
      </SimpleGrid>

      <Paper withBorder style={{ overflow: "hidden" }}>
        <Group justify="space-between" gap="sm" px="md" py="sm" style={{ borderBottom: BORDA }}>
          <Group gap="sm">
            <Select
              size="xs"
              w={210}
              aria-label="Filtrar por categoria"
              placeholder="Todas as categorias"
              data={CATEGORIAS.map((c) => ({ value: c.id, label: c.nome }))}
              value={filtros.fCat || null}
              onChange={(v) => setFiltros.setFCat((v ?? "") as "" | Categoria)}
              clearable
            />
            <Select
              size="xs"
              w={180}
              aria-label="Filtrar por bairro"
              placeholder="Todos os bairros"
              data={bairros}
              value={filtros.fBairro || null}
              onChange={(v) => setFiltros.setFBairro(v ?? "")}
              clearable
            />
            <Select
              size="xs"
              w={160}
              aria-label="Filtrar por selo"
              placeholder="Todos os selos"
              data={(["verificado", "em_analise", "bloqueado"] as Selo[]).map((s) => ({ value: s, label: SELO[s].nome }))}
              value={filtros.fSelo || null}
              onChange={(v) => setFiltros.setFSelo((v ?? "") as "" | Selo)}
              clearable
            />
          </Group>
          <Text size="xs" c="dimmed">
            Ordenado por prioridade (maior primeiro)
          </Text>
        </Group>

        <Table.ScrollContainer minWidth={1000}>
          <Table striped highlightOnHover verticalSpacing={8} horizontalSpacing="md" fz="sm">
            <Table.Thead>
              <Table.Tr>
                {["Prioridade", "Foto", "Ocorrência", "Local", "Selo", "Apoios", "Recebida", "Prazo", "Ações"].map((h) => (
                  <Table.Th key={h} fz="xs" c="dimmed" fw={600}>
                    {h}
                  </Table.Th>
                ))}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {filtrada.map((o) => {
                const p = prioridade(o);
                const dias = diasAte(o.prazo);
                return (
                  <Table.Tr
                    key={o.id}
                    onClick={() => abrir(o)}
                    style={{ cursor: "pointer" }}
                    bg={o.selo === "bloqueado" ? "var(--mantine-color-red-0)" : undefined}
                  >
                    <Table.Td w={96}>
                      <Text fw={700} c="vericidade.7" size="md" lh={1.2}>
                        {fmtNum(p.total)}
                      </Text>
                      <Progress value={Math.min(100, (p.total / 20) * 100)} size={4} w={56} mt={5} aria-hidden />
                    </Table.Td>
                    <Table.Td w={72}>
                      <Image src={o.miniatura || undefined} alt="" w={52} h={40} radius="sm" />
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm" fw={600}>
                        {categoria(o.categoria).nome}
                      </Text>
                      <Text size="xs" c="dimmed" className="protocolo">
                        {o.protocolo}
                      </Text>
                      {o.canal !== "app" && (
                        <Text size="xs" c="vericidade.7">
                          via {o.canal === "telefone" ? "telefone" : "balcão"}
                        </Text>
                      )}
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm">{o.rua}</Text>
                      <Text size="xs" c="dimmed">
                        {o.bairro}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <SeloBadge selo={o.selo} />
                      {o.selo !== "verificado" && (
                        <Text size="xs" c="dimmed" maw={170} lh={1.3} mt={4}>
                          {o.verificacoes.find((v) => !v.ok)?.detalhe}
                        </Text>
                      )}
                    </Table.Td>
                    <Table.Td fw={600}>{o.apoios.length}</Table.Td>
                    <Table.Td style={{ whiteSpace: "nowrap" }}>
                      <Text size="sm">{fmtDiaMes(o.recebidaEm)}</Text>
                      <Text size="xs" c="dimmed">
                        {hora(o.recebidaEm)}
                      </Text>
                    </Table.Td>
                    <Table.Td style={{ whiteSpace: "nowrap" }}>
                      <Text size="sm" fw={dias <= 5 ? 600 : 400} c={dias <= 5 ? "orange.8" : undefined}>
                        {fmtDiaMes(o.prazo)}
                      </Text>
                      {dias <= 5 && (
                        <Text size="xs" c="orange.8">
                          em {dias} dias
                        </Text>
                      )}
                    </Table.Td>
                    <Table.Td w={128} onClick={(e) => e.stopPropagation()}>
                      <Group gap={6} wrap="nowrap">
                        <Tooltip label={o.selo === "bloqueado" ? "Bloqueado: não pode ser aprovado" : "Aprovar e gerar OS"} withArrow>
                          <ActionIcon
                            variant="light"
                            color="green"
                            size="md"
                            aria-label="Aprovar e gerar OS"
                            onClick={() => agir("aprovar", o)}
                            disabled={o.selo === "bloqueado"}
                          >
                            <Check size={16} />
                          </ActionIcon>
                        </Tooltip>
                        <Tooltip label="Recusar com justificativa" withArrow>
                          <ActionIcon variant="light" color="red" size="md" aria-label="Recusar com justificativa" onClick={() => agir("recusar", o)}>
                            <X size={16} />
                          </ActionIcon>
                        </Tooltip>
                        <Tooltip label="Encaminhar para outra secretaria" withArrow>
                          <ActionIcon variant="light" size="md" aria-label="Encaminhar para outra secretaria" onClick={() => agir("encaminhar", o)}>
                            <Send size={15} />
                          </ActionIcon>
                        </Tooltip>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                );
              })}
              {filtrada.length === 0 && (
                <Table.Tr>
                  <Table.Td colSpan={9} py={40} ta="center" c="dimmed">
                    Nenhuma ocorrência com esses filtros.
                  </Table.Td>
                </Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Text size="xs" c="dimmed" px="md" py={8} style={{ borderTop: BORDA }}>
          Mostrando {filtrada.length} de {fila.length} relatos na fila · atualiza a cada 5 segundos
        </Text>
      </Paper>
    </Box>
  );
}

/* ---------------- Detalhe (Tela 08) ---------------- */

function Detalhe({
  o,
  todas,
  voltar,
  agir,
  prorrogar,
  iniciar,
  concluir,
}: {
  o: Ocorrencia;
  todas: Ocorrencia[];
  voltar: () => void;
  agir: (t: Acao) => void;
  prorrogar: () => void;
  iniciar: () => void;
  concluir: () => void;
}) {
  const p = prioridade(o);
  const aprovadas = o.verificacoes.filter((v) => v.ok).length;
  const fotos = useFotos(o);
  const apoiosPontos = o.apoios.map((a, i) => {
    // Começa a leste (não ao norte) para o primeiro apoio não ficar escondido sob o pino.
    const ang = (Math.PI / 2 + i * 2.4) % (Math.PI * 2);
    const [lat, lng] = deslocar(o.lat, o.lng, Math.cos(ang) * a.distancia, Math.sin(ang) * a.distancia);
    return { id: `a${i}`, lat, lng, cor: "#3b82f6", tipo: "ponto" as const, rotulo: `Apoio a ${a.distancia} m` };
  });
  const sensivel = PONTOS_SENSIVEIS.find((s) => s.nome === o.pertoDe);
  const vizinhas = todas.filter((x) => x.id !== o.id && x.status !== "encerrado" && x.status !== "recusado");
  const bloqueado = o.selo === "bloqueado";

  return (
    <Box>
      <Box p="lg">
        <Group align="flex-start" gap="sm" wrap="nowrap" mb="md">
          <ActionIcon variant="default" size="lg" onClick={voltar} aria-label="Voltar para a fila" mt={2}>
            <ArrowLeft size={18} />
          </ActionIcon>
          <Box>
            <Title order={1} size="h2">
              <span className="protocolo">{o.protocolo}</span> · {categoria(o.categoria).nome}
            </Title>
            <Group gap="md" mt={6} c="dimmed" fz="sm">
              <Group gap={6}>
                <SeloBadge selo={o.selo} />
                <StatusBadge status={o.status} />
              </Group>
              <Group gap={5} wrap="nowrap">
                <Clock size={14} />
                <Text span size="sm">
                  Prazo: até{" "}
                  <Text span size="sm" fw={600} c="dark.7">
                    {fmtData(o.prazo)}
                  </Text>
                  {o.prorrogado && " (prorrogado)"}
                </Text>
              </Group>
              <Group gap={5} wrap="nowrap">
                <MapPin size={14} />
                <Text span size="sm">
                  {o.rua}, {o.bairro}
                </Text>
              </Group>
              <Text span size="sm">
                {o.secretaria}
              </Text>
            </Group>
          </Box>
        </Group>

        <Grid gap="md">
          <Grid.Col span={{ base: 12, xl: 7 }}>
            <Stack gap="md">
              <Paper withBorder style={{ overflow: "hidden" }}>
                {fotos.temDepois ? (
                  <SimpleGrid cols={2} spacing={2} bg="gray.3">
                    <Foto src={fotos.foto} alt="Foto do relato" rotulo="Antes" />
                    {fotos.fotoDepois ? (
                      <Foto src={fotos.fotoDepois} alt="Foto do depois" rotulo="Depois" />
                    ) : (
                      <Skeleton h={260} radius={0} aria-label="Carregando foto" />
                    )}
                  </SimpleGrid>
                ) : (
                  <Image src={fotos.foto} alt="Foto do relato" h={380} fit="contain" bg="gray.1" />
                )}
                <Group justify="space-between" px="md" py={8} style={{ borderTop: BORDA }}>
                  <Group gap={6} c="dimmed">
                    <Camera size={14} />
                    <Text size="xs">
                      {fmtDataHora(o.fotoEm)} {o.precisao != null && `· ±${Math.round(o.precisao)} m`}
                    </Text>
                  </Group>
                  <Text size="xs" c="dimmed">
                    {fotos.temDepois ? "Antes · Depois" : o.exemplo ? "Foto de exemplo (fictícia)" : o.canal === "app" ? "Foto original, sem edição" : "Registro sem foto"}
                  </Text>
                </Group>
              </Paper>

              <Paper withBorder style={{ overflow: "hidden" }}>
                <Box h={270}>
                  <Mapa
                    key={o.id}
                    centro={[o.lat, o.lng]}
                    zoom={18}
                    className="h-full w-full"
                    circulos={[{ lat: o.lat, lng: o.lng, raio: RAIO_AGRUPAMENTO, cor: "#1e4fa3", tracejado: true }]}
                    marcadores={[
                      ...vizinhas.map((x) => ({ id: x.id, lat: x.lat, lng: x.lng, cor: "#94a3b8", tipo: "ponto" as const, rotulo: `${x.protocolo} · ${categoria(x.categoria).curto}` })),
                      ...apoiosPontos,
                      ...(sensivel ? [{ id: "s", lat: sensivel.lat, lng: sensivel.lng, cor: "#334155", tipo: "escola" as const, rotulo: sensivel.nome }] : []),
                      { id: o.id, lat: o.lat, lng: o.lng, cor: "#1e4fa3", rotulo: "Relato principal" },
                    ]}
                  />
                </Box>
                <Group gap="lg" px="md" py={8} style={{ borderTop: BORDA }}>
                  <Legenda cor="#1e4fa3">Relato principal</Legenda>
                  <Legenda cor="#3b82f6">Apoios ({o.apoios.length})</Legenda>
                  <Legenda cor="#94a3b8">Outras ocorrências abertas</Legenda>
                  <Text size="xs" c="dimmed">
                    – – Raio de agrupamento {RAIO_AGRUPAMENTO} m
                  </Text>
                </Group>
              </Paper>

              {o.descricao && (
                <Bloco titulo="Descrição">
                  <Text size="sm">{o.descricao}</Text>
                </Bloco>
              )}
            </Stack>
          </Grid.Col>

          <Grid.Col span={{ base: 12, xl: 5 }}>
            <Stack gap="md">
              <Bloco
                titulo="Verificações antifraude"
                semEspaco
                extra={
                  <Badge variant="light" color={aprovadas === 7 ? "green" : "orange"} fz="xs">
                    {aprovadas} de 7 aprovadas
                  </Badge>
                }
              >
                <Table verticalSpacing={7} horizontalSpacing="md" fz="sm">
                  <Table.Tbody>
                    {o.verificacoes.map((v) => (
                      <Table.Tr key={v.chave}>
                        <Table.Td w={36} pr={0}>
                          {v.ok ? (
                            <CheckCircle2 size={16} color="var(--mantine-color-green-7)" aria-label="Aprovada" />
                          ) : (
                            <XCircle size={16} color={v.grave ? "var(--mantine-color-red-7)" : "var(--mantine-color-orange-7)"} aria-label="Não aprovada" />
                          )}
                        </Table.Td>
                        <Table.Td w={190} fw={500}>
                          {v.nome}
                        </Table.Td>
                        <Table.Td c="dimmed">{v.detalhe}</Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Bloco>

              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                <Bloco
                  titulo="Prioridade"
                  extra={
                    <Text fw={700} fz={20} lh={1} c="vericidade.7">
                      {fmtNum(p.total)}
                    </Text>
                  }
                >
                  <Stack gap={6}>
                    <Linha rotulo="Gravidade da categoria" valor={String(p.gravidade)} />
                    <Linha rotulo="× Confiança do selo" valor={fmtNum(p.confianca)} />
                    <Linha rotulo={`× Apoios (1 + 0,5 × ${o.apoios.length})`} valor={fmtNum(p.fatorApoios)} />
                    <Linha rotulo={`× Local${o.pertoDe ? ` (perto de ${o.pertoDe.split(" ")[0].toLowerCase()})` : ""}`} valor={fmtNum(p.local)} />
                  </Stack>
                </Bloco>
                <Bloco titulo={`Apoios (${o.apoios.length})`}>
                  <Stack gap={6}>
                    {o.apoios.length === 0 && (
                      <Text size="xs" c="dimmed">
                        Nenhum apoio ainda.
                      </Text>
                    )}
                    {o.apoios.map((a, i) => (
                      <Group key={i} justify="space-between" wrap="nowrap" gap="xs">
                        <Text size="xs">
                          a {a.distancia} m · {fmtDataHora(a.em)}
                        </Text>
                        <CheckCircle2 size={14} color="var(--mantine-color-green-7)" />
                      </Group>
                    ))}
                  </Stack>
                </Bloco>
              </SimpleGrid>

              <Paper withBorder p="md">
                <Group wrap="nowrap" gap="sm">
                  <Avatar radius="xl" color="vericidade">
                    {o.autor.nome
                      .split(" ")
                      .map((x) => x[0])
                      .join("")
                      .slice(0, 2)}
                  </Avatar>
                  <Box style={{ flex: 1 }}>
                    <Text size="xs" c="dimmed">
                      Autor (fictício)
                    </Text>
                    <Text size="sm" fw={500}>
                      {o.autor.nome} · {o.autor.nivel === "atendente" ? "registro pelo atendente" : o.autor.nivel === "cpf" ? "CPF e celular" : `gov.br ${o.autor.nivel}`}
                    </Text>
                  </Box>
                  <Badge variant="default" radius="sm" fw={500} fz="xs">
                    Visível só para a prefeitura
                  </Badge>
                </Group>
              </Paper>

              <Bloco titulo="Histórico">
                <Timeline active={o.historico.length - 1} bulletSize={12} lineWidth={2}>
                  {o.historico.map((e, i) => (
                    <Timeline.Item key={i} title={<Text size="sm">{e.texto}</Text>}>
                      <Text size="xs" c="dimmed">
                        {fmtDataHora(e.em)}
                      </Text>
                    </Timeline.Item>
                  ))}
                </Timeline>
                {o.motivoRecusa && (
                  <Alert variant="light" color="red" mt="md" p="xs">
                    <Text size="sm">Motivo: {o.motivoRecusa}</Text>
                  </Alert>
                )}
                {o.os && (
                  <Text size="xs" c="dimmed" mt="sm">
                    OS {o.os.numero} · {o.os.equipe} · previsão {fmtDiaMes(o.os.previsao)}
                  </Text>
                )}
                {o.tempoRegistroMs && (
                  <Text size="xs" c="dimmed" mt="xs">
                    Tempo de registro no app: {Math.round(o.tempoRegistroMs / 1000)} s
                  </Text>
                )}
              </Bloco>
            </Stack>
          </Grid.Col>
        </Grid>
      </Box>

      <Box pos="sticky" bottom={0} bg="white" px="lg" py="sm" style={{ borderTop: BORDA, zIndex: 5 }}>
        <Group justify="space-between" gap="md" wrap="nowrap">
          <Text size="xs" c={bloqueado && o.status === "em_triagem" ? "red.8" : "dimmed"} style={{ flex: 1, minWidth: 0 }}>
            {bloqueado && o.status === "em_triagem" ? "Relato bloqueado: revise as verificações ou recuse com justificativa." : "Demonstração · dados fictícios"}
          </Text>
          <Group gap="sm" wrap="nowrap">
            {o.status === "em_triagem" && (
              <>
                {!o.prorrogado && (
                  <Button variant="default" leftSection={<RotateCcw size={16} />} onClick={prorrogar}>
                    Prorrogar prazo
                  </Button>
                )}
                <Button variant="light" color="red" leftSection={<X size={16} />} onClick={() => agir("recusar")}>
                  Recusar com justificativa
                </Button>
                <Button variant="default" leftSection={<Send size={15} />} onClick={() => agir("encaminhar")}>
                  Encaminhar
                </Button>
                <Button leftSection={<Check size={16} />} onClick={() => agir("aprovar")} disabled={bloqueado}>
                  Aprovar e gerar ordem de serviço
                </Button>
              </>
            )}
            {o.status === "agendado" && (
              <Button leftSection={<Play size={16} />} onClick={iniciar}>
                Equipe iniciou o serviço
              </Button>
            )}
            {o.status === "em_execucao" && (
              <Button color="green" leftSection={<Camera size={16} />} onClick={concluir}>
                Concluir com foto do depois
              </Button>
            )}
            {o.status === "aguardando_confirmacao" && (
              <Text size="sm" c="vericidade.7">
                Aguardando o cidadão confirmar ou contestar (até 7 dias).
              </Text>
            )}
          </Group>
        </Group>
      </Box>
    </Box>
  );
}

function Linha({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <Group justify="space-between" wrap="nowrap" gap="xs">
      <Text size="xs" c="dimmed">
        {rotulo}
      </Text>
      <Text size="xs" fw={600}>
        {valor}
      </Text>
    </Group>
  );
}

function Foto({ src, alt, rotulo }: { src?: string; alt: string; rotulo: string }) {
  return (
    <Box pos="relative">
      <Image src={src} alt={alt} h={260} fit="cover" />
      <Badge variant="default" radius="sm" fz="xs" pos="absolute" top={8} left={8}>
        {rotulo}
      </Badge>
    </Box>
  );
}

function Legenda({ cor, children }: { cor: string; children: React.ReactNode }) {
  return (
    <Group gap={6} wrap="nowrap">
      <Box w={10} h={10} bg={cor} style={{ borderRadius: 10 }} />
      <Text size="xs" c="dimmed">
        {children}
      </Text>
    </Group>
  );
}

/* ---------------- Mapa ---------------- */

function VistaMapa({ lista, abrir }: { lista: Ocorrencia[]; abrir: (o: Ocorrencia) => void }) {
  const abertas = lista.filter((o) => o.status !== "encerrado" && o.status !== "recusado");
  return (
    <Box p="lg">
      <CabecalhoPagina titulo="Mapa de ocorrências abertas" descricao="Clique num ponto para abrir a ocorrência. A cor do pino é o selo de verificação.">
        {(["verificado", "em_analise", "bloqueado"] as Selo[]).map((s) => (
          <Badge key={s} variant="dot" color={corSelo(s)} size="lg" fz="xs" fw={500} radius="sm">
            {SELO[s].nome} ({abertas.filter((o) => o.selo === s).length})
          </Badge>
        ))}
        <Badge variant="dot" color="#334155" size="lg" fz="xs" fw={500} radius="sm">
          Escola ou hospital
        </Badge>
      </CabecalhoPagina>
      <Paper withBorder h="calc(100dvh - 210px)" mih={420} style={{ overflow: "hidden" }}>
        <Mapa
          centro={CENTRO}
          zoom={16}
          className="h-full w-full"
          marcadores={[
            ...PONTOS_SENSIVEIS.map((s) => ({ id: s.nome, lat: s.lat, lng: s.lng, cor: "#334155", tipo: "escola" as const, rotulo: s.nome })),
            ...abertas.map((o) => ({ id: o.id, lat: o.lat, lng: o.lng, cor: corSelo(o.selo), rotulo: `${o.protocolo} · ${categoria(o.categoria).nome}`, aoClicar: () => abrir(o) })),
          ]}
        />
      </Paper>
    </Box>
  );
}

/* ---------------- Ordens de serviço ---------------- */

function Ordens({ ordens, abrir, iniciar, concluir }: { ordens: Ocorrencia[]; abrir: (o: Ocorrencia) => void; iniciar: (o: Ocorrencia) => void; concluir: (o: Ocorrencia) => void }) {
  return (
    <Box p="lg">
      <CabecalhoPagina
        titulo="Ordens de serviço"
        descricao="Na versão final, a equipe de campo registra a foto do depois no próprio app, com as mesmas verificações do cidadão (RF015). No MVP, ela é simulada aqui."
      />
      {ordens.length === 0 && (
        <Paper withBorder p="xl" ta="center">
          <Text c="dimmed" size="sm">
            Nenhuma ordem de serviço aberta.
          </Text>
        </Paper>
      )}
      <SimpleGrid cols={{ base: 1, md: 2, xl: 3 }} spacing="md">
        {ordens.map((o) => (
          <Paper key={o.id} withBorder p="md">
            <Group wrap="nowrap" align="flex-start" gap="sm">
              <Image src={o.miniatura || undefined} alt="" w={64} h={52} radius="sm" />
              <Box style={{ flex: 1, minWidth: 0 }}>
                <Text size="sm" fw={600}>
                  {categoria(o.categoria).nome}
                </Text>
                <Text size="xs" c="dimmed" className="protocolo" mt={2}>
                  {o.protocolo} · {o.os?.numero}
                </Text>
                <Box mt={6}>
                  <StatusBadge status={o.status} />
                </Box>
              </Box>
            </Group>
            <Stack gap={2} mt="sm">
              <Text size="xs" c="dimmed">
                {o.rua}, {o.bairro}
              </Text>
              <Text size="xs" c="dimmed">
                {o.os?.equipe} · previsão {o.os ? fmtDiaMes(o.os.previsao) : "—"}
              </Text>
            </Stack>
            <Group grow gap="xs" mt="md">
              <Button variant="default" size="xs" onClick={() => abrir(o)}>
                Ver detalhe
              </Button>
              {o.status === "agendado" && (
                <Button size="xs" leftSection={<Play size={14} />} onClick={() => iniciar(o)}>
                  Iniciar
                </Button>
              )}
              {o.status === "em_execucao" && (
                <Button size="xs" color="green" leftSection={<Camera size={14} />} onClick={() => concluir(o)}>
                  Concluir com foto
                </Button>
              )}
            </Group>
          </Paper>
        ))}
      </SimpleGrid>
    </Box>
  );
}

/* ---------------- Registro pelo atendente (RF016) ---------------- */

function Atendente({ criar }: { criar: (o: Ocorrencia) => Promise<void> }) {
  const [cat, setCat] = useState<Categoria>("buraco");
  const [rua, setRua] = useState(Object.keys(RUAS)[0]);
  const [canal, setCanal] = useState<"telefone" | "balcao">("telefone");
  const [desc, setDesc] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function salvar() {
    setEnviando(true);
    const r = RUAS[rua];
    const [lat, lng] = deslocar(CENTRO[0], CENTRO[1], r.n + (Math.random() - 0.5) * 60, r.e + (Math.random() - 0.5) * 60);
    const agora = Date.now();
    const o: Ocorrencia = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(agora),
      protocolo: protocolo(0),
      categoria: cat,
      descricao: desc.trim(),
      miniatura: "",
      hash: "",
      lat,
      lng,
      rua,
      bairro: r.bairro,
      precisao: null,
      fotoEm: agora,
      recebidaEm: agora,
      prazo: 0,
      selo: "em_analise",
      status: "em_triagem",
      verificacoes: [
        { chave: "identidade", nome: "Identidade", ok: true, detalhe: "conferida pelo atendente Carlos M. (fictício)" },
        { chave: "integridade", nome: "Integridade do aparelho", ok: true, detalhe: "registro interno do painel" },
        { chave: "foto", nome: "Foto assinada", ok: false, detalhe: `sem foto (registro por ${canal === "telefone" ? "telefone" : "balcão"})` },
        { chave: "localizacao", nome: "Localização", ok: false, detalhe: "endereço informado, sem GPS" },
        { chave: "municipio", nome: "Município", ok: true, detalhe: "dentro de Maravilha" },
        { chave: "horario", nome: "Horário", ok: true, detalhe: "servidor" },
        { chave: "duplicidade", nome: "Duplicidade", ok: true, detalhe: "não se aplica" },
      ],
      apoios: [],
      autor: { nome: "Cidadão atendido (fictício)", nivel: "atendente" },
      dispositivoId: "painel",
      canal,
      pertoDe: undefined,
      secretaria: categoria(cat).secretaria,
      historico: [{ em: agora, texto: `Registrado pelo atendente (${canal === "telefone" ? "telefone" : "balcão"})`, status: "em_triagem" }],
    };
    const { urlIlustracao } = await import("@/lib/ilustracoes");
    o.miniatura = urlIlustracao(cat, false, 1);
    o.foto = o.miniatura;
    o.exemplo = true;
    await criar(o);
    setEnviando(false);
  }

  return (
    <Box p="lg">
      <CabecalhoPagina
        titulo="Registro pelo atendente"
        descricao="Para quem liga ou vai ao balcão (RF016). Sem foto e sem GPS, o relato entra como Em análise. A ilustração é só para a demonstração."
      />
      <Grid gap="md" maw={1080}>
        <Grid.Col span={{ base: 12, md: 7 }}>
          <Paper withBorder p="lg">
            <Stack gap="md">
              <Radio.Group label="Canal" value={canal} onChange={(v) => setCanal(v as "telefone" | "balcao")}>
                <Group mt={8} gap="lg">
                  <Radio value="telefone" label="Telefone" />
                  <Radio value="balcao" label="Balcão" />
                </Group>
              </Radio.Group>
              <Select
                label="Categoria"
                data={CATEGORIAS.map((c) => ({ value: c.id, label: c.nome }))}
                value={cat}
                onChange={(v) => v && setCat(v as Categoria)}
                allowDeselect={false}
              />
              <Select
                label="Rua (fictícia)"
                data={Object.entries(RUAS).map(([n, r]) => ({ value: n, label: `${n} — ${r.bairro}` }))}
                value={rua}
                onChange={(v) => v && setRua(v)}
                allowDeselect={false}
                searchable
              />
              <Textarea
                label="Descrição"
                description={`${desc.length}/200 caracteres`}
                placeholder="O que o cidadão relatou"
                value={desc}
                onChange={(e) => setDesc(e.currentTarget.value)}
                maxLength={200}
                rows={3}
              />
              <Text size="xs" c="dimmed">
                Cidadão: “Cidadão atendido (fictício)”. Nenhum dado pessoal é pedido no MVP.
              </Text>
              <Group justify="flex-end">
                <Button onClick={salvar} loading={enviando}>
                  Registrar ocorrência
                </Button>
              </Group>
            </Stack>
          </Paper>
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 5 }}>
          <Bloco titulo="Como o relato entra na fila">
            <Stack gap="sm">
              <Group justify="space-between" wrap="nowrap">
                <Text size="sm">Selo</Text>
                <SeloBadge selo="em_analise" />
              </Group>
              <Group justify="space-between" wrap="nowrap">
                <Text size="sm">Foto assinada</Text>
                <Text size="sm" c="dimmed">
                  sem foto
                </Text>
              </Group>
              <Group justify="space-between" wrap="nowrap">
                <Text size="sm">Localização</Text>
                <Text size="sm" c="dimmed">
                  endereço informado, sem GPS
                </Text>
              </Group>
              <Group justify="space-between" wrap="nowrap">
                <Text size="sm">Secretaria</Text>
                <Text size="sm" c="dimmed">
                  {categoria(cat).secretaria}
                </Text>
              </Group>
              <Divider />
              <Text size="xs" c="dimmed">
                A identidade é conferida pelo atendente. O prazo de 30 dias (RF017) começa a contar no registro.
              </Text>
            </Stack>
          </Bloco>
        </Grid.Col>
      </Grid>
    </Box>
  );
}

/* ---------------- modais ---------------- */

function ModalAcao({ tipo, o, fechar, confirmar }: { tipo: Acao; o: Ocorrencia; fechar: () => void; confirmar: (v: string) => void | Promise<void> }) {
  const [motivo, setMotivo] = useState(MOTIVOS[0]);
  const [texto, setTexto] = useState("");
  const [sec, setSec] = useState(SECRETARIAS.find((s) => s !== o.secretaria) ?? SECRETARIAS[0]);
  const [equipe, setEquipe] = useState("Equipe própria — Obras");
  const [dias, setDias] = useState("4");
  const [enviando, setEnviando] = useState(false);
  const titulo = tipo === "recusar" ? "Recusar com justificativa" : tipo === "encaminhar" ? "Encaminhar para outra secretaria" : "Aprovar e gerar ordem de serviço";
  const valor = tipo === "recusar" ? `${motivo}${texto.trim() ? " " + texto.trim() : ""}` : tipo === "encaminhar" ? sec : `${equipe}|${dias}`;

  return (
    <Modal
      opened
      onClose={fechar}
      withinPortal={false}
      centered
      size="md"
      closeButtonProps={{ "aria-label": "Fechar" }}
      title={
        <Box>
          <Text fw={700}>{titulo}</Text>
          <Text size="xs" c="dimmed" className="protocolo">
            {o.protocolo} · {categoria(o.categoria).nome}
          </Text>
        </Box>
      }
    >
      <Stack gap="md">
        {tipo === "recusar" && (
          <>
            <Radio.Group label="Motivo" value={motivo} onChange={setMotivo}>
              <Stack gap={10} mt={8}>
                {MOTIVOS.map((m) => (
                  <Radio key={m} value={m} label={m} color="red" />
                ))}
              </Stack>
            </Radio.Group>
            <Textarea label="Complemento para o cidadão" description="Opcional" value={texto} onChange={(e) => setTexto(e.currentTarget.value)} rows={2} />
            <Text size="xs" c="dimmed">
              O cidadão recebe o motivo. Pela Lei 13.460/2017, toda manifestação recebe resposta.
            </Text>
          </>
        )}
        {tipo === "encaminhar" && (
          <Select
            label="Secretaria de destino"
            data={SECRETARIAS.map((s) => ({ value: s, label: s === o.secretaria ? `${s} (atual)` : s, disabled: s === o.secretaria }))}
            value={sec}
            onChange={(v) => v && setSec(v)}
            allowDeselect={false}
          />
        )}
        {tipo === "aprovar" && (
          <>
            <Select
              label="Equipe"
              data={["Equipe própria — Obras", "Equipe própria — Meio Ambiente", "Terceirizada — Contrato 012/2026 (fictício)"]}
              value={equipe}
              onChange={(v) => v && setEquipe(v)}
              allowDeselect={false}
            />
            <Select
              label="Previsão de atendimento"
              data={[1, 2, 4, 7, 15].map((d) => ({ value: String(d), label: `${d} ${d === 1 ? "dia" : "dias"}` }))}
              value={dias}
              onChange={(v) => v && setDias(v)}
              allowDeselect={false}
            />
            {o.selo === "em_analise" && (
              <Alert variant="light" color="orange" p="xs">
                <Text size="xs">Relato em análise: confira as verificações antes de aprovar.</Text>
              </Alert>
            )}
          </>
        )}
      </Stack>
      <Group justify="flex-end" gap="sm" mt="xl">
        <Button variant="default" onClick={fechar}>
          Cancelar
        </Button>
        <Button
          color={tipo === "recusar" ? "red" : undefined}
          loading={enviando}
          onClick={async () => {
            setEnviando(true);
            await confirmar(valor);
          }}
        >
          {tipo === "recusar" ? "Recusar" : tipo === "encaminhar" ? "Encaminhar" : "Aprovar e gerar OS"}
        </Button>
      </Group>
    </Modal>
  );
}

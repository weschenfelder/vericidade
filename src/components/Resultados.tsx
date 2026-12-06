"use client";

import { useEffect, useMemo, useState } from "react";
import { ActionIcon, Badge, Box, Container, Grid, Group, Paper, Progress, ScrollArea, SimpleGrid, Stack, Table, Text, Title, Tooltip } from "@mantine/core";
import { RefreshCw } from "lucide-react";
import { COMO_COMUNICA, PERFIS, PERGUNTAS_SUS } from "@/components/app/Avaliacao";
import { Bloco, SeloBadge, Topo } from "@/components/desktop/comum";
import { repositorio } from "@/lib/repositorio";
import type { Avaliacao, Ocorrencia, Selo } from "@/lib/tipos";

function mediana(v: number[]) {
  if (!v.length) return 0;
  const s = [...v].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function faixaSus(n: number) {
  if (n >= 80.3) return "excelente";
  if (n >= 68) return "bom (acima da média)";
  if (n >= 51) return "aceitável";
  return "abaixo do aceitável";
}

const fmt = (n: number, c = 1) => n.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
const NUM = { fontVariantNumeric: "tabular-nums" } as const;

function Barras({ itens, max, sufixo = "" }: { itens: { rotulo: string; valor: number; texto?: string }[]; max: number; sufixo?: string }) {
  return (
    <Stack gap="sm">
      {itens.map((i) => (
        <Box key={i.rotulo} title={`${i.rotulo}: ${i.texto ?? i.valor}${sufixo}`}>
          <Group justify="space-between" align="flex-end" gap="md" wrap="nowrap" mb={5}>
            <Text size="sm" lh={1.35}>
              {i.rotulo}
            </Text>
            <Text size="sm" fw={600} style={NUM}>
              {i.texto ?? i.valor}
              {sufixo}
            </Text>
          </Group>
          <Progress value={max ? Math.max(2, (i.valor / max) * 100) : 0} size="sm" aria-hidden />
        </Box>
      ))}
    </Stack>
  );
}

function Indicador({ titulo, valor, detalhe }: { titulo: string; valor: string; detalhe: string }) {
  return (
    <Paper withBorder p="md">
      <Text size="xs" c="dimmed" fw={500}>
        {titulo}
      </Text>
      <Text fz={30} fw={700} lh={1.2} mt={4} style={NUM}>
        {valor}
      </Text>
      <Text size="xs" c="dimmed" mt={4}>
        {detalhe}
      </Text>
    </Paper>
  );
}

export default function Resultados() {
  const repo = useMemo(() => repositorio(), []);
  const [av, setAv] = useState<Avaliacao[]>([]);
  const [oc, setOc] = useState<Ocorrencia[]>([]);
  const [quando, setQuando] = useState(0);

  async function carregar() {
    const [a, o] = await Promise.all([repo.listarAvaliacoes(), repo.listar()]);
    setAv(a);
    setOc(o);
    setQuando(Date.now());
  }
  useEffect(() => {
    carregar();
    const t = setInterval(carregar, 15000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const notas = av.map((a) => a.nota);
  const media = notas.length ? notas.reduce((s, n) => s + n, 0) / notas.length : 0;
  const testes = oc.filter((o) => !o.semente && o.canal === "app");
  const tempos = testes.map((o) => o.tempoRegistroMs ?? 0).filter((t) => t > 0).map((t) => t / 1000);
  const ate60 = tempos.filter((t) => t <= 60).length;
  const apoios = oc.reduce((s, o) => s + o.apoios.filter((a) => !a.autor.startsWith("Apoio de morador")).length, 0);
  const selos = (["verificado", "em_analise", "bloqueado"] as Selo[]).map((s) => ({ s, n: testes.filter((o) => o.selo === s).length }));
  const motivos = testes
    .flatMap((o) => o.verificacoes.filter((v) => !v.ok).map((v) => v.nome))
    .reduce<Record<string, number>>((a, n) => ((a[n] = (a[n] ?? 0) + 1), a), {});

  const porItem = PERGUNTAS_SUS.map((q, i) => ({
    rotulo: `${i + 1}. ${q}`,
    valor: av.length ? av.reduce((s, a) => s + a.respostas[i], 0) / av.length : 0,
  }));
  const contar = (lista: string[], campo: "perfil" | "comoComunica") =>
    lista.map((r) => ({ rotulo: r, valor: av.filter((a) => a[campo] === r).length })).filter((x) => x.valor > 0 || av.length === 0);
  const comentarios = av.filter((a) => a.comentario).slice(0, 30);

  return (
    <>
      <Topo ativo="resultados" />
      <Container size="lg" py="xl">
        <Group justify="space-between" align="flex-end" gap="md">
          <Box maw={760}>
            <Title order={1}>Resultados da avaliação do MVP</Title>
            <Text c="dimmed" mt={6}>
              Usabilidade pelo questionário SUS (System Usability Scale), tempo de registro medido pelo próprio app (RNF008) e o funcionamento das verificações
              nos relatos feitos pelos testadores. Os dados de demonstração não entram nestas contas.
            </Text>
          </Box>
          <Group gap="xs" wrap="nowrap">
            <Badge variant="light" color={repo.modo === "nuvem" ? "vericidade" : "gray"} radius="sm" fz="xs">
              {repo.modo === "nuvem" ? "Dados de todos os testadores" : "Modo local: só este navegador"}
            </Badge>
            <Text size="xs" c="dimmed" style={{ whiteSpace: "nowrap" }}>
              atualizado {quando ? new Date(quando).toLocaleTimeString("pt-BR") : "…"}
            </Text>
            <Tooltip label="Atualizar agora" withArrow>
              <ActionIcon variant="default" onClick={carregar} aria-label="Atualizar">
                <RefreshCw size={15} />
              </ActionIcon>
            </Tooltip>
          </Group>
        </Group>

        <SimpleGrid cols={{ base: 2, lg: 4 }} spacing="sm" mt="lg">
          <Indicador titulo="Nota SUS média" valor={av.length ? fmt(media) : "—"} detalhe={av.length ? `${faixaSus(media)} · referência 68` : "aguardando respostas"} />
          <Indicador titulo="Avaliações respondidas" valor={String(av.length)} detalhe={`${av.filter((a) => a.dispositivo === "celular").length} pelo celular`} />
          <Indicador titulo="Tempo mediano de registro" valor={tempos.length ? `${fmt(mediana(tempos), 0)} s` : "—"} detalhe="meta: menos de 60 s (RNF008)" />
          <Indicador
            titulo="Registros em até 60 s"
            valor={tempos.length ? `${fmt((ate60 / tempos.length) * 100, 0)}%` : "—"}
            detalhe={`${ate60} de ${tempos.length} ${tempos.length === 1 ? "relato" : "relatos"} de teste`}
          />
        </SimpleGrid>

        <Grid gap="md" mt="md">
          <Grid.Col span={{ base: 12, lg: 7 }}>
            <Bloco titulo="Média por pergunta do SUS" h="100%">
              <Text size="xs" c="dimmed" mb="md">
                O número é a média da resposta (1 a 5). Nas perguntas pares a frase é negativa, então menor é melhor. A barra mostra quanto a pergunta soma na nota
                (0 a 4): barra cheia é sempre bom.
              </Text>
              <Barras
                itens={porItem.map((p, i) => ({
                  rotulo: p.rotulo,
                  valor: av.length ? (i % 2 === 0 ? p.valor - 1 : 5 - p.valor) : 0,
                  texto: av.length ? fmt(p.valor) : "—",
                }))}
                max={4}
              />
            </Bloco>
          </Grid.Col>
          <Grid.Col span={{ base: 12, lg: 5 }}>
            <Stack gap="md">
              <Bloco titulo="Quem respondeu">
                <Barras itens={contar(PERFIS, "perfil")} max={Math.max(1, av.length)} />
              </Bloco>
              <Bloco titulo="Como avisam a prefeitura hoje">
                <Barras itens={contar(COMO_COMUNICA, "comoComunica")} max={Math.max(1, av.length)} />
              </Bloco>
            </Stack>
          </Grid.Col>
        </Grid>

        <SimpleGrid cols={{ base: 1, md: 3 }} spacing="md" mt="md">
          <Bloco titulo="Relatos de teste por selo">
            <Text size="xs" c="dimmed" mb="sm">
              {testes.length} {testes.length === 1 ? "relato feito" : "relatos feitos"} pelos testadores · {apoios} {apoios === 1 ? "apoio" : "apoios"}
            </Text>
            <Stack gap="xs">
              {selos.map(({ s, n }) => (
                <Group key={s} justify="space-between">
                  <SeloBadge selo={s} />
                  <Text size="sm" fw={600} style={NUM}>
                    {n}{" "}
                    <Text span size="xs" c="dimmed" fw={400}>
                      ({testes.length ? fmt((n / testes.length) * 100, 0) : 0}%)
                    </Text>
                  </Text>
                </Group>
              ))}
            </Stack>
          </Bloco>
          <Bloco titulo="Verificações que mais falharam">
            {Object.keys(motivos).length ? (
              <Barras itens={Object.entries(motivos).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ rotulo: k, valor: v }))} max={Math.max(...Object.values(motivos))} />
            ) : (
              <Text size="sm" c="dimmed">
                Nenhuma falha registrada ainda.
              </Text>
            )}
          </Bloco>
          <Bloco titulo="Notas individuais" semEspaco extra={<Text size="xs" c="dimmed">da mais recente</Text>}>
            {av.length === 0 ? (
              <Text size="sm" c="dimmed" p="md">
                Nenhuma avaliação ainda.
              </Text>
            ) : (
              <ScrollArea h={224}>
                <Table striped verticalSpacing={6} horizontalSpacing="md" fz="sm">
                  <Table.Tbody>
                    {av.map((a) => (
                      <Table.Tr key={a.id}>
                        <Table.Td c="dimmed">
                          {new Date(a.em).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })} · {a.perfil}
                        </Table.Td>
                        <Table.Td ta="right" fw={600} style={NUM}>
                          {fmt(a.nota)}
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </ScrollArea>
            )}
          </Bloco>
        </SimpleGrid>

        <Bloco titulo="Comentários" mt="md">
          {comentarios.length === 0 ? (
            <Text size="sm" c="dimmed">
              Nenhum comentário ainda.
            </Text>
          ) : (
            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="sm">
              {comentarios.map((a) => (
                <Paper key={a.id} bg="gray.0" p="sm">
                  <Text size="sm">“{a.comentario}”</Text>
                  <Text size="xs" c="dimmed" mt={4}>
                    {a.perfil} · SUS {fmt(a.nota)}
                  </Text>
                </Paper>
              ))}
            </SimpleGrid>
          )}
        </Bloco>

        <Text size="xs" c="dimmed" mt="xl">
          MVP acadêmico · respostas anônimas · dados fictícios · sem vínculo com a Prefeitura de Maravilha.
        </Text>
      </Container>
    </>
  );
}

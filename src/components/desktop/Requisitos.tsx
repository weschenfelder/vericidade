"use client";

import { Badge, Box, Container, Group, Paper, SimpleGrid, Table, Text, Title } from "@mantine/core";
import { Topo } from "@/components/desktop/comum";

export type Situacao = "Implementado" | "Parcial" | "Simulado" | "Fora do MVP" | "Alterado";
export type Requisito = [codigo: string, texto: string, situacao: Situacao, como: string];

const ORDEM: Situacao[] = ["Implementado", "Parcial", "Simulado", "Alterado", "Fora do MVP"];

const COR: Record<Situacao, string> = {
  Implementado: "green",
  Parcial: "vericidade",
  Simulado: "orange",
  "Fora do MVP": "gray",
  Alterado: "grape",
};

const PLURAL: Record<Situacao, string> = {
  Implementado: "implementados",
  Parcial: "parciais",
  Simulado: "simulados",
  "Fora do MVP": "fora do MVP",
  Alterado: "alterados",
};

const contar = (linhas: Requisito[]) => linhas.reduce<Partial<Record<Situacao, number>>>((a, l) => ((a[l[2]] = (a[l[2]] ?? 0) + 1), a), {});

function SituacaoBadge({ s }: { s: Situacao }) {
  return (
    <Badge variant="light" color={COR[s]} radius="sm" fz="xs" style={{ whiteSpace: "nowrap" }}>
      {s}
    </Badge>
  );
}

function Tabela({ titulo, linhas }: { titulo: string; linhas: Requisito[] }) {
  const cont = contar(linhas);
  return (
    <Box component="section" mt="xl">
      <Group justify="space-between" align="baseline" gap="sm" mb="sm">
        <Title order={2} size="h3">
          {titulo} <Text span c="dimmed" fw={400} inherit>({linhas.length})</Text>
        </Title>
        <Text size="sm" c="dimmed">
          {ORDEM.filter((k) => cont[k])
            .map((k) => `${cont[k]} ${cont[k] === 1 ? k.toLowerCase().replace("mvp", "MVP") : PLURAL[k]}`)
            .join(" · ")}
        </Text>
      </Group>
      <Paper withBorder style={{ overflow: "hidden" }}>
        <Table.ScrollContainer minWidth={780}>
          <Table striped highlightOnHover verticalSpacing="sm" horizontalSpacing="md" fz="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th w={90} fz="xs" c="dimmed">Código</Table.Th>
                <Table.Th w="34%" fz="xs" c="dimmed">Requisito (Etapa 1)</Table.Th>
                <Table.Th w={160} fz="xs" c="dimmed">No MVP</Table.Th>
                <Table.Th fz="xs" c="dimmed">Como foi atendido</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {linhas.map(([c, t, s, n]) => (
                <Table.Tr key={c} style={{ verticalAlign: "top" }}>
                  <Table.Td fw={600} c="vericidade.7" style={{ whiteSpace: "nowrap" }}>
                    {c}
                  </Table.Td>
                  <Table.Td>{t}</Table.Td>
                  <Table.Td>
                    <SituacaoBadge s={s} />
                  </Table.Td>
                  <Table.Td c="dimmed">{n}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>
    </Box>
  );
}

export function Requisitos({ rf, rnf }: { rf: Requisito[]; rnf: Requisito[] }) {
  const total = contar([...rf, ...rnf]);
  return (
    <>
      <Topo ativo="requisitos" />
      <Container size="lg" py="xl">
        <Title order={1}>Requisitos e situação no MVP</Title>
        <Text c="dimmed" mt={6} maw={820}>
          Os {rf.length} requisitos funcionais e {rnf.length} não funcionais definidos na Etapa 1, com o que o protótipo funcional entrega. “Simulado” quer dizer
          que a tela e o fluxo existem, mas a parte externa (gov.br, biometria, equipe de campo) é imitada com dados fictícios.
        </Text>

        <SimpleGrid cols={{ base: 2, sm: 3, md: 5 }} spacing="sm" mt="lg">
          {ORDEM.map((s) => (
            <Paper key={s} withBorder p="md">
              <SituacaoBadge s={s} />
              <Text fz={26} fw={700} lh={1.2} mt={8}>
                {total[s] ?? 0}
              </Text>
              <Text size="xs" c="dimmed">
                de {rf.length + rnf.length} requisitos
              </Text>
            </Paper>
          ))}
        </SimpleGrid>

        <Tabela titulo="Requisitos funcionais" linhas={rf} />
        <Tabela titulo="Requisitos não funcionais" linhas={rnf} />

        <Text size="xs" c="dimmed" mt="xl">
          MVP acadêmico · dados fictícios · sem vínculo com a Prefeitura de Maravilha nem com o gov.br.
        </Text>
      </Container>
    </>
  );
}

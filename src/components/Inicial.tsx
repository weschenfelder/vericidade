"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Accordion, Badge, Box, Container, Divider, Group, NavLink, Paper, Skeleton, Stack, Text, ThemeIcon, Timeline, Title } from "@mantine/core";
import { AlertTriangle, BarChart3, ExternalLink, FileText, LayoutDashboard, Smartphone } from "lucide-react";
import { ITENS_AVISO } from "@/components/TextoAviso";
import { base, BORDA, Marca } from "@/components/desktop/comum";

const L = 390;
const A = 844;
const MOLDURA = 12;
const TOPO = 57;

const ROTEIRO = [
  "Leia o aviso e entre com uma pessoa fictícia (nenhum dado real é pedido).",
  "Toque em Registrar e fotografe algo, ou use uma foto de exemplo.",
  "Confirme a categoria e o local. Se aparecer “Já existe um relato aqui”, apoie com “Eu também vi”.",
  "Confirme com a biometria (simulada) e veja o protocolo e as verificações.",
  "Em Meus pedidos, simule o andamento até a foto do depois e confirme ou conteste.",
  "Responda a avaliação: 10 perguntas rápidas e anônimas.",
];

const ATALHOS = [
  { href: "/painel/", titulo: "Painel da prefeitura", texto: "Fila de triagem, detalhe, ordens de serviço e mapa", Icone: LayoutDashboard },
  { href: "/requisitos/", titulo: "Requisitos do MVP", texto: "O que está implementado, simulado ou fora do escopo", Icone: FileText },
  { href: "/resultados/", titulo: "Resultados da avaliação", texto: "Nota SUS, tempo de registro e respostas", Icone: BarChart3 },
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
    QRCode.toDataURL(u, { margin: 1, width: 360, color: { dark: "#113269", light: "#ffffff" } }).then(setQr);
    const ajustar = () => setEscala(Math.min(1, (window.innerHeight - TOPO - 48) / (A + 2 * MOLDURA)));
    ajustar();
    window.addEventListener("resize", ajustar);
    return () => window.removeEventListener("resize", ajustar);
  }, []);

  return (
    <>
      <Box component="header" bg="white" style={{ borderBottom: BORDA }}>
        <Container size="lg" h={56}>
          <Group h="100%" justify="space-between" wrap="nowrap">
            <Marca />
            <Text size="sm" c="dimmed">
              Zeladoria urbana com relatos verificados · MVP acadêmico
            </Text>
          </Group>
        </Container>
      </Box>

      <Container size="lg" py="lg">
        <Group align="flex-start" gap={40} wrap="nowrap">
          {/* Celular com o app de verdade (mesmo endereço do QR code). */}
          <Box style={{ width: (L + 2 * MOLDURA) * escala, height: (A + 2 * MOLDURA) * escala, flexShrink: 0 }}>
            <Box
              style={{
                width: L + 2 * MOLDURA,
                height: A + 2 * MOLDURA,
                padding: MOLDURA,
                borderRadius: 48,
                background: "#1f2430",
                transform: `scale(${escala})`,
                transformOrigin: "top left",
              }}
            >
              <Box style={{ width: "100%", height: "100%", borderRadius: 37, overflow: "hidden", background: "#fff" }}>
                <iframe src={`${base}/app/`} title="Vericidade — app do cidadão" allow="camera; geolocation; clipboard-write" style={{ width: "100%", height: "100%", border: 0, display: "block" }} />
              </Box>
            </Box>
          </Box>

          <Stack gap="lg" style={{ flex: 1, minWidth: 0 }}>
            <Box>
              <Badge variant="light" radius="sm" fz="xs">
                Protótipo funcional · dados fictícios
              </Badge>
              <Title order={1} mt="sm">
                Teste o protótipo funcional do Vericidade
              </Title>
              <Text c="dimmed" mt="xs" maw={640}>
                Este MVP mostra o fluxo completo: o cidadão fotografa um problema de rua, o app verifica a foto e o local, e a prefeitura faz a triagem e só encerra
                o chamado com a foto do depois. Use o celular ao lado ou abra no seu.
              </Text>
            </Box>

            <Group align="stretch" gap="md" wrap="nowrap">
              <Paper withBorder p="md" w={200} style={{ flexShrink: 0, textAlign: "center" }}>
                {qr ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={qr} alt="QR code para abrir o app no celular" width={150} height={150} style={{ display: "block", margin: "0 auto" }} />
                ) : (
                  <Skeleton w={150} h={150} mx="auto" />
                )}
                <Group gap={6} justify="center" mt="sm">
                  <Smartphone size={15} color="var(--mantine-color-vericidade-7)" />
                  <Text size="sm" fw={600}>
                    Abra no seu celular
                  </Text>
                </Group>
                <Text size="xs" c="dimmed" mt={2} style={{ wordBreak: "break-all" }}>
                  {url}
                </Text>
              </Paper>

              <Paper withBorder style={{ flex: 1, overflow: "hidden" }}>
                {ATALHOS.map((a, i) => (
                  <Box key={a.href}>
                    {i > 0 && <Divider />}
                    <NavLink
                      component="a"
                      href={`${base}${a.href}`}
                      target="_blank"
                      rel="noreferrer"
                      py="md"
                      label={
                        <Text size="sm" fw={600}>
                          {a.titulo}
                        </Text>
                      }
                      description={a.texto}
                      leftSection={
                        <ThemeIcon variant={i === 0 ? "filled" : "light"} size={36} radius="sm">
                          <a.Icone size={18} />
                        </ThemeIcon>
                      }
                      rightSection={<ExternalLink size={15} color="var(--mantine-color-gray-6)" />}
                    />
                  </Box>
                ))}
              </Paper>
            </Group>

            <Paper withBorder p="lg">
              <Title order={2} size="h4" mb="md">
                Roteiro de teste (5 minutos)
              </Title>
              <Timeline active={-1} bulletSize={24} lineWidth={2}>
                {ROTEIRO.map((p, i) => (
                  <Timeline.Item
                    key={i}
                    mt={i ? "md" : 0}
                    bullet={
                      <Text size="xs" fw={700} c="vericidade.7">
                        {i + 1}
                      </Text>
                    }
                  >
                    <Text size="sm" pt={2}>
                      {p}
                    </Text>
                  </Timeline.Item>
                ))}
              </Timeline>
            </Paper>

            <Accordion variant="contained" bg="white">
              <Accordion.Item value="aviso">
                <Accordion.Control icon={<AlertTriangle size={16} color="var(--mantine-color-orange-7)" />}>
                  <Text fw={600} size="sm">
                    Aviso aos testadores
                  </Text>
                </Accordion.Control>
                <Accordion.Panel>
                  <Stack gap="sm">
                    {ITENS_AVISO.map(({ Icone, titulo, texto }) => (
                      <Group key={titulo} align="flex-start" gap="sm" wrap="nowrap">
                        <ThemeIcon variant="light" size={28} radius="sm" mt={2}>
                          <Icone size={15} />
                        </ThemeIcon>
                        <Box>
                          <Text size="sm" fw={600}>
                            {titulo}
                          </Text>
                          <Text size="sm" c="dimmed" lh={1.45}>
                            {texto}
                          </Text>
                        </Box>
                      </Group>
                    ))}
                  </Stack>
                </Accordion.Panel>
              </Accordion.Item>
            </Accordion>

            <Text size="xs" c="dimmed">
              Trabalho da disciplina Prática Profissional e Inserção Comunitária II · Análise e Desenvolvimento de Sistemas · Unoesc · 2026. Sem vínculo com a
              Prefeitura de Maravilha nem com o gov.br. Mapa © colaboradores do OpenStreetMap.
            </Text>
          </Stack>
        </Group>
      </Container>
    </>
  );
}

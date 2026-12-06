"use client";

/* Peças compartilhadas pelas páginas de computador (Mantine). */
import type { ReactNode } from "react";
import { Anchor, Badge, Box, Button, Container, Group, Paper, Text, ThemeIcon, Title, type PaperProps } from "@mantine/core";
import { Ban, CheckCircle2, Clock, ShieldCheck } from "lucide-react";
import { NOME_STATUS } from "@/components/ui";
import type { Selo, Status } from "@/lib/tipos";

export const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const BORDA = "1px solid var(--mantine-color-gray-3)";

export function Marca({ tamanho = "md" }: { tamanho?: "md" | "lg" }) {
  const lg = tamanho === "lg";
  return (
    <Group gap={8} wrap="nowrap">
      <ThemeIcon size={lg ? 34 : 28} radius="sm" aria-hidden>
        <ShieldCheck size={lg ? 20 : 17} strokeWidth={2.2} />
      </ThemeIcon>
      <Text component="span" fw={700} fz={lg ? 22 : 18} lh={1} c="vericidade.7">
        Vericidade
      </Text>
    </Group>
  );
}

export const SELO: Record<Selo, { nome: string; cor: string; Icone: typeof CheckCircle2 }> = {
  verificado: { nome: "Verificado", cor: "green", Icone: CheckCircle2 },
  em_analise: { nome: "Em análise", cor: "orange", Icone: Clock },
  bloqueado: { nome: "Bloqueado", cor: "red", Icone: Ban },
};

export function SeloBadge({ selo }: { selo: Selo }) {
  const s = SELO[selo];
  return (
    <Badge variant="light" color={s.cor} fz="xs" leftSection={<s.Icone size={12} strokeWidth={2.4} />}>
      {s.nome}
    </Badge>
  );
}

/* Status usa etiqueta contornada e neutra; selo usa cor. Assim não se confundem. */
export function StatusBadge({ status }: { status: Status }) {
  const cor = status === "encerrado" ? "green" : status === "recusado" ? "red" : status === "aguardando_confirmacao" ? "vericidade" : "gray";
  return (
    <Badge variant={cor === "gray" ? "default" : "outline"} color={cor} radius="sm" fz="xs" fw={500} style={{ flexShrink: 0 }}>
      {NOME_STATUS[status].painel}
    </Badge>
  );
}

/** Painel com barra de título, usado nos cartões de detalhe e de resultados. */
export function Bloco({ titulo, extra, children, semEspaco, ...props }: { titulo: ReactNode; extra?: ReactNode; children: ReactNode; semEspaco?: boolean } & PaperProps) {
  return (
    <Paper withBorder {...props} style={{ overflow: "hidden" }}>
      <Group justify="space-between" gap="xs" px="md" py={10} style={{ borderBottom: BORDA }}>
        <Text fw={600} size="sm">
          {titulo}
        </Text>
        {extra}
      </Group>
      <Box p={semEspaco ? 0 : "md"}>{children}</Box>
    </Paper>
  );
}

/** Título de página com descrição e ações à direita. */
export function CabecalhoPagina({ titulo, descricao, children }: { titulo: ReactNode; descricao?: ReactNode; children?: ReactNode }) {
  return (
    <Group justify="space-between" align="flex-end" gap="sm" mb="md">
      <Box maw={820} style={{ flex: "1 1 420px" }}>
        <Title order={1} size="h2">
          {titulo}
        </Title>
        {descricao && (
          <Text size="sm" c="dimmed" mt={4}>
            {descricao}
          </Text>
        )}
      </Box>
      {children && (
        <Group gap="sm" wrap="nowrap">
          {children}
        </Group>
      )}
    </Group>
  );
}

const LINKS = [
  { id: "inicio", nome: "Início", href: "/" },
  { id: "painel", nome: "Painel da prefeitura", href: "/painel/" },
  { id: "requisitos", nome: "Requisitos", href: "/requisitos/" },
  { id: "resultados", nome: "Resultados", href: "/resultados/" },
] as const;

/** Barra superior das páginas públicas (início, requisitos, resultados). */
export function Topo({ ativo }: { ativo: (typeof LINKS)[number]["id"] }) {
  return (
    <Box component="header" bg="white" style={{ borderBottom: BORDA }}>
      <Container size="lg" h={56}>
        <Group h="100%" justify="space-between" wrap="nowrap">
          <Group gap="sm" wrap="nowrap">
            <Anchor href={`${base}/`} underline="never" aria-label="Vericidade — início">
              <Marca />
            </Anchor>
            <Badge variant="light" color="gray" radius="sm" visibleFrom="sm">
              MVP acadêmico · dados fictícios
            </Badge>
          </Group>
          <Group component="nav" gap={4} visibleFrom="sm" aria-label="Páginas do MVP">
            {LINKS.map((l) => (
              <Button
                key={l.id}
                component="a"
                href={`${base}${l.href}`}
                size="compact-sm"
                variant={ativo === l.id ? "light" : "subtle"}
                color={ativo === l.id ? "vericidade" : "gray"}
                aria-current={ativo === l.id ? "page" : undefined}
              >
                {l.nome}
              </Button>
            ))}
          </Group>
        </Group>
      </Container>
    </Box>
  );
}

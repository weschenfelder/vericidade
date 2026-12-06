"use client";

/*
 * Mantine só nas páginas de computador (início, painel, requisitos, resultados).
 * O app do celular (/app) não importa este arquivo, então não carrega o Mantine.
 *
 * O CSS em camada (@layer mantine) convive com o Tailwind do globals.css.
 */
import "@mantine/core/styles.layer.css";
import { Badge, createTheme, defaultCssVariablesResolver, MantineProvider, type CSSVariablesResolver, type MantineColorsTuple } from "@mantine/core";

const FONTE = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

// Azul institucional do Vericidade (#1e4fa3) no tom 7.
const vericidade: MantineColorsTuple = ["#eff3fb", "#dae4f6", "#b8ccef", "#8eafe6", "#6691db", "#3d74d1", "#275fbe", "#1e4fa3", "#184086", "#113269"];

const tema = createTheme({
  primaryColor: "vericidade",
  primaryShade: { light: 7, dark: 8 },
  colors: { vericidade },
  defaultRadius: "sm",
  fontFamily: FONTE,
  headings: {
    fontFamily: FONTE,
    fontWeight: "700",
    sizes: {
      h1: { fontSize: "1.75rem", lineHeight: "1.25" },
      h2: { fontSize: "1.375rem", lineHeight: "1.3" },
      h3: { fontSize: "1.125rem", lineHeight: "1.35" },
      h4: { fontSize: "1rem", lineHeight: "1.4" },
    },
  },
  components: {
    // Selo e status em caixa normal: o texto precisa ser lido, não gritado.
    Badge: Badge.extend({ styles: { root: { textTransform: "none", letterSpacing: 0, fontWeight: 600 } } }),
  },
});

/*
 * O layout raiz (fora deste módulo) não tem o atributo data-mantine-color-scheme
 * no <html>; o MantineProvider só o coloca depois da hidratação. Para a página
 * não aparecer sem as cores do tema até lá:
 * - as variáveis do tema claro vão direto para :root;
 * - o conteúdo fica dentro de um elemento que já sai do servidor com o atributo
 *   (display: contents, sem efeito no layout). Modais e menus, que vão para o
 *   fim do <body>, usam o atributo que o provider põe no <html>.
 */
const soClaro: CSSVariablesResolver = (theme) => ({ variables: defaultCssVariablesResolver(theme).light, light: {}, dark: {} });

export function Provedor({ children }: { children: React.ReactNode }) {
  return (
    <MantineProvider theme={tema} forceColorScheme="light" cssVariablesResolver={soClaro}>
      <div data-mantine-color-scheme="light" style={{ display: "contents" }}>
        {children}
      </div>
    </MantineProvider>
  );
}

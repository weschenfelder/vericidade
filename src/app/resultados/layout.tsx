import { Provedor } from "@/components/desktop/Provedor";

/* Página de computador: carrega o Mantine (o app do celular, em /app, não). */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <Provedor>{children}</Provedor>;
}

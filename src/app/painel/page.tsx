import type { Metadata } from "next";
import Painel from "@/components/painel/Painel";

export const metadata: Metadata = { title: "Vericidade — painel da prefeitura (demonstração)" };

export default function Pagina() {
  return <Painel />;
}

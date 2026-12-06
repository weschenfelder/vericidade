import type { Metadata } from "next";
import Resultados from "@/components/Resultados";

export const metadata: Metadata = { title: "Vericidade — resultados da avaliação" };

export default function Pagina() {
  return <Resultados />;
}

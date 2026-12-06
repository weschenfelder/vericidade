import type { Metadata } from "next";
import AppCidadao from "@/components/app/AppCidadao";

export const metadata: Metadata = { title: "Vericidade — app do cidadão (MVP)" };

export default function Pagina() {
  return <AppCidadao />;
}

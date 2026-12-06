"use client";

import { useEffect, useState } from "react";
import { repositorio } from "@/lib/repositorio";
import type { Ocorrencia } from "@/lib/tipos";

/**
 * Fotos completas de um relato (antes e depois). No modo nuvem a lista chega
 * sem fotos, para não baixar megabytes a cada atualização; aqui elas são
 * buscadas só quando uma tela vai mostrá-las. No modo local já vêm prontas.
 */
export function useFotos(o: Ocorrencia | undefined, ativo = true) {
  const [buscadas, setBuscadas] = useState<{ id?: string; foto?: string; fotoDepois?: string }>({});
  const id = o?.id;
  const temDepois = !!o && (o.status === "aguardando_confirmacao" || o.historico.some((e) => e.status === "aguardando_confirmacao"));
  const precisa = ativo && !!o && (!o.foto || (temDepois && !o.fotoDepois));
  const chave = `${id}|${o?.status}|${o?.historico.length}`;

  useEffect(() => {
    if (!precisa || !id) return;
    let vivo = true;
    repositorio()
      .fotos(id)
      .then((f) => vivo && setBuscadas({ id, ...f }))
      .catch(() => {});
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [precisa, chave]);

  const b = buscadas.id === id ? buscadas : {};
  return {
    foto: o?.foto ?? b.foto ?? o?.miniatura,
    fotoDepois: o?.fotoDepois ?? b.fotoDepois,
    temDepois,
  };
}

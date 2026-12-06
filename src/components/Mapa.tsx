"use client";

import { useEffect, useRef } from "react";
import type * as Leaflet from "leaflet";
import { limitarAoRaio } from "@/lib/geo";

export interface Marcador {
  id: string;
  lat: number;
  lng: number;
  cor: string;
  rotulo?: string;
  tipo?: "pino" | "ponto" | "escola" | "voce";
  aoClicar?: () => void;
}

export interface Circulo {
  lat: number;
  lng: number;
  raio: number;
  cor: string;
  tracejado?: boolean;
}

interface Props {
  centro: [number, number];
  zoom?: number;
  marcadores?: Marcador[];
  circulos?: Circulo[];
  linhas?: [number, number][][];
  arrastavel?: {
    lat: number;
    lng: number;
    ancora: [number, number];
    raioMax: number;
    aoMover: (lat: number, lng: number) => void;
  };
  enquadrar?: boolean;
  className?: string;
  estatico?: boolean;
}

function svgPino(cor: string, grande = false) {
  const w = grande ? 34 : 26;
  const h = grande ? 44 : 34;
  return `<svg width="${w}" height="${h}" viewBox="0 0 26 34" xmlns="http://www.w3.org/2000/svg"><path d="M13 33s11-10.3 11-19A11 11 0 0 0 2 14c0 8.7 11 19 11 19z" fill="${cor}" stroke="#fff" stroke-width="2"/><circle cx="13" cy="13.5" r="4.2" fill="#fff"/></svg>`;
}

function icone(L: typeof Leaflet, m: Pick<Marcador, "cor" | "tipo" | "rotulo">, grande = false) {
  if (m.tipo === "ponto") {
    return L.divIcon({
      className: "pino",
      html: `<div style="width:14px;height:14px;border-radius:9px;background:${m.cor};border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.35)"></div>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7],
    });
  }
  if (m.tipo === "voce") {
    return L.divIcon({
      className: "pino",
      html: `<div style="position:relative;width:18px;height:18px"><div class="anel-pulso" style="position:absolute;inset:-6px;border-radius:99px;background:${m.cor}"></div><div style="position:absolute;inset:0;border-radius:99px;background:${m.cor};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4)"></div></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });
  }
  if (m.tipo === "escola") {
    return L.divIcon({
      className: "pino",
      html: `<div style="display:flex;align-items:center;gap:4px;background:#fff;border:1px solid #cbd5e1;border-radius:6px;padding:2px 6px;font-size:11px;font-weight:600;color:#334155;white-space:nowrap;box-shadow:0 1px 2px rgba(0,0,0,.15)">🏫 ${m.rotulo ?? ""}</div>`,
      iconSize: [120, 22],
      iconAnchor: [10, 11],
    });
  }
  const w = grande ? 34 : 26;
  const h = grande ? 44 : 34;
  return L.divIcon({ className: "pino", html: svgPino(m.cor, grande), iconSize: [w, h], iconAnchor: [w / 2, h - 1] });
}

export default function Mapa({ centro, zoom = 17, marcadores = [], circulos = [], linhas = [], arrastavel, enquadrar, className, estatico }: Props) {
  const div = useRef<HTMLDivElement>(null);
  const mapa = useRef<Leaflet.Map | null>(null);
  const camada = useRef<Leaflet.LayerGroup | null>(null);
  const pinoArrastavel = useRef<Leaflet.Marker | null>(null);
  const lib = useRef<typeof Leaflet | null>(null);
  const aoMover = useRef(arrastavel?.aoMover);
  aoMover.current = arrastavel?.aoMover;
  const ancora = useRef(arrastavel?.ancora);
  ancora.current = arrastavel?.ancora;
  const raioMax = useRef(arrastavel?.raioMax ?? 50);
  raioMax.current = arrastavel?.raioMax ?? 50;

  // Cria o mapa uma vez.
  useEffect(() => {
    let vivo = true;
    (async () => {
      const L = (await import("leaflet")).default;
      if (!vivo || !div.current || mapa.current) return;
      lib.current = L;
      const m = L.map(div.current, {
        zoomControl: !estatico,
        attributionControl: true,
        dragging: !estatico,
        scrollWheelZoom: !estatico,
        doubleClickZoom: !estatico,
        touchZoom: !estatico,
        keyboard: !estatico,
      }).setView(centro, zoom);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(m);
      camada.current = L.layerGroup().addTo(m);
      mapa.current = m;
      // Usa a versão mais recente de desenhar(): as props podem ter mudado
      // enquanto o Leaflet carregava.
      desenharAtual.current();
      setTimeout(() => {
        if (vivo && mapa.current === m) m.invalidateSize();
      }, 50);
    })();
    return () => {
      vivo = false;
      // Para animações pendentes antes de remover: sem isso o Leaflet ainda
      // tenta mover o mapa já desmontado (erro "_leaflet_pos").
      mapa.current?.stop();
      mapa.current?.off();
      mapa.current?.remove();
      mapa.current = null;
      pinoArrastavel.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const chave = JSON.stringify({ marcadores: marcadores.map(({ aoClicar: _a, ...r }) => r), circulos, linhas, a: arrastavel ? [arrastavel.ancora] : null });

  function desenhar() {
    const L = lib.current;
    const m = mapa.current;
    const g = camada.current;
    if (!L || !m || !g) return;
    g.clearLayers();
    for (const c of circulos) {
      L.circle([c.lat, c.lng], {
        radius: c.raio,
        color: c.cor,
        weight: 2,
        dashArray: c.tracejado ? "6 6" : undefined,
        fillColor: c.cor,
        fillOpacity: 0.08,
      }).addTo(g);
    }
    for (const l of linhas) L.polyline(l, { color: "#334155", weight: 2, dashArray: "4 5" }).addTo(g);
    for (const mk of marcadores) {
      const marker = L.marker([mk.lat, mk.lng], { icon: icone(L, mk), keyboard: false }).addTo(g);
      if (mk.rotulo && mk.tipo !== "escola") marker.bindTooltip(mk.rotulo, { direction: "top", offset: [0, -30] });
      if (mk.aoClicar) marker.on("click", mk.aoClicar);
    }
    if (arrastavel) {
      if (!pinoArrastavel.current) {
        const p = L.marker([arrastavel.lat, arrastavel.lng], {
          icon: icone(L, { cor: "#1e4fa3" }, true),
          draggable: true,
          autoPan: true,
        }).addTo(m);
        p.on("drag", () => {
          const a = ancora.current;
          if (!a) return;
          const ll = p.getLatLng();
          const [lat, lng] = limitarAoRaio(a, [ll.lat, ll.lng], raioMax.current);
          if (lat !== ll.lat || lng !== ll.lng) p.setLatLng([lat, lng]);
        });
        p.on("dragend", () => {
          const ll = p.getLatLng();
          aoMover.current?.(ll.lat, ll.lng);
        });
        pinoArrastavel.current = p;
      }
    }
    if (enquadrar) {
      const pts: [number, number][] = [
        ...marcadores.map((x) => [x.lat, x.lng] as [number, number]),
        ...(arrastavel ? [[arrastavel.lat, arrastavel.lng] as [number, number]] : []),
      ];
      if (pts.length > 1) m.fitBounds(L.latLngBounds(pts), { padding: [36, 36], maxZoom: 18, animate: false });
    }
  }

  const desenharAtual = useRef(desenhar);
  desenharAtual.current = desenhar;

  useEffect(() => {
    desenhar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);

  // isolation: as camadas do Leaflet usam z-index 400–1000; isolando o mapa,
  // elas não passam por cima de rodapés fixos e folhas do app.
  return <div ref={div} className={className ?? "h-48 w-full"} style={{ isolation: "isolate" }} />;
}

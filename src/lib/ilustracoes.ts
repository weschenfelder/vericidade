import type { Categoria } from "./tipos";

/*
 * "Fotos" fictícias desenhadas em SVG, no mesmo estilo das telas do Figma.
 * Servem de foto de exemplo para quem testa sem câmera (ou não quer
 * fotografar a própria rua) e de foto dos dados de demonstração.
 */

const PALETAS = [
  { ceu1: "#dbe8f7", ceu2: "#eef4fb", predio: ["#a9b8cf", "#c3cfe0", "#b6c4d8"] },
  { ceu1: "#e3ecf6", ceu2: "#f4f7fb", predio: ["#b4bfd0", "#9fb0c8", "#cbd5e3"] },
  { ceu1: "#d6e6f5", ceu2: "#edf3fa", predio: ["#c0cadb", "#aab9cf", "#d0d8e5"] },
];

function cenario(v: number, noite = false): string {
  const p = PALETAS[v % PALETAS.length];
  const ceu1 = noite ? "#3b4a6b" : p.ceu1;
  const ceu2 = noite ? "#6b7aa0" : p.ceu2;
  const desl = (v * 37) % 60;
  const janela = noite ? "#f7d774" : "#ffffff";
  return `
  <defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ceu1}"/><stop offset="1" stop-color="${ceu2}"/></linearGradient></defs>
  <rect width="400" height="300" fill="url(#c)"/>
  ${noite ? "" : `<circle cx="${330 - desl}" cy="52" r="20" fill="#fbe7a1" opacity=".9"/>`}
  <rect x="${10 + desl / 3}" y="78" width="78" height="92" rx="3" fill="${p.predio[0]}"/>
  <rect x="${108 + desl / 4}" y="52" width="64" height="118" rx="3" fill="${p.predio[1]}"/>
  <rect x="${262 - desl / 5}" y="88" width="92" height="82" rx="3" fill="${p.predio[2]}"/>
  ${[0, 1, 2]
    .map(
      (i) =>
        `<rect x="${24 + desl / 3 + i * 20}" y="96" width="12" height="12" fill="${janela}" opacity=".85"/><rect x="${24 + desl / 3 + i * 20}" y="122" width="12" height="12" fill="${janela}" opacity=".85"/>`,
    )
    .join("")}
  ${[0, 1]
    .map(
      (i) =>
        `<rect x="${120 + desl / 4 + i * 24}" y="70" width="14" height="14" fill="${janela}" opacity=".85"/><rect x="${120 + desl / 4 + i * 24}" y="98" width="14" height="14" fill="${janela}" opacity=".85"/>`,
    )
    .join("")}
  <rect x="${200}" y="122" width="6" height="48" fill="#7a5a3a"/>
  <circle cx="203" cy="112" r="20" fill="#5b9a62"/>
  <rect y="170" width="400" height="16" fill="#c9ced8"/>
  <rect y="186" width="400" height="114" fill="#6b7280"/>
  <rect x="20" y="238" width="44" height="6" fill="#f3f4f6"/>
  <rect x="120" y="238" width="44" height="6" fill="#f3f4f6"/>
  <rect x="236" y="238" width="44" height="6" fill="#f3f4f6"/>
  <rect x="336" y="238" width="44" height="6" fill="#f3f4f6"/>`;
}

function elemento(cat: Categoria, depois: boolean): string {
  switch (cat) {
    case "buraco":
      return depois
        ? `<rect x="140" y="236" width="130" height="40" rx="6" fill="#4b5563"/><rect x="140" y="236" width="130" height="40" rx="6" fill="none" stroke="#9ca3af" stroke-dasharray="4 3"/>`
        : `<ellipse cx="205" cy="258" rx="74" ry="24" fill="#3a3f47"/><ellipse cx="205" cy="256" rx="58" ry="16" fill="#1f2328"/><ellipse cx="214" cy="258" rx="22" ry="5" fill="#53627a" opacity=".7"/>
           <path d="M131 258 l-26 -10 M280 254 l30 -8 M150 276 l-16 14 M262 274 l18 12" stroke="#2b2f36" stroke-width="3" fill="none"/>`;
    case "vazamento":
      return depois
        ? `<rect x="150" y="160" width="14" height="30" fill="#9aa3b2"/><rect x="146" y="186" width="22" height="8" fill="#7d8798"/>`
        : `<rect x="150" y="160" width="14" height="30" fill="#9aa3b2"/><rect x="146" y="186" width="22" height="8" fill="#7d8798"/>
           <path d="M157 194 q-4 12 0 22" stroke="#60a5fa" stroke-width="5" fill="none"/>
           <ellipse cx="190" cy="250" rx="110" ry="26" fill="#93c5fd" opacity=".75"/><ellipse cx="170" cy="246" rx="40" ry="8" fill="#dbeafe" opacity=".8"/>`;
    case "lixo":
      return depois
        ? `<rect x="300" y="150" width="34" height="40" rx="4" fill="#2f855a"/><rect x="296" y="146" width="42" height="8" rx="2" fill="#276749"/>`
        : `<rect x="300" y="150" width="34" height="40" rx="4" fill="#2f855a"/><rect x="296" y="146" width="42" height="8" rx="2" fill="#276749"/>
           <ellipse cx="236" cy="196" rx="30" ry="24" fill="#1f2937"/><ellipse cx="276" cy="200" rx="24" ry="20" fill="#374151"/><ellipse cx="200" cy="204" rx="20" ry="16" fill="#111827"/>
           <rect x="170" y="206" width="22" height="12" fill="#d97706" transform="rotate(-14 180 212)"/><circle cx="312" cy="214" r="7" fill="#e5e7eb"/>`;
    case "galho":
      return depois
        ? `<rect x="200" y="122" width="6" height="48" fill="#7a5a3a"/>`
        : `<path d="M110 200 L300 186" stroke="#7a5a3a" stroke-width="10" stroke-linecap="round"/><path d="M180 196 L210 166 M240 191 L262 160 M150 198 L130 172" stroke="#7a5a3a" stroke-width="6" stroke-linecap="round"/>
           <circle cx="212" cy="160" r="16" fill="#4d8a55"/><circle cx="264" cy="154" r="18" fill="#5b9a62"/><circle cx="128" cy="166" r="14" fill="#4d8a55"/><circle cx="300" cy="180" r="12" fill="#5b9a62"/>`;
    case "iluminacao":
      return `<rect x="296" y="60" width="7" height="126" fill="#4b5563"/><path d="M299 62 q0 -16 -30 -16" stroke="#4b5563" stroke-width="6" fill="none"/>
        <rect x="252" y="44" width="28" height="10" rx="3" fill="${depois ? "#fde68a" : "#6b7280"}"/>
        ${depois ? `<path d="M254 54 L232 170 L300 170 L278 54 Z" fill="#fde68a" opacity=".35"/>` : `<path d="M262 60 l-8 10 M272 60 l8 10" stroke="#cbd5e1" stroke-width="2"/>`}`;
    default:
      return depois
        ? ``
        : `<path d="M200 200 L220 250 L180 250 Z" fill="#f97316"/><rect x="176" y="250" width="48" height="8" rx="2" fill="#ea580c"/><rect x="190" y="220" width="20" height="6" fill="#fff"/>`;
  }
}

export function svgIlustracao(cat: Categoria, depois = false, variante = 0): string {
  const noite = cat === "iluminacao";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300">${cenario(variante, noite)}${elemento(cat, depois)}</svg>`;
}

export function urlIlustracao(cat: Categoria, depois = false, variante = 0): string {
  return "data:image/svg+xml;utf8," + encodeURIComponent(svgIlustracao(cat, depois, variante));
}

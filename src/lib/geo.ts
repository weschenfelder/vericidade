/** Centro de Maravilha (SC). */
export const CENTRO: [number, number] = [-26.7658, -53.1739];

/**
 * Retângulo aproximado do território de Maravilha, usado na verificação
 * "dentro do município" do MVP. A versão final usaria o contorno oficial
 * do IBGE com uma consulta PostGIS (ST_Contains).
 */
export const LIMITES = { latMin: -26.86, latMax: -26.68, lngMin: -53.28, lngMax: -53.08 };

const R = 6371000;
const rad = (g: number) => (g * Math.PI) / 180;

/** Distância em metros entre dois pontos (fórmula de haversine). */
export function distancia(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Desloca um ponto em metros para norte (dn) e leste (de). */
export function deslocar(lat: number, lng: number, dn: number, de: number): [number, number] {
  const nLat = lat + (dn / R) * (180 / Math.PI);
  const nLng = lng + (de / (R * Math.cos(rad(lat)))) * (180 / Math.PI);
  return [nLat, nLng];
}

/** Traz um ponto de volta para dentro de um raio máximo em torno da âncora. */
export function limitarAoRaio(
  ancora: [number, number],
  ponto: [number, number],
  raio: number,
): [number, number] {
  const d = distancia(ancora[0], ancora[1], ponto[0], ponto[1]);
  if (d <= raio) return ponto;
  const f = raio / d;
  return [ancora[0] + (ponto[0] - ancora[0]) * f, ancora[1] + (ponto[1] - ancora[1]) * f];
}

export function dentroDoMunicipio(lat: number, lng: number): boolean {
  return (
    lat >= LIMITES.latMin && lat <= LIMITES.latMax && lng >= LIMITES.lngMin && lng <= LIMITES.lngMax
  );
}

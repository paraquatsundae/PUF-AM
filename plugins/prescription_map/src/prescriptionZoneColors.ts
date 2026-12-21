export type ZoneColor = { stroke: string; fill: string };

export const ZONE_COLOR_PALETTE: ZoneColor[] = [
  { stroke: '#c2410c', fill: '#fb923c' },
  { stroke: '#1d4ed8', fill: '#60a5fa' },
  { stroke: '#15803d', fill: '#4ade80' },
  { stroke: '#7e22ce', fill: '#c084fc' },
  { stroke: '#b45309', fill: '#fcd34d' },
  { stroke: '#0f766e', fill: '#5eead4' },
  { stroke: '#be123c', fill: '#fb7185' },
  { stroke: '#4338ca', fill: '#a5b4fc' },
  { stroke: '#65a30d', fill: '#bef264' },
  { stroke: '#9d174d', fill: '#f9a8d4' },
];

export function zoneColorForIndex(index: number): ZoneColor {
  return ZONE_COLOR_PALETTE[index % ZONE_COLOR_PALETTE.length];
}

function darkenHex(hex: string): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const channel = (shift: number) => Math.round(((n >> shift) & 255) * 0.62).toString(16).padStart(2, '0');
  return `#${channel(16)}${channel(8)}${channel(0)}`;
}

/** List swatch uses the colour the operator picked. */
export function zoneColorFromHex(hex: string): ZoneColor {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  const fill = match ? `#${match[1].toLowerCase()}` : '#e11d48';
  return { fill, stroke: darkenHex(fill) };
}

/** Saturated colour for a hue in degrees, used by the red-to-green split. */
export function zoneColorFromHue(hue: number): ZoneColor {
  const h = (((hue % 360) + 360) % 360) / 60;
  const s = 0.72;
  const l = 0.48;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 1) [r, g, b] = [c, x, 0];
  else if (h < 2) [r, g, b] = [x, c, 0];
  else if (h < 3) [r, g, b] = [0, c, x];
  else if (h < 4) [r, g, b] = [0, x, c];
  else if (h < 5) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const byte = (n: number) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
  return zoneColorFromHex(`#${byte(r)}${byte(g)}${byte(b)}`);
}

export function zoneColorKey(color: ZoneColor): string {
  return `${color.stroke}|${color.fill}`;
}
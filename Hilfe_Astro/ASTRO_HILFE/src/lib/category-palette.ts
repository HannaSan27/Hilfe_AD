/**
 * Sistema centralizado de identidad cromática por categorías y variaciones por trabajador.
 *
 * - Cada categoría posee un color principal representativo y 10 variaciones armónicas.
 * - Cada trabajador recibe de forma determinista y estable (según su ID/identificador)
 *   una variación dentro de la familia cromática de su categoría.
 * - Diseñado para integrarse mediante variables CSS tanto en SSR (Astro) como en el cliente.
 */

export interface ColorVariant {
  index: number;
  name: string;
  accent: string;
  accentDeep: string;
  accentLight: string;
  rgb: string;
  gradientEnd: string;
  haloPosition: string;
  gradientAngle: number;
}

export interface CategoryPalette {
  key: string;
  label: string;
  primary: string;
  primaryDeep: string;
  primaryLight: string;
  primaryRgb: string;
  iconSvg: string;
  variants: ColorVariant[];
}

interface RawVariantSpec {
  name: string;
  accent: string;
  accentDeep: string;
  accentLight: string;
  gradientEnd: string;
}

const HALO_POSITIONS = [
  '90% 10%',
  '12% 14%',
  '82% 86%',
  '50% 6%',
  '18% 82%',
  '92% 48%',
  '8% 46%',
  '74% 16%',
  '28% 12%',
  '64% 88%',
];

const GRADIENT_ANGLES = [135, 148, 122, 160, 115, 142, 128, 154, 118, 145];

function hexToRgbTuple(hex: string): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `${r}, ${g}, ${b}`;
}

function buildVariants(specs: RawVariantSpec[]): ColorVariant[] {
  return specs.map((spec, index) => ({
    index,
    name: spec.name,
    accent: spec.accent,
    accentDeep: spec.accentDeep,
    accentLight: spec.accentLight,
    rgb: hexToRgbTuple(spec.accent),
    gradientEnd: spec.gradientEnd,
    haloPosition: HALO_POSITIONS[index % HALO_POSITIONS.length],
    gradientAngle: GRADIENT_ANGLES[index % GRADIENT_ANGLES.length],
  }));
}

/** Paletas maestras por familia semántica */
const PALETTE_FAMILIES: Record<string, CategoryPalette> = {
  /** Hogar y arreglos / Construcción: familia Naranja & Terracota */
  hogar_arreglos: {
    key: 'hogar_arreglos',
    label: 'Hogar y arreglos',
    primary: '#ea580c',
    primaryDeep: '#9a3412',
    primaryLight: '#fb923c',
    primaryRgb: '234, 88, 12',
    iconSvg:
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
    variants: buildVariants([
      { name: 'Naranja Terracota', accent: '#ea580c', accentDeep: '#9a3412', accentLight: '#fdba74', gradientEnd: '#c2410c' },
      { name: 'Ámbar Solar', accent: '#d97706', accentDeep: '#92400e', accentLight: '#fcd34d', gradientEnd: '#b45309' },
      { name: 'Cobre Tostado', accent: '#c2410c', accentDeep: '#7c2d12', accentLight: '#fb923c', gradientEnd: '#9a3412' },
      { name: 'Coral Cálido', accent: '#f97316', accentDeep: '#9a3412', accentLight: '#fed7aa', gradientEnd: '#ea580c' },
      { name: 'Ocre Artesanal', accent: '#b45309', accentDeep: '#78350f', accentLight: '#f59e0b', gradientEnd: '#92400e' },
      { name: 'Siena Profundo', accent: '#9a3412', accentDeep: '#6c2710', accentLight: '#f97316', gradientEnd: '#7c2d12' },
      { name: 'Mandarina Suave', accent: '#e06d24', accentDeep: '#8c3b0e', accentLight: '#fdba74', gradientEnd: '#c45314' },
      { name: 'Bronce Dorado', accent: '#ca8a04', accentDeep: '#713f12', accentLight: '#fde047', gradientEnd: '#a16207' },
      { name: 'Ladrillo Noble', accent: '#dc4a2a', accentDeep: '#882412', accentLight: '#fca5a5', gradientEnd: '#b9381c' },
      { name: 'Durazno Tostado', accent: '#d96b43', accentDeep: '#873619', accentLight: '#fed7aa', gradientEnd: '#b84f2a' },
    ]),
  },

  /** Servicios domésticos / Hogar y mantenimiento: familia Verde Esmeralda */
  servicios_domesticos: {
    key: 'servicios_domesticos',
    label: 'Servicios domésticos',
    primary: '#059669',
    primaryDeep: '#065f46',
    primaryLight: '#34d399',
    primaryRgb: '5, 150, 105',
    iconSvg:
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M9 21v-6a3 3 0 0 1 6 0v6"/></svg>',
    variants: buildVariants([
      { name: 'Verde Esmeralda', accent: '#059669', accentDeep: '#065f46', accentLight: '#6ee7b7', gradientEnd: '#047857' },
      { name: 'Bosque Profundo', accent: '#047857', accentDeep: '#064e3b', accentLight: '#34d399', gradientEnd: '#065f46' },
      { name: 'Menta Fresca', accent: '#10b981', accentDeep: '#047857', accentLight: '#a7f3d0', gradientEnd: '#059669' },
      { name: 'Salvia Sereno', accent: '#2b7a62', accentDeep: '#184e3e', accentLight: '#86efac', gradientEnd: '#1f5e4b' },
      { name: 'Jade Luminoso', accent: '#0d9488', accentDeep: '#115e59', accentLight: '#5eead4', gradientEnd: '#0f766e' },
      { name: 'Pino Nórdico', accent: '#15803d', accentDeep: '#14532d', accentLight: '#86efac', gradientEnd: '#166534' },
      { name: 'Olivo Suave', accent: '#4d7c0f', accentDeep: '#365314', accentLight: '#bef264', gradientEnd: '#3f6212' },
      { name: 'Trébol Vivo', accent: '#16a34a', accentDeep: '#14532d', accentLight: '#4ade80', gradientEnd: '#15803d' },
      { name: 'Aguamarina', accent: '#0f9b8e', accentDeep: '#115e59', accentLight: '#5eead4', gradientEnd: '#0d7b70' },
      { name: 'Eucalipto Pastel', accent: '#2f9e79', accentDeep: '#165b44', accentLight: '#a7f3d0', gradientEnd: '#207d5e' },
    ]),
  },

  /** Belleza informal / Estética: familia Rosa & Frambuesa */
  belleza: {
    key: 'belleza',
    label: 'Belleza informal',
    primary: '#db2777',
    primaryDeep: '#9d174d',
    primaryLight: '#f472b6',
    primaryRgb: '219, 39, 119',
    iconSvg:
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z"/><path d="M5 18l1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2z"/><path d="M19 15l.7 1.3 1.3.7-1.3.7-.7 1.3-.7-1.3-1.3-.7 1.3-.7.7-1.3z"/></svg>',
    variants: buildVariants([
      { name: 'Rosa Frambuesa', accent: '#db2777', accentDeep: '#9d174d', accentLight: '#f9a8d4', gradientEnd: '#be185d' },
      { name: 'Magenta Editorial', accent: '#c026d3', accentDeep: '#86198f', accentLight: '#f0abfc', gradientEnd: '#a21caf' },
      { name: 'Rubí Suave', accent: '#e11d48', accentDeep: '#9f1239', accentLight: '#fda4af', gradientEnd: '#be123c' },
      { name: 'Peonía Pastel', accent: '#ec4899', accentDeep: '#9d174d', accentLight: '#fbcfe8', gradientEnd: '#db2777' },
      { name: 'Ciruela Cálida', accent: '#9d174d', accentDeep: '#701137', accentLight: '#f472b6', gradientEnd: '#831843' },
      { name: 'Coral Rosado', accent: '#f43f5e', accentDeep: '#9f1239', accentLight: '#fecdd3', gradientEnd: '#e11d48' },
      { name: 'Orquídea Sutil', accent: '#a21caf', accentDeep: '#701a75', accentLight: '#e879f9', gradientEnd: '#86198f' },
      { name: 'Vino Rosado', accent: '#be185d', accentDeep: '#831843', accentLight: '#f472b6', gradientEnd: '#9d174d' },
      { name: 'Palo de Rosa', accent: '#c45175', accentDeep: '#7d2944', accentLight: '#f9a8d4', gradientEnd: '#a33c5d' },
      { name: 'Fucsia Luminoso', accent: '#d946ef', accentDeep: '#86198f', accentLight: '#f5d0fe', gradientEnd: '#c026d3' },
    ]),
  },

  /** Transporte y ayuda / Tecnología: familia Azul Cobalto (10 tonos exactos del espectro azul) */
  transporte_tecnologia: {
    key: 'transporte_tecnologia',
    label: 'Transporte y ayuda',
    primary: '#2563eb',
    primaryDeep: '#1e40af',
    primaryLight: '#60a5fa',
    primaryRgb: '37, 99, 235',
    iconSvg:
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M10 17h4V5H2v12h3"/><path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5v8h1"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>',
    variants: buildVariants([
      { name: 'Azul Profundo', accent: '#1d4ed8', accentDeep: '#1e3a8a', accentLight: '#93c5fd', gradientEnd: '#1e40af' },
      { name: 'Azul Eléctrico', accent: '#2563eb', accentDeep: '#1e40af', accentLight: '#60a5fa', gradientEnd: '#1d4ed8' },
      { name: 'Azul Celeste', accent: '#0284c7', accentDeep: '#075985', accentLight: '#7dd3fc', gradientEnd: '#0369a1' },
      { name: 'Azul Grisáceo', accent: '#476582', accentDeep: '#2b4054', accentLight: '#94a3b8', gradientEnd: '#334d66' },
      { name: 'Azul Petróleo', accent: '#0e7490', accentDeep: '#155e75', accentLight: '#67e8f9', gradientEnd: '#155e75' },
      { name: 'Azul Pastel', accent: '#3b82f6', accentDeep: '#1d4ed8', accentLight: '#bfdbfe', gradientEnd: '#2563eb' },
      { name: 'Azul Índigo', accent: '#4338ca', accentDeep: '#312e81', accentLight: '#a5b4fc', gradientEnd: '#3730a3' },
      { name: 'Azul Turquesa', accent: '#0891b2', accentDeep: '#164e63', accentLight: '#67e8f9', gradientEnd: '#0e7490' },
      { name: 'Azul Medianoche', accent: '#1e3a8a', accentDeep: '#172554', accentLight: '#93c5fd', gradientEnd: '#1e40af' },
      { name: 'Azul Acero', accent: '#336699', accentDeep: '#1e3f60', accentLight: '#93c5fd', gradientEnd: '#264d73' },
    ]),
  },

  /** Cuidado personal / Educación: familia Violeta & Índigo */
  cuidado_educacion: {
    key: 'cuidado_educacion',
    label: 'Cuidado personal',
    primary: '#7c3aed',
    primaryDeep: '#5b21b6',
    primaryLight: '#a78bfa',
    primaryRgb: '124, 58, 237',
    iconSvg:
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
    variants: buildVariants([
      { name: 'Violeta Real', accent: '#7c3aed', accentDeep: '#5b21b6', accentLight: '#c4b5fd', gradientEnd: '#6d28d9' },
      { name: 'Lavanda Serena', accent: '#8b5cf6', accentDeep: '#5b21b6', accentLight: '#ddd6fe', gradientEnd: '#7c3aed' },
      { name: 'Amatista Profundo', accent: '#6d28d9', accentDeep: '#4c1d95', accentLight: '#a78bfa', gradientEnd: '#5b21b6' },
      { name: 'Índigo Suave', accent: '#6366f1', accentDeep: '#3730a3', accentLight: '#c7d2fe', gradientEnd: '#4f46e5' },
      { name: 'Púrpura Nocturno', accent: '#5b21b6', accentDeep: '#3b0764', accentLight: '#c4b5fd', gradientEnd: '#4c1d95' },
      { name: 'Lila Pastel', accent: '#9333ea', accentDeep: '#6b21a8', accentLight: '#e9d5ff', gradientEnd: '#7e22ce' },
      { name: 'Ciruela Violeta', accent: '#7e22ce', accentDeep: '#581c87', accentLight: '#d8b4fe', gradientEnd: '#6b21a8' },
      { name: 'Berenjena Noble', accent: '#581c87', accentDeep: '#3b0764', accentLight: '#c4b5fd', gradientEnd: '#4c1d95' },
      { name: 'Malva Grisáceo', accent: '#6e63a8', accentDeep: '#433a70', accentLight: '#c4b5fd', gradientEnd: '#564c8c' },
      { name: 'Zafiro Violeta', accent: '#4f46e5', accentDeep: '#312e81', accentLight: '#a5b4fc', gradientEnd: '#4338ca' },
    ]),
  },

  /** Diseño y creatividad (soporte para categorías creativas futuras) */
  diseno_creatividad: {
    key: 'diseno_creatividad',
    label: 'Diseño y creatividad',
    primary: '#0891b2',
    primaryDeep: '#155e75',
    primaryLight: '#22d3ee',
    primaryRgb: '8, 145, 178',
    iconSvg:
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>',
    variants: buildVariants([
      { name: 'Cian Creativo', accent: '#0891b2', accentDeep: '#155e75', accentLight: '#67e8f9', gradientEnd: '#0e7490' },
      { name: 'Turquesa Studio', accent: '#06b6d4', accentDeep: '#0e7490', accentLight: '#a5f3fc', gradientEnd: '#0891b2' },
      { name: 'Teal Editorial', accent: '#0d9488', accentDeep: '#115e59', accentLight: '#5eead4', gradientEnd: '#0f766e' },
      { name: 'Océano Profundo', accent: '#0369a1', accentDeep: '#0c4a6e', accentLight: '#7dd3fc', gradientEnd: '#075985' },
      { name: 'Laguna Pastel', accent: '#22a6b3', accentDeep: '#146870', accentLight: '#99f6e4', gradientEnd: '#198691' },
      { name: 'Zafiro Claro', accent: '#0284c7', accentDeep: '#075985', accentLight: '#bae6fd', gradientEnd: '#0369a1' },
      { name: 'Petróleo Intenso', accent: '#155e75', accentDeep: '#083344', accentLight: '#67e8f9', gradientEnd: '#164e63' },
      { name: 'Menta Eléctrica', accent: '#14b8a6', accentDeep: '#0f766e', accentLight: '#99f6e4', gradientEnd: '#0d9488' },
      { name: 'Gris Glacial', accent: '#457b9d', accentDeep: '#26495f', accentLight: '#a8dadc', gradientEnd: '#325d78' },
      { name: 'Índigo Cian', accent: '#2b6cb0', accentDeep: '#1a4370', accentLight: '#90cdf4', gradientEnd: '#20528a' },
    ]),
  },
};

const FAMILY_ORDER = [
  PALETTE_FAMILIES.hogar_arreglos,
  PALETTE_FAMILIES.servicios_domesticos,
  PALETTE_FAMILIES.belleza,
  PALETTE_FAMILIES.transporte_tecnologia,
  PALETTE_FAMILIES.cuidado_educacion,
  PALETTE_FAMILIES.diseno_creatividad,
];

function normalizeText(value: string | number | null | undefined): string {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/** Hash FNV-1a 32-bit estable para asignación determinista */
export function stableHash(seed: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  // Mezcla adicional (avalanche) para evitar colisiones en IDs consecutivos (1, 2, 3...)
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0xc2b2ae35);
  hash ^= hash >>> 16;
  return hash >>> 0;
}

/**
 * Resuelve la paleta de una categoría a partir de su ID o nombre.
 * Escala automáticamente si se crean nuevas categorías en el futuro.
 */
export function getCategoryPalette(
  categoryName?: string | null,
  categoryId?: string | number | null
): CategoryPalette {
  const norm = normalizeText(categoryName);

  // Coincidencias semánticas directas (actuales y futuras)
  if (/(hogar.*arreglo|arreglo|construc|plomer|electric|carpinter|pintur|albanil|ferreter)/.test(norm)) {
    return PALETTE_FAMILIES.hogar_arreglos;
  }
  if (/(domest|limpiez|aseo|lavado|mantenim|jardin)/.test(norm)) {
    return PALETTE_FAMILIES.servicios_domesticos;
  }
  if (/(bellez|peluquer|manicur|estetic|maquill|barber|spa)/.test(norm)) {
    return PALETTE_FAMILIES.belleza;
  }
  if (/(transport|domicil|mandad|mudanz|tecnolog|software|comput|soporte|red)/.test(norm)) {
    return PALETTE_FAMILIES.transporte_tecnologia;
  }
  if (/(cuidad|personal|educac|tutor|clase|ninera|adulto|mascota|salud)/.test(norm)) {
    return PALETTE_FAMILIES.cuidado_educacion;
  }
  if (/(disen|creativ|foto|video|arte|marketing)/.test(norm)) {
    return PALETTE_FAMILIES.diseno_creatividad;
  }

  // Coincidencia por ID conocido en base de datos Hilf'e
  const numericId = Number(categoryId);
  if (Number.isInteger(numericId) && numericId >= 1 && numericId <= 5) {
    return FAMILY_ORDER[numericId - 1];
  }

  // Respaldo determinista para futuras categorías desconocidas
  const seed = norm || String(categoryId ?? 'default');
  return FAMILY_ORDER[stableHash(seed) % FAMILY_ORDER.length];
}

/**
 * Obtiene la variación cromática estable (de 0 a 9) para un trabajador dentro de su categoría.
 * Nunca cambia al recargar la página.
 */
export function getWorkerColorVariant(params: {
  workerId: string | number;
  workerName?: string | null;
  categoryName?: string | null;
  categoryId?: string | number | null;
  explicitVariantIndex?: number | null;
}): { palette: CategoryPalette; variant: ColorVariant } {
  const palette = getCategoryPalette(params.categoryName, params.categoryId);
  let idx: number;

  if (
    typeof params.explicitVariantIndex === 'number' &&
    Number.isInteger(params.explicitVariantIndex) &&
    params.explicitVariantIndex >= 0
  ) {
    idx = params.explicitVariantIndex % palette.variants.length;
  } else {
    const seed = `${palette.key}::${String(params.workerId)}::${normalizeText(params.workerName)}`;
    idx = stableHash(seed) % palette.variants.length;
  }

  return {
    palette,
    variant: palette.variants[idx],
  };
}

/**
 * Genera el string de estilo inline con CSS Custom Properties para cualquier tarjeta o perfil.
 */
export function getWorkerCssVars(params: {
  workerId: string | number;
  workerName?: string | null;
  categoryName?: string | null;
  categoryId?: string | number | null;
  explicitVariantIndex?: number | null;
}): string {
  const { palette, variant } = getWorkerColorVariant(params);
  return [
    `--cat-primary: ${palette.primary}`,
    `--cat-primary-deep: ${palette.primaryDeep}`,
    `--cat-primary-light: ${palette.primaryLight}`,
    `--cat-primary-rgb: ${palette.primaryRgb}`,
    `--worker-accent: ${variant.accent}`,
    `--worker-accent-deep: ${variant.accentDeep}`,
    `--worker-accent-light: ${variant.accentLight}`,
    `--worker-accent-rgb: ${variant.rgb}`,
    `--worker-gradient-end: ${variant.gradientEnd}`,
    `--worker-halo-pos: ${variant.haloPosition}`,
    `--worker-angle: ${variant.gradientAngle}deg`,
  ].join('; ');
}

export function getCategoryCssVars(
  categoryName?: string | null,
  categoryId?: string | number | null
): string {
  const palette = getCategoryPalette(categoryName, categoryId);
  return [
    `--cat-primary: ${palette.primary}`,
    `--cat-primary-deep: ${palette.primaryDeep}`,
    `--cat-primary-light: ${palette.primaryLight}`,
    `--cat-primary-rgb: ${palette.primaryRgb}`,
  ].join('; ');
}

/** Lista de categorías base del catálogo (usada como estructura inicial y respaldo) */
export const BASE_CATEGORIES_METADATA = [
  {
    Id_Categoria: 1,
    Nombre_Categoria: 'Hogar y arreglos',
    Descripcion: 'Plomería, electricidad, carpintería y reparaciones generales del hogar.',
  },
  {
    Id_Categoria: 2,
    Nombre_Categoria: 'Servicios domésticos',
    Descripcion: 'Limpieza profunda, lavado, planchado y organización integral de espacios.',
  },
  {
    Id_Categoria: 3,
    Nombre_Categoria: 'Belleza informal',
    Descripcion: 'Peluquería, manicure, maquillaje y estilismo profesional a domicilio.',
  },
  {
    Id_Categoria: 4,
    Nombre_Categoria: 'Transporte y ayuda',
    Descripcion: 'Domicilios, mandados rápidos, logística urbana y ayuda con mudanzas.',
  },
  {
    Id_Categoria: 5,
    Nombre_Categoria: 'Cuidado personal',
    Descripcion: 'Acompañamiento de adultos mayores, niñeras y cuidado responsable de mascotas.',
  },
];

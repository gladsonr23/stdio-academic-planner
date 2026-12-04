export type PaletteTokens = {
  paper: string
  card: string
  ink: string
  muted: string
  brand: string
  brandDeep: string
  onBrand: string
  wash: string
  highlight: string
  success: string
  alert: string
  secondary?: string
}

export const palettes = {
  forest: {
    name: 'Forest Ink',
    label: 'deep green + marker yellow',
    light: { paper: '#F3F1EA', card: '#FFFFFF', ink: '#10201A', muted: '#5C6B63', brand: '#0F5C47', brandDeep: '#0A4535', onBrand: '#FFFFFF', wash: '#DDEDE5', highlight: '#F4D35E', success: '#3DDC97', alert: '#E4572E' },
    dark: { paper: '#0A1410', card: '#112019', ink: '#E8F3ED', muted: '#8FA79B', brand: '#4ADE9F', brandDeep: '#2FC080', onBrand: '#06281B', wash: '#153126', highlight: '#F4D35E', success: '#3DDC97', alert: '#FF7A55' },
  },
  terracotta: {
    name: 'Terracotta + Navy',
    label: 'warm clay + deep navy',
    light: { paper: '#F6F2EC', card: '#FFFFFF', ink: '#141B2D', muted: '#667085', brand: '#D9552B', brandDeep: '#B94320', onBrand: '#0E1320', wash: '#FBE5DC', highlight: '#FFD166', success: '#2A9D8F', alert: '#B42318', secondary: '#1F3A5F' },
    dark: { paper: '#0E1320', card: '#161D30', ink: '#EEF1F8', muted: '#98A2B8', brand: '#FF7A4D', brandDeep: '#E5622F', onBrand: '#1A0A04', wash: '#2B1D1A', highlight: '#FFD166', success: '#3CC4B4', alert: '#FF6B57', secondary: '#9BB8E8' },
  },
  graphite: {
    name: 'Graphite + Lime',
    label: 'soft graphite + electric lime',
    light: { paper: '#EFEFEA', card: '#FAFAF7', ink: '#111111', muted: '#6B6B65', brand: '#111111', brandDeep: '#000000', onBrand: '#FFFFFF', wash: '#E4E4DC', highlight: '#B7F34A', success: '#2BB673', alert: '#FF5A36' },
    dark: { paper: '#0C0C0C', card: '#161616', ink: '#F2F2EE', muted: '#9A9A92', brand: '#C6FF5C', brandDeep: '#AEE63F', onBrand: '#0C0C0C', wash: '#1F1F1F', highlight: '#C6FF5C', success: '#4ADE80', alert: '#FF6B4A' },
  },
  teal: {
    name: 'Teal + Tangerine',
    label: 'clear teal + citrus marker',
    light: { paper: '#F2F7F6', card: '#FFFFFF', ink: '#0B2A2E', muted: '#587073', brand: '#0E7C86', brandDeep: '#0A636B', onBrand: '#FFFFFF', wash: '#D6EEF0', highlight: '#FFE066', success: '#22B573', alert: '#E5484D', secondary: '#FF8A1F' },
    dark: { paper: '#071A1D', card: '#0E2A2F', ink: '#E6F6F7', muted: '#8AAFB3', brand: '#2FC7D3', brandDeep: '#1BAAB6', onBrand: '#03262A', wash: '#123B41', highlight: '#FFB347', success: '#34D399', alert: '#FF6B6B', secondary: '#FFB347' },
  },
  burgundy: {
    name: 'Burgundy + Sand',
    label: 'wine ink + warm sand',
    light: { paper: '#F4EFE6', card: '#FFFDF8', ink: '#1E1416', muted: '#76666A', brand: '#7A1F3D', brandDeep: '#5F1630', onBrand: '#FFFFFF', wash: '#F1DDE3', highlight: '#C9A227', success: '#3F8F6B', alert: '#D94F30' },
    dark: { paper: '#140C0E', card: '#201417', ink: '#F6ECEE', muted: '#B29BA1', brand: '#D6577E', brandDeep: '#BF3F68', onBrand: '#2B0612', wash: '#3A1A25', highlight: '#E0BC45', success: '#5BBF92', alert: '#FF7358' },
  },
} as const satisfies Record<string, { name: string; label: string; light: PaletteTokens; dark: PaletteTokens }>

export type PaletteId = keyof typeof palettes
export type ThemeMode = 'light' | 'dark' | 'system'
export const paletteIds = Object.keys(palettes) as PaletteId[]

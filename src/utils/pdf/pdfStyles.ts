import type { ZoneType } from '../../types';

export type PDFAppearance = 'dark' | 'light';

interface PDFColors {
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  brandPurple: string;
  brandPurpleLight: string;
  zone: Record<ZoneType, string>;
  zoneBg: Record<ZoneType, string>;
}

const LIGHT_COLORS: PDFColors = {
  background: '#ffffff',
  surface: '#f8f9fa',
  text: '#1f2937',
  textSecondary: '#6b7280',
  textMuted: '#9ca3af',
  border: '#e5e7eb',
  brandPurple: '#8b7cf7',
  brandPurpleLight: '#ede9fe',
  zone: {
    safe: '#059669',
    caution: '#d97706',
    stress: '#ea580c',
    critical: '#dc2626',
  },
  zoneBg: {
    safe: '#ecfdf5',
    caution: '#fffbeb',
    stress: '#fff7ed',
    critical: '#fef2f2',
  },
};

const DARK_COLORS: PDFColors = {
  background: '#0f0f14',
  surface: '#1c1c28',
  text: '#e8e6f2',
  textSecondary: '#b5b2c7',
  textMuted: '#8882a0',
  border: '#2a2a3a',
  brandPurple: '#8b7cf7',
  brandPurpleLight: '#2d2850',
  zone: {
    safe: '#6ee7b7',
    caution: '#fcd34d',
    stress: '#fdba74',
    critical: '#fca5a5',
  },
  zoneBg: {
    safe: '#0d2e22',
    caution: '#2e2a0f',
    stress: '#2e200f',
    critical: '#2e1414',
  },
};

export function getThemeColors(appearance: PDFAppearance): PDFColors {
  return appearance === 'dark' ? DARK_COLORS : LIGHT_COLORS;
}

export const PDF = {
  font: {
    regular: 'helvetica' as const,
    bold: 'helvetica' as const,
    size: {
      title: 20,
      subtitle: 11,
      heading: 13,
      body: 10,
      small: 9,
      tiny: 8,
    },
  },

  spacing: {
    margin: 20,
    sectionGap: 14,
    lineHeight: 1.5,
    paragraphGap: 4,
  },

  layout: {
    pageWidth: 210,
    pageHeight: 297,
    contentWidth: 170, // pageWidth - 2 * margin
  },
} as const;

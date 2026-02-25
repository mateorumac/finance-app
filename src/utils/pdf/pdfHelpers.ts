import type { jsPDF } from 'jspdf';
import type { ZoneType } from '../../types';
import { PDF, getThemeColors, type PDFAppearance } from './pdfStyles';
import { ZONE_LABEL } from '../healthCalculations';

/**
 * Load the logo image as a base64 data URL.
 * Uses dynamic import so the asset goes through Vite's pipeline.
 */
export async function loadLogoAsBase64(): Promise<string> {
  try {
    const logoModule = await import('../../assets/logo.png');
    const url: string = logoModule.default;

    // If it's already a data URL (inline by Vite), return directly
    if (url.startsWith('data:')) return url;

    // Otherwise fetch and convert
    const res = await fetch(url);
    const blob = await res.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return '';
  }
}

/**
 * Load the combined icon+text logo as a base64 data URL.
 * Used in PDF page headers so icon and brand name are pre-aligned.
 */
export async function loadLogoTextAsBase64(): Promise<string> {
  try {
    const logoModule = await import('../../assets/logo-icon-text-transparent.png');
    const url: string = logoModule.default;

    if (url.startsWith('data:')) return url;

    const res = await fetch(url);
    const blob = await res.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return '';
  }
}

/**
 * Loads logo-icon-text-transparent-dark.png as a base64 data URI.
 * Used for the light/print PDF export where the white logo is not visible.
 */
export async function loadLogoTextDarkAsBase64(): Promise<string> {
  try {
    const logoModule = await import('../../assets/logo-icon-text-transparent-dark.png');
    const url: string = logoModule.default;

    if (url.startsWith('data:')) return url;

    const res = await fetch(url);
    const blob = await res.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return '';
  }
}

/**
 * Wrap text to fit within a given width. Returns array of lines.
 */
export function wrapText(
  doc: jsPDF,
  text: string,
  maxWidth: number
): string[] {
  return doc.splitTextToSize(text, maxWidth) as string[];
}

/**
 * Check if we need a new page. If so, add one and return top margin Y.
 * Otherwise return the current Y unchanged.
 * When in dark mode, paints the new page background.
 */
export function checkPageBreak(
  doc: jsPDF,
  currentY: number,
  spaceNeeded: number,
  appearance: PDFAppearance = 'light'
): number {
  const maxY = PDF.layout.pageHeight - PDF.spacing.margin;
  if (currentY + spaceNeeded > maxY) {
    doc.addPage();
    if (appearance === 'dark') {
      paintPageBackground(doc, appearance);
    }
    return PDF.spacing.margin;
  }
  return currentY;
}

/**
 * Paint the full page background (used for dark mode).
 */
export function paintPageBackground(doc: jsPDF, appearance: PDFAppearance): void {
  const colors = getThemeColors(appearance);
  doc.setFillColor(colors.background);
  doc.rect(0, 0, PDF.layout.pageWidth, PDF.layout.pageHeight, 'F');
}

/**
 * Format today's date for the PDF header.
 */
export function formatPDFDate(): string {
  return new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Render a zone label with its color.
 */
export function renderZoneLabel(
  doc: jsPDF,
  x: number,
  y: number,
  zone: ZoneType,
  appearance: PDFAppearance = 'light'
): void {
  const colors = getThemeColors(appearance);
  const label = ZONE_LABEL[zone];
  const color = colors.zone[zone];

  doc.setFont(PDF.font.bold, 'bold');
  doc.setFontSize(PDF.font.size.small);
  doc.setTextColor(color);
  doc.text(label, x, y);

  // Reset
  doc.setTextColor(colors.text);
  doc.setFont(PDF.font.regular, 'normal');
}

/**
 * Draw a thin horizontal separator line.
 */
export function drawSeparator(
  doc: jsPDF,
  y: number,
  appearance: PDFAppearance = 'light'
): number {
  const colors = getThemeColors(appearance);
  doc.setDrawColor(colors.border);
  doc.setLineWidth(0.3);
  doc.line(PDF.spacing.margin, y, PDF.spacing.margin + PDF.layout.contentWidth, y);
  return y + 6;
}

/**
 * Render a section heading.
 */
export function renderSectionHeading(
  doc: jsPDF,
  title: string,
  y: number,
  appearance: PDFAppearance = 'light'
): number {
  const colors = getThemeColors(appearance);
  doc.setFont(PDF.font.bold, 'bold');
  doc.setFontSize(PDF.font.size.heading);
  doc.setTextColor(colors.brandPurple);
  doc.text(title, PDF.spacing.margin, y);

  doc.setTextColor(colors.text);
  doc.setFont(PDF.font.regular, 'normal');
  doc.setFontSize(PDF.font.size.body);

  return y + 7;
}

import type { Locale } from '@kalku/exercises';
import { receiptLines, type DeletionReceipt } from '../schoolData';

/** Piezas del fin de curso (#156): descargar un fichero, el campo de confirmar y el justificante. */

export function downloadFile(name: string, content: string, type: string): void {
  // El BOM hace que Excel abra bien las tildes del CSV.
  const body = type.startsWith('text/csv') ? `﻿${content}` : content;
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function confirmField(label: string): HTMLInputElement {
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'nickname-input';
  input.autocomplete = 'off';
  input.setAttribute('aria-label', label);
  input.placeholder = label;
  return input;
}

/** Imprime el justificante de borrado en una hoja (lo demás de la página se oculta al imprimir). */
export function printReceipt(receipt: DeletionReceipt, what: { kind: 'class' | 'school'; name: string }, locale: Locale): void {
  printLines(receiptLines(receipt, what, locale));
}

/** Imprime una hoja con un título y párrafos (justificante, presupuesto). */
export function printLines(lines: readonly string[]): void {
  const sheet = document.createElement('section');
  sheet.className = 'print-receipt';
  const [title = '', ...rest] = lines;
  const h = document.createElement('h1');
  h.textContent = title;
  sheet.append(h);
  for (const line of rest) {
    const p = document.createElement('p');
    p.textContent = line;
    sheet.append(p);
  }
  document.body.append(sheet);
  document.body.classList.add('printing-receipt');
  const cleanup = (): void => {
    sheet.remove();
    document.body.classList.remove('printing-receipt');
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
}

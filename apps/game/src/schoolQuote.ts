import { CONTRACT_VERSION, euros, SCHOOL_PRICE, schoolYearLabel, SUPPLIER, supplierReady, type Quote, type Supplier } from '@kalku/content';
import type { Locale } from '@kalku/exercises';
import { tr, trf } from './i18n';

/** Presupuesto para centros (#158): el texto del presupuesto, listo para imprimir. No se guarda nada. */

export interface QuoteClient {
  school: string;
  nif: string;
  email: string;
}

function day(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === 'ca' ? 'ca-ES' : 'es-ES', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));
}

/** El presupuesto se ofrece cuando hay titular, o en la vista previa con `?presupuesto` para revisarlo. */
export function quoteOffered(search: string, supplier: Supplier = SUPPLIER): boolean {
  return supplierReady(supplier) || new URLSearchParams(search).has('presupuesto');
}

export function quoteLines(q: Quote, client: QuoteClient, locale: Locale, supplier: Supplier = SUPPLIER): string[] {
  const pending = tr('quotePending', locale);
  const v = (s: string | null): string => (s && s.trim() ? s.trim() : pending);
  const clientParts = [trf('quoteDocClient', locale, { school: client.school.trim() })];
  if (client.nif.trim()) clientParts.push(trf('quoteDocClientNif', locale, { nif: client.nif.trim().toUpperCase() }));
  if (client.email.trim()) clientParts.push(client.email.trim());
  const lines = [
    trf('quoteDocTitle', locale, { n: q.number }),
    trf('quoteDocDates', locale, { date: day(q.issuedAt, locale), until: day(q.validUntil, locale) }),
    trf('quoteDocSupplier', locale, { name: v(supplier.name), nif: v(supplier.nif), address: v(supplier.address), email: v(supplier.email) }),
    clientParts.join(' · '),
    trf('quoteDocConcept', locale, {
      year: schoolYearLabel(q.year),
      from: q.year.startYear,
      to: q.year.startYear + 1,
      n: q.students,
      price: euros(SCHOOL_PRICE.perStudentCents),
    }),
  ];
  if (q.minimumApplied) lines.push(trf('quoteDocMinimum', locale, { min: euros(SCHOOL_PRICE.minimumCents) }));
  lines.push(
    tr('quoteDocIncludes', locale),
    trf('quoteDocAmounts', locale, { base: euros(q.base), vat: SCHOOL_PRICE.vatPercent, tax: euros(q.vat), total: euros(q.total) }),
    tr('quoteDocTerms', locale),
    trf('quoteDocData', locale, { v: CONTRACT_VERSION }),
  );
  if (!supplierReady(supplier)) lines.push(tr('quoteDraft', locale));
  lines.push(tr('quoteDocSign', locale));
  return lines;
}

/** Enlace `mailto:` para mandar el presupuesto a Kalku, o `null` si aún no hay correo. */
export function quoteMailto(q: Quote, client: QuoteClient, locale: Locale, supplier: Supplier = SUPPLIER): string | null {
  if (!supplier.email) return null;
  const subject = trf('quoteMailSubject', locale, { n: q.number, school: client.school.trim() });
  const body = quoteLines(q, client, locale, supplier).join('\n\n');
  return `mailto:${supplier.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

import type { EnrichedAktivaErfassung, EnrichedAnalysekennzahlen, EnrichedGuvErfassung, EnrichedPassivaErfassung, EnrichedStrukturbilanz } from '@/types/enriched';
import type { AktivaErfassung, Analysekennzahlen, Bilanzperiode, GuvErfassung, PassivaErfassung, Strukturbilanz } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface AktivaErfassungMaps {
  bilanzperiodeMap: Map<string, Bilanzperiode>;
}

export function enrichAktivaErfassung(
  aktivaErfassung: AktivaErfassung[],
  maps: AktivaErfassungMaps
): EnrichedAktivaErfassung[] {
  return aktivaErfassung.map(r => ({
    ...r,
    periode_aktivaName: resolveDisplay(r.fields.periode_aktiva, maps.bilanzperiodeMap, 'unternehmen'),
  }));
}

interface PassivaErfassungMaps {
  bilanzperiodeMap: Map<string, Bilanzperiode>;
}

export function enrichPassivaErfassung(
  passivaErfassung: PassivaErfassung[],
  maps: PassivaErfassungMaps
): EnrichedPassivaErfassung[] {
  return passivaErfassung.map(r => ({
    ...r,
    periode_passivaName: resolveDisplay(r.fields.periode_passiva, maps.bilanzperiodeMap, 'unternehmen'),
  }));
}

interface GuvErfassungMaps {
  bilanzperiodeMap: Map<string, Bilanzperiode>;
}

export function enrichGuvErfassung(
  guvErfassung: GuvErfassung[],
  maps: GuvErfassungMaps
): EnrichedGuvErfassung[] {
  return guvErfassung.map(r => ({
    ...r,
    periode_guvName: resolveDisplay(r.fields.periode_guv, maps.bilanzperiodeMap, 'unternehmen'),
  }));
}

interface StrukturbilanzMaps {
  bilanzperiodeMap: Map<string, Bilanzperiode>;
}

export function enrichStrukturbilanz(
  strukturbilanz: Strukturbilanz[],
  maps: StrukturbilanzMaps
): EnrichedStrukturbilanz[] {
  return strukturbilanz.map(r => ({
    ...r,
    periode_strukturName: resolveDisplay(r.fields.periode_struktur, maps.bilanzperiodeMap, 'unternehmen'),
  }));
}

interface AnalysekennzahlenMaps {
  bilanzperiodeMap: Map<string, Bilanzperiode>;
}

export function enrichAnalysekennzahlen(
  analysekennzahlen: Analysekennzahlen[],
  maps: AnalysekennzahlenMaps
): EnrichedAnalysekennzahlen[] {
  return analysekennzahlen.map(r => ({
    ...r,
    periode_kennzahlenName: resolveDisplay(r.fields.periode_kennzahlen, maps.bilanzperiodeMap, 'unternehmen'),
  }));
}

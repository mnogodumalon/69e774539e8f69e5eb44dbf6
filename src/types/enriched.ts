import type { AktivaErfassung, Analysekennzahlen, GuvErfassung, PassivaErfassung, Strukturbilanz } from './app';

export type EnrichedAktivaErfassung = AktivaErfassung & {
  periode_aktivaName: string;
};

export type EnrichedPassivaErfassung = PassivaErfassung & {
  periode_passivaName: string;
};

export type EnrichedGuvErfassung = GuvErfassung & {
  periode_guvName: string;
};

export type EnrichedStrukturbilanz = Strukturbilanz & {
  periode_strukturName: string;
};

export type EnrichedAnalysekennzahlen = Analysekennzahlen & {
  periode_kennzahlenName: string;
};

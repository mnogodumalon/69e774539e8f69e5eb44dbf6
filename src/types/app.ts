// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Bilanzperiode {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    unternehmen?: string;
    geschaeftsjahr?: number;
    waehrung?: LookupValue;
    bemerkung?: string;
  };
}

export interface AktivaErfassung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    periode_aktiva?: string; // applookup -> URL zu 'Bilanzperiode' Record
    ausstehende_einlagen?: number;
    ingangsetzungsaufwand?: number;
    konzessionen_schutzrechte?: number;
    geschaefts_firmenwert?: number;
    aktivierte_entwicklungskosten?: number;
    summe_immat_av?: number;
    grundstuecke_bauten?: number;
    technische_anlagen?: number;
    betriebs_geschaeftsausstattung?: number;
    geleistete_anzahlungen_av?: number;
    summe_sachanlagen?: number;
    anteile_verbundene_unternehmen_av?: number;
    ausleihungen_verbundene_av?: number;
    beteiligungen?: number;
    ausleihungen_beteiligungsverh?: number;
    wertpapiere_av?: number;
    sonstige_ausleihungen?: number;
    summe_finanzanlagen?: number;
    summe_anlagevermoegen?: number;
    roh_hilfs_betriebsstoffe?: number;
    unfertige_erzeugnisse?: number;
    fertige_erzeugnisse?: number;
    geleistete_anzahlungen_uv?: number;
    summe_vorraete?: number;
    forderungen_ll?: number;
    forderungen_verbundene?: number;
    forderungen_beteiligungsverh?: number;
    eingeforderte_einlagen?: number;
    sonstige_vermoegensgegenstaende?: number;
    summe_forderungen?: number;
    anteile_verbundene_uv?: number;
    eigene_anteile?: number;
    sonstige_wertpapiere_uv?: number;
    summe_wertpapiere_uv?: number;
    kassenbestand?: number;
    bundesbankguthaben?: number;
    guthaben_kreditinstitute?: number;
    schecks?: number;
    summe_liquide_mittel?: number;
    aktive_latente_steuern?: number;
    summe_umlaufvermoegen?: number;
    disagio?: number;
    andere_rap_aktiva?: number;
    nicht_gedeckter_fehlbetrag?: number;
    summe_aktiva?: number;
  };
}

export interface PassivaErfassung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    periode_passiva?: string; // applookup -> URL zu 'Bilanzperiode' Record
    gezeichnetes_kapital?: number;
    kapitalruecklage?: number;
    gesetzliche_ruecklage?: number;
    ruecklage_eigene_anteile?: number;
    satzungsmaessige_ruecklagen?: number;
    andere_gewinnruecklagen?: number;
    summe_gewinnruecklagen?: number;
    ausgleichsposten_waehrung?: number;
    anteile_anderer_gesellschafter?: number;
    bilanzgewinn_verlust?: number;
    summe_eigenkapital?: number;
    sonderposten_ruecklageanteil?: number;
    rueckst_pensionen?: number;
    steuerrueckstellungen?: number;
    rueckst_latente_steuern?: number;
    sonstige_rueckstellungen?: number;
    summe_rueckstellungen?: number;
    anleihen?: number;
    verbindl_kreditinstitute?: number;
    erhaltene_anzahlungen?: number;
    verbindl_ll?: number;
    verbindl_wechsel?: number;
    verbindl_verbundene?: number;
    verbindl_beteiligungsverh?: number;
    sonstige_verbindlichkeiten?: number;
    verbindl_steuern?: number;
    verbindl_soziale_sicherheit?: number;
    summe_verbindlichkeiten?: number;
    rap_passiva?: number;
    summe_passiva?: number;
  };
}

export interface GuvErfassung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    periode_guv?: string; // applookup -> URL zu 'Bilanzperiode' Record
    umsatzerloese?: number;
    bestandsveraenderung?: number;
    aktivierte_eigenleistung?: number;
    sonstige_betriebl_ertraege?: number;
    gesamtleistung?: number;
    materialaufwand_gesamt?: number;
    materialaufwand_roh?: number;
    materialaufwand_leistungen?: number;
    rohertrag?: number;
    personalaufwand_gesamt?: number;
    loehne_gehaelter?: number;
    soziale_abgaben?: number;
    abschreibungen_gesamt?: number;
    abschreibungen_av?: number;
    abschreibungen_uv?: number;
    sonstige_betriebl_aufwendungen?: number;
    bereinigtes_betriebsergebnis?: number;
    ertraege_beteiligungen?: number;
    ertraege_wertpapiere_av?: number;
    sonstige_zinsen_ertraege?: number;
    zinsen_aufwendungen?: number;
    abschreibungen_finanzanlagen?: number;
    ergebnis_gewoehnl_geschaeft?: number;
    ausserordentl_ertraege?: number;
    ausserordentl_aufwendungen?: number;
    ausserordentl_ergebnis?: number;
    steuern_einkommen_ertrag?: number;
    sonstige_steuern?: number;
    jahresueberschuss?: number;
  };
}

export interface Strukturbilanz {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    sachanlagen_struktur?: number;
    finanzanlagevermoegen?: number;
    forderungen_langfristig?: number;
    stille_reserven_av?: number;
    vorraete_struktur?: number;
    forderungen_kurzfristig?: number;
    wertpapiere_uv_struktur?: number;
    liquide_mittel_struktur?: number;
    aktive_rap_struktur?: number;
    stille_reserven_uv?: number;
    summe_aktiva_struktur?: number;
    bilanziertes_ek?: number;
    kuerzung_ausstehende_einlagen?: number;
    kuerzung_ueberbewertung?: number;
    kuerzung_ingangsetzung?: number;
    kuerzung_firmenwert?: number;
    kuerzung_latente_steuern?: number;
    kuerzung_disagio?: number;
    kuerzung_pensionsrueckst?: number;
    kuerzung_ausschuettung?: number;
    kuerzung_eigene_anteile?: number;
    erhoehung_stille_reserven_av?: number;
    erhoehung_stille_reserven_uv?: number;
    erhoehung_sonderposten_50?: number;
    bereinigtes_ek?: number;
    pensionsrueckstellungen_lfk?: number;
    verbindl_ueber_5_jahre?: number;
    unterlassene_pensionsrueckst?: number;
    summe_lfk?: number;
    sonderposten_50_mfk?: number;
    verbindl_1_5_jahre?: number;
    summe_mfk?: number;
    steuern_sonstige_rueckst_kfk?: number;
    verbindl_unter_1_jahr?: number;
    ausschuettung_jahresueberschuss?: number;
    passive_rap_struktur?: number;
    summe_kfk?: number;
    summe_passiva_struktur?: number;
    periode_struktur?: string; // applookup -> URL zu 'Bilanzperiode' Record
    immat_anlagevermoegen?: number;
  };
}

export interface Analysekennzahlen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    periode_kennzahlen?: string; // applookup -> URL zu 'Bilanzperiode' Record
    anlagevermoegensintensitaet?: number;
    umlaufvermoegensintensitaet?: number;
    vermoegensstruktur?: number;
    intensitaet_av_vorraete?: number;
    vorratsquote_rhb?: number;
    vorratsquote_erzeugnisse?: number;
    umschlaghaeufigkeit_gesamtkapital?: number;
    bindungsdauer_gesamtkapital?: number;
    reichweite_erzeugnisse?: number;
    umschlagshaeufigkeit_rhb?: number;
    lagerdauer_rhb?: number;
    umschlagshaeufigkeit_erzeugnisse?: number;
    debitorenumschlag?: number;
    kundenziel?: number;
    eigenkapitalquote?: number;
    fremdkapitalquote?: number;
    verschuldungsgrad?: number;
    kreditorenumschlag?: number;
    lieferantenziel?: number;
    goldene_bilanzregel_ies?: number;
    goldene_bilanzregel_iws?: number;
    anlagedeckungsgrad_3?: number;
    deckungsgrad_geb_vermoegen?: number;
    liquiditaet_1_grad?: number;
    liquiditaet_2_grad?: number;
    liquiditaet_3_grad?: number;
    working_capital?: number;
    jahresueberschuss_cf?: number;
    abschreibungen_cf?: number;
    zuschreibungen_cf?: number;
    veraenderung_pensionsrueckst?: number;
    veraenderung_langfr_rueckst?: number;
    veraenderung_sonderposten?: number;
    nicht_zahlungswirksame_ertraege?: number;
    nicht_zahlungswirksame_aufwend?: number;
    cashflow?: number;
    cashflow_umsatzrate?: number;
    dynamischer_verschuldungsgrad?: number;
    eigenkapitalrentabilitaet?: number;
    gesamtkapitalrentabilitaet?: number;
    umsatzrentabilitaet?: number;
    cashflow_ek_rentabilitaet?: number;
    cashflow_umsatzrentabilitaet?: number;
    personalintensitaet?: number;
    materialintensitaet?: number;
  };
}

export const APP_IDS = {
  BILANZPERIODE: '69e7741abc6634530ab40884',
  AKTIVA_ERFASSUNG: '69e7742195fa2bf906cd98ff',
  PASSIVA_ERFASSUNG: '69e77423c06e73b413bcceac',
  GUV_ERFASSUNG: '69e77424b57c66901cc34883',
  STRUKTURBILANZ: '69e7742503fdf6b370f134b6',
  ANALYSEKENNZAHLEN: '69e7742781081252bbac205e',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'bilanzperiode': {
    waehrung: [{ key: "eur", label: "Euro (€)" }, { key: "dm", label: "Deutsche Mark (DM)" }, { key: "usd", label: "US-Dollar ($)" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'bilanzperiode': {
    'unternehmen': 'string/text',
    'geschaeftsjahr': 'number',
    'waehrung': 'lookup/select',
    'bemerkung': 'string/textarea',
  },
  'aktiva_erfassung': {
    'periode_aktiva': 'applookup/select',
    'ausstehende_einlagen': 'number',
    'ingangsetzungsaufwand': 'number',
    'konzessionen_schutzrechte': 'number',
    'geschaefts_firmenwert': 'number',
    'aktivierte_entwicklungskosten': 'number',
    'summe_immat_av': 'number',
    'grundstuecke_bauten': 'number',
    'technische_anlagen': 'number',
    'betriebs_geschaeftsausstattung': 'number',
    'geleistete_anzahlungen_av': 'number',
    'summe_sachanlagen': 'number',
    'anteile_verbundene_unternehmen_av': 'number',
    'ausleihungen_verbundene_av': 'number',
    'beteiligungen': 'number',
    'ausleihungen_beteiligungsverh': 'number',
    'wertpapiere_av': 'number',
    'sonstige_ausleihungen': 'number',
    'summe_finanzanlagen': 'number',
    'summe_anlagevermoegen': 'number',
    'roh_hilfs_betriebsstoffe': 'number',
    'unfertige_erzeugnisse': 'number',
    'fertige_erzeugnisse': 'number',
    'geleistete_anzahlungen_uv': 'number',
    'summe_vorraete': 'number',
    'forderungen_ll': 'number',
    'forderungen_verbundene': 'number',
    'forderungen_beteiligungsverh': 'number',
    'eingeforderte_einlagen': 'number',
    'sonstige_vermoegensgegenstaende': 'number',
    'summe_forderungen': 'number',
    'anteile_verbundene_uv': 'number',
    'eigene_anteile': 'number',
    'sonstige_wertpapiere_uv': 'number',
    'summe_wertpapiere_uv': 'number',
    'kassenbestand': 'number',
    'bundesbankguthaben': 'number',
    'guthaben_kreditinstitute': 'number',
    'schecks': 'number',
    'summe_liquide_mittel': 'number',
    'aktive_latente_steuern': 'number',
    'summe_umlaufvermoegen': 'number',
    'disagio': 'number',
    'andere_rap_aktiva': 'number',
    'nicht_gedeckter_fehlbetrag': 'number',
    'summe_aktiva': 'number',
  },
  'passiva_erfassung': {
    'periode_passiva': 'applookup/select',
    'gezeichnetes_kapital': 'number',
    'kapitalruecklage': 'number',
    'gesetzliche_ruecklage': 'number',
    'ruecklage_eigene_anteile': 'number',
    'satzungsmaessige_ruecklagen': 'number',
    'andere_gewinnruecklagen': 'number',
    'summe_gewinnruecklagen': 'number',
    'ausgleichsposten_waehrung': 'number',
    'anteile_anderer_gesellschafter': 'number',
    'bilanzgewinn_verlust': 'number',
    'summe_eigenkapital': 'number',
    'sonderposten_ruecklageanteil': 'number',
    'rueckst_pensionen': 'number',
    'steuerrueckstellungen': 'number',
    'rueckst_latente_steuern': 'number',
    'sonstige_rueckstellungen': 'number',
    'summe_rueckstellungen': 'number',
    'anleihen': 'number',
    'verbindl_kreditinstitute': 'number',
    'erhaltene_anzahlungen': 'number',
    'verbindl_ll': 'number',
    'verbindl_wechsel': 'number',
    'verbindl_verbundene': 'number',
    'verbindl_beteiligungsverh': 'number',
    'sonstige_verbindlichkeiten': 'number',
    'verbindl_steuern': 'number',
    'verbindl_soziale_sicherheit': 'number',
    'summe_verbindlichkeiten': 'number',
    'rap_passiva': 'number',
    'summe_passiva': 'number',
  },
  'guv_erfassung': {
    'periode_guv': 'applookup/select',
    'umsatzerloese': 'number',
    'bestandsveraenderung': 'number',
    'aktivierte_eigenleistung': 'number',
    'sonstige_betriebl_ertraege': 'number',
    'gesamtleistung': 'number',
    'materialaufwand_gesamt': 'number',
    'materialaufwand_roh': 'number',
    'materialaufwand_leistungen': 'number',
    'rohertrag': 'number',
    'personalaufwand_gesamt': 'number',
    'loehne_gehaelter': 'number',
    'soziale_abgaben': 'number',
    'abschreibungen_gesamt': 'number',
    'abschreibungen_av': 'number',
    'abschreibungen_uv': 'number',
    'sonstige_betriebl_aufwendungen': 'number',
    'bereinigtes_betriebsergebnis': 'number',
    'ertraege_beteiligungen': 'number',
    'ertraege_wertpapiere_av': 'number',
    'sonstige_zinsen_ertraege': 'number',
    'zinsen_aufwendungen': 'number',
    'abschreibungen_finanzanlagen': 'number',
    'ergebnis_gewoehnl_geschaeft': 'number',
    'ausserordentl_ertraege': 'number',
    'ausserordentl_aufwendungen': 'number',
    'ausserordentl_ergebnis': 'number',
    'steuern_einkommen_ertrag': 'number',
    'sonstige_steuern': 'number',
    'jahresueberschuss': 'number',
  },
  'strukturbilanz': {
    'sachanlagen_struktur': 'number',
    'finanzanlagevermoegen': 'number',
    'forderungen_langfristig': 'number',
    'stille_reserven_av': 'number',
    'vorraete_struktur': 'number',
    'forderungen_kurzfristig': 'number',
    'wertpapiere_uv_struktur': 'number',
    'liquide_mittel_struktur': 'number',
    'aktive_rap_struktur': 'number',
    'stille_reserven_uv': 'number',
    'summe_aktiva_struktur': 'number',
    'bilanziertes_ek': 'number',
    'kuerzung_ausstehende_einlagen': 'number',
    'kuerzung_ueberbewertung': 'number',
    'kuerzung_ingangsetzung': 'number',
    'kuerzung_firmenwert': 'number',
    'kuerzung_latente_steuern': 'number',
    'kuerzung_disagio': 'number',
    'kuerzung_pensionsrueckst': 'number',
    'kuerzung_ausschuettung': 'number',
    'kuerzung_eigene_anteile': 'number',
    'erhoehung_stille_reserven_av': 'number',
    'erhoehung_stille_reserven_uv': 'number',
    'erhoehung_sonderposten_50': 'number',
    'bereinigtes_ek': 'number',
    'pensionsrueckstellungen_lfk': 'number',
    'verbindl_ueber_5_jahre': 'number',
    'unterlassene_pensionsrueckst': 'number',
    'summe_lfk': 'number',
    'sonderposten_50_mfk': 'number',
    'verbindl_1_5_jahre': 'number',
    'summe_mfk': 'number',
    'steuern_sonstige_rueckst_kfk': 'number',
    'verbindl_unter_1_jahr': 'number',
    'ausschuettung_jahresueberschuss': 'number',
    'passive_rap_struktur': 'number',
    'summe_kfk': 'number',
    'summe_passiva_struktur': 'number',
    'periode_struktur': 'applookup/select',
    'immat_anlagevermoegen': 'number',
  },
  'analysekennzahlen': {
    'periode_kennzahlen': 'applookup/select',
    'anlagevermoegensintensitaet': 'number',
    'umlaufvermoegensintensitaet': 'number',
    'vermoegensstruktur': 'number',
    'intensitaet_av_vorraete': 'number',
    'vorratsquote_rhb': 'number',
    'vorratsquote_erzeugnisse': 'number',
    'umschlaghaeufigkeit_gesamtkapital': 'number',
    'bindungsdauer_gesamtkapital': 'number',
    'reichweite_erzeugnisse': 'number',
    'umschlagshaeufigkeit_rhb': 'number',
    'lagerdauer_rhb': 'number',
    'umschlagshaeufigkeit_erzeugnisse': 'number',
    'debitorenumschlag': 'number',
    'kundenziel': 'number',
    'eigenkapitalquote': 'number',
    'fremdkapitalquote': 'number',
    'verschuldungsgrad': 'number',
    'kreditorenumschlag': 'number',
    'lieferantenziel': 'number',
    'goldene_bilanzregel_ies': 'number',
    'goldene_bilanzregel_iws': 'number',
    'anlagedeckungsgrad_3': 'number',
    'deckungsgrad_geb_vermoegen': 'number',
    'liquiditaet_1_grad': 'number',
    'liquiditaet_2_grad': 'number',
    'liquiditaet_3_grad': 'number',
    'working_capital': 'number',
    'jahresueberschuss_cf': 'number',
    'abschreibungen_cf': 'number',
    'zuschreibungen_cf': 'number',
    'veraenderung_pensionsrueckst': 'number',
    'veraenderung_langfr_rueckst': 'number',
    'veraenderung_sonderposten': 'number',
    'nicht_zahlungswirksame_ertraege': 'number',
    'nicht_zahlungswirksame_aufwend': 'number',
    'cashflow': 'number',
    'cashflow_umsatzrate': 'number',
    'dynamischer_verschuldungsgrad': 'number',
    'eigenkapitalrentabilitaet': 'number',
    'gesamtkapitalrentabilitaet': 'number',
    'umsatzrentabilitaet': 'number',
    'cashflow_ek_rentabilitaet': 'number',
    'cashflow_umsatzrentabilitaet': 'number',
    'personalintensitaet': 'number',
    'materialintensitaet': 'number',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateBilanzperiode = StripLookup<Bilanzperiode['fields']>;
export type CreateAktivaErfassung = StripLookup<AktivaErfassung['fields']>;
export type CreatePassivaErfassung = StripLookup<PassivaErfassung['fields']>;
export type CreateGuvErfassung = StripLookup<GuvErfassung['fields']>;
export type CreateStrukturbilanz = StripLookup<Strukturbilanz['fields']>;
export type CreateAnalysekennzahlen = StripLookup<Analysekennzahlen['fields']>;
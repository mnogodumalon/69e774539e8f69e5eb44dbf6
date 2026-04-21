import { useState, useMemo, useCallback } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { Bilanzperiode, AktivaErfassung, PassivaErfassung, GuvErfassung, Strukturbilanz, Analysekennzahlen } from '@/types/app';
import { LivingAppsService, extractRecordId, cleanFieldsForApi } from '@/services/livingAppsService';
import { BilanzperiodeDialog } from '@/components/dialogs/BilanzperiodeDialog';
import { BilanzperiodeViewDialog } from '@/components/dialogs/BilanzperiodeViewDialog';
import { AktivaErfassungDialog } from '@/components/dialogs/AktivaErfassungDialog';
import { AktivaErfassungViewDialog } from '@/components/dialogs/AktivaErfassungViewDialog';
import { PassivaErfassungDialog } from '@/components/dialogs/PassivaErfassungDialog';
import { PassivaErfassungViewDialog } from '@/components/dialogs/PassivaErfassungViewDialog';
import { GuvErfassungDialog } from '@/components/dialogs/GuvErfassungDialog';
import { GuvErfassungViewDialog } from '@/components/dialogs/GuvErfassungViewDialog';
import { StrukturbilanzDialog } from '@/components/dialogs/StrukturbilanzDialog';
import { StrukturbilanzViewDialog } from '@/components/dialogs/StrukturbilanzViewDialog';
import { AnalysekennzahlenDialog } from '@/components/dialogs/AnalysekennzahlenDialog';
import { AnalysekennzahlenViewDialog } from '@/components/dialogs/AnalysekennzahlenViewDialog';
import { BulkEditDialog } from '@/components/dialogs/BulkEditDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { PageShell } from '@/components/PageShell';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { IconPencil, IconTrash, IconPlus, IconFilter, IconX, IconArrowsUpDown, IconArrowUp, IconArrowDown, IconSearch, IconCopy } from '@tabler/icons-react';

// Field metadata per entity for bulk edit and column filters
const BILANZPERIODE_FIELDS = [
  { key: 'unternehmen', label: 'Unternehmensname', type: 'string/text' },
  { key: 'geschaeftsjahr', label: 'Geschäftsjahr', type: 'number' },
  { key: 'waehrung', label: 'Währung', type: 'lookup/select', options: [{ key: 'eur', label: 'Euro (€)' }, { key: 'dm', label: 'Deutsche Mark (DM)' }, { key: 'usd', label: 'US-Dollar ($)' }] },
  { key: 'bemerkung', label: 'Bemerkung', type: 'string/textarea' },
];
const AKTIVAERFASSUNG_FIELDS = [
  { key: 'periode_aktiva', label: 'Bilanzperiode', type: 'applookup/select', targetEntity: 'bilanzperiode', targetAppId: 'BILANZPERIODE', displayField: 'unternehmen' },
  { key: 'ausstehende_einlagen', label: 'Ausstehende Einlagen auf das gezeichnete Kapital', type: 'number' },
  { key: 'ingangsetzungsaufwand', label: 'Aufwendungen für die Ingangsetzung und Erweiterung des Geschäftsbetriebs', type: 'number' },
  { key: 'konzessionen_schutzrechte', label: 'Konzessionen, gewerbliche Schutzrechte und ähnliche Rechte sowie Lizenzen', type: 'number' },
  { key: 'geschaefts_firmenwert', label: 'Geschäfts- oder Firmenwert', type: 'number' },
  { key: 'aktivierte_entwicklungskosten', label: 'Aktivierte Entwicklungskosten', type: 'number' },
  { key: 'summe_immat_av', label: 'Summe Immaterielle Vermögensgegenstände', type: 'number' },
  { key: 'grundstuecke_bauten', label: 'Grundstücke, grundstücksgleiche Rechte und Bauten', type: 'number' },
  { key: 'technische_anlagen', label: 'Technische Anlagen und Maschinen', type: 'number' },
  { key: 'betriebs_geschaeftsausstattung', label: 'Andere Anlagen, Betriebs- und Geschäftsausstattung', type: 'number' },
  { key: 'geleistete_anzahlungen_av', label: 'Geleistete Anzahlungen und Anlagen im Bau', type: 'number' },
  { key: 'summe_sachanlagen', label: 'Summe Sachanlagen', type: 'number' },
  { key: 'anteile_verbundene_unternehmen_av', label: 'Anteile an verbundenen Unternehmen', type: 'number' },
  { key: 'ausleihungen_verbundene_av', label: 'Ausleihungen an verbundene Unternehmen', type: 'number' },
  { key: 'beteiligungen', label: 'Beteiligungen', type: 'number' },
  { key: 'ausleihungen_beteiligungsverh', label: 'Ausleihungen an Unternehmen mit Beteiligungsverhältnis', type: 'number' },
  { key: 'wertpapiere_av', label: 'Wertpapiere des Anlagevermögens', type: 'number' },
  { key: 'sonstige_ausleihungen', label: 'Sonstige Ausleihungen', type: 'number' },
  { key: 'summe_finanzanlagen', label: 'Summe Finanzanlagen', type: 'number' },
  { key: 'summe_anlagevermoegen', label: 'Summe Anlagevermögen', type: 'number' },
  { key: 'roh_hilfs_betriebsstoffe', label: 'Roh-, Hilfs- und Betriebsstoffe', type: 'number' },
  { key: 'unfertige_erzeugnisse', label: 'Unfertige Erzeugnisse, unfertige Leistungen', type: 'number' },
  { key: 'fertige_erzeugnisse', label: 'Fertige Erzeugnisse und Waren', type: 'number' },
  { key: 'geleistete_anzahlungen_uv', label: 'Geleistete Anzahlungen (Vorräte)', type: 'number' },
  { key: 'summe_vorraete', label: 'Summe Vorräte', type: 'number' },
  { key: 'forderungen_ll', label: 'Forderungen aus Lieferungen und Leistungen', type: 'number' },
  { key: 'forderungen_verbundene', label: 'Forderungen gegen verbundene Unternehmen', type: 'number' },
  { key: 'forderungen_beteiligungsverh', label: 'Forderungen gegen Unternehmen mit Beteiligungsverhältnis', type: 'number' },
  { key: 'eingeforderte_einlagen', label: 'Eingeforderte Einlagen auf das gezeichnete Kapital', type: 'number' },
  { key: 'sonstige_vermoegensgegenstaende', label: 'Sonstige Vermögensgegenstände', type: 'number' },
  { key: 'summe_forderungen', label: 'Summe Forderungen und sonstige Vermögensgegenstände', type: 'number' },
  { key: 'anteile_verbundene_uv', label: 'Anteile an verbundenen Unternehmen (UV)', type: 'number' },
  { key: 'eigene_anteile', label: 'Eigene Anteile', type: 'number' },
  { key: 'sonstige_wertpapiere_uv', label: 'Sonstige Wertpapiere', type: 'number' },
  { key: 'summe_wertpapiere_uv', label: 'Summe Wertpapiere (UV)', type: 'number' },
  { key: 'kassenbestand', label: 'Kassenbestand', type: 'number' },
  { key: 'bundesbankguthaben', label: 'Bundesbankguthaben', type: 'number' },
  { key: 'guthaben_kreditinstitute', label: 'Guthaben bei Kreditinstituten', type: 'number' },
  { key: 'schecks', label: 'Schecks', type: 'number' },
  { key: 'summe_liquide_mittel', label: 'Summe Liquide Mittel', type: 'number' },
  { key: 'aktive_latente_steuern', label: 'Aktive latente Steuern', type: 'number' },
  { key: 'summe_umlaufvermoegen', label: 'Summe Umlaufvermögen', type: 'number' },
  { key: 'disagio', label: 'Disagio', type: 'number' },
  { key: 'andere_rap_aktiva', label: 'Andere Rechnungsabgrenzungsposten (Aktiva)', type: 'number' },
  { key: 'nicht_gedeckter_fehlbetrag', label: 'Nicht durch Eigenkapital gedeckter Fehlbetrag', type: 'number' },
  { key: 'summe_aktiva', label: 'Summe Aktiva', type: 'number' },
];
const PASSIVAERFASSUNG_FIELDS = [
  { key: 'periode_passiva', label: 'Bilanzperiode', type: 'applookup/select', targetEntity: 'bilanzperiode', targetAppId: 'BILANZPERIODE', displayField: 'unternehmen' },
  { key: 'gezeichnetes_kapital', label: 'Gezeichnetes Kapital', type: 'number' },
  { key: 'kapitalruecklage', label: 'Kapitalrücklage', type: 'number' },
  { key: 'gesetzliche_ruecklage', label: 'Gesetzliche Rücklage', type: 'number' },
  { key: 'ruecklage_eigene_anteile', label: 'Rücklage für eigene Anteile', type: 'number' },
  { key: 'satzungsmaessige_ruecklagen', label: 'Satzungsmäßige Rücklagen', type: 'number' },
  { key: 'andere_gewinnruecklagen', label: 'Andere Gewinnrücklagen', type: 'number' },
  { key: 'summe_gewinnruecklagen', label: 'Summe Gewinnrücklagen', type: 'number' },
  { key: 'ausgleichsposten_waehrung', label: 'Ausgleichsposten für Währungsumrechnungen', type: 'number' },
  { key: 'anteile_anderer_gesellschafter', label: 'Anteile anderer Gesellschafter', type: 'number' },
  { key: 'bilanzgewinn_verlust', label: 'Bilanzgewinn / -verlust', type: 'number' },
  { key: 'summe_eigenkapital', label: 'Summe Eigenkapital', type: 'number' },
  { key: 'sonderposten_ruecklageanteil', label: 'Sonderposten mit Rücklageanteil', type: 'number' },
  { key: 'rueckst_pensionen', label: 'Rückstellungen für Pensionen und ähnliche Verpflichtungen', type: 'number' },
  { key: 'steuerrueckstellungen', label: 'Steuerrückstellungen', type: 'number' },
  { key: 'rueckst_latente_steuern', label: 'Rückstellungen für latente Steuern', type: 'number' },
  { key: 'sonstige_rueckstellungen', label: 'Sonstige Rückstellungen', type: 'number' },
  { key: 'summe_rueckstellungen', label: 'Summe Rückstellungen', type: 'number' },
  { key: 'anleihen', label: 'Anleihen', type: 'number' },
  { key: 'verbindl_kreditinstitute', label: 'Verbindlichkeiten gegenüber Kreditinstituten', type: 'number' },
  { key: 'erhaltene_anzahlungen', label: 'Erhaltene Anzahlungen auf Bestellungen', type: 'number' },
  { key: 'verbindl_ll', label: 'Verbindlichkeiten aus Lieferungen und Leistungen', type: 'number' },
  { key: 'verbindl_wechsel', label: 'Verbindlichkeiten aus Wechseln', type: 'number' },
  { key: 'verbindl_verbundene', label: 'Verbindlichkeiten gegenüber verbundenen Unternehmen', type: 'number' },
  { key: 'verbindl_beteiligungsverh', label: 'Verbindlichkeiten gegenüber Unternehmen mit Beteiligungsverhältnis', type: 'number' },
  { key: 'sonstige_verbindlichkeiten', label: 'Sonstige Verbindlichkeiten', type: 'number' },
  { key: 'verbindl_steuern', label: 'Verbindlichkeiten aus Steuern', type: 'number' },
  { key: 'verbindl_soziale_sicherheit', label: 'Verbindlichkeiten im Rahmen der sozialen Sicherheit', type: 'number' },
  { key: 'summe_verbindlichkeiten', label: 'Summe Verbindlichkeiten', type: 'number' },
  { key: 'rap_passiva', label: 'Rechnungsabgrenzungsposten (Passiva)', type: 'number' },
  { key: 'summe_passiva', label: 'Summe Passiva', type: 'number' },
];
const GUVERFASSUNG_FIELDS = [
  { key: 'periode_guv', label: 'Bilanzperiode', type: 'applookup/select', targetEntity: 'bilanzperiode', targetAppId: 'BILANZPERIODE', displayField: 'unternehmen' },
  { key: 'umsatzerloese', label: '1. Umsatzerlöse', type: 'number' },
  { key: 'bestandsveraenderung', label: '2. Erhöhung / Verminderung des Bestands an fertigen und unfertigen Erzeugnissen', type: 'number' },
  { key: 'aktivierte_eigenleistung', label: '3. Andere aktivierte Eigenleistungen', type: 'number' },
  { key: 'sonstige_betriebl_ertraege', label: '4. Sonstige betriebliche Erträge', type: 'number' },
  { key: 'gesamtleistung', label: 'Gesamtleistung', type: 'number' },
  { key: 'materialaufwand_gesamt', label: '5. Materialaufwand (gesamt)', type: 'number' },
  { key: 'materialaufwand_roh', label: '5a. Aufwendungen für Roh-, Hilfs- und Betriebsstoffe sowie bezogene Waren', type: 'number' },
  { key: 'materialaufwand_leistungen', label: '5b. Aufwendungen für bezogene Leistungen', type: 'number' },
  { key: 'rohertrag', label: 'Rohertrag', type: 'number' },
  { key: 'personalaufwand_gesamt', label: '6. Personalaufwand (gesamt)', type: 'number' },
  { key: 'loehne_gehaelter', label: '6a. Löhne und Gehälter', type: 'number' },
  { key: 'soziale_abgaben', label: '6b. Soziale Abgaben und Aufwendungen für Altersversorgung', type: 'number' },
  { key: 'abschreibungen_gesamt', label: '7. Abschreibungen (gesamt)', type: 'number' },
  { key: 'abschreibungen_av', label: '7a. Abschreibungen auf immaterielle Vermögensgegenstände und Sachanlagen', type: 'number' },
  { key: 'abschreibungen_uv', label: '7b. Abschreibungen auf Umlaufvermögen (außergewöhnlich)', type: 'number' },
  { key: 'sonstige_betriebl_aufwendungen', label: '8. Sonstige betriebliche Aufwendungen', type: 'number' },
  { key: 'bereinigtes_betriebsergebnis', label: 'Bereinigtes Betriebsergebnis', type: 'number' },
  { key: 'ertraege_beteiligungen', label: '9. Erträge aus Beteiligungen', type: 'number' },
  { key: 'ertraege_wertpapiere_av', label: '10. Erträge aus anderen Wertpapieren und Ausleihungen des Finanz-AV', type: 'number' },
  { key: 'sonstige_zinsen_ertraege', label: '11. Sonstige Zinsen und ähnliche Erträge', type: 'number' },
  { key: 'zinsen_aufwendungen', label: '12. Zinsen und ähnliche Aufwendungen', type: 'number' },
  { key: 'abschreibungen_finanzanlagen', label: '13. Abschreibungen auf Finanzanlagen und Wertpapiere des UV', type: 'number' },
  { key: 'ergebnis_gewoehnl_geschaeft', label: '14. Ergebnis der gewöhnlichen Geschäftstätigkeit', type: 'number' },
  { key: 'ausserordentl_ertraege', label: '15. Außerordentliche Erträge', type: 'number' },
  { key: 'ausserordentl_aufwendungen', label: '16. Außerordentliche Aufwendungen', type: 'number' },
  { key: 'ausserordentl_ergebnis', label: '17. Außerordentliches Ergebnis', type: 'number' },
  { key: 'steuern_einkommen_ertrag', label: '18. Steuern vom Einkommen und Ertrag', type: 'number' },
  { key: 'sonstige_steuern', label: '19. Sonstige Steuern', type: 'number' },
  { key: 'jahresueberschuss', label: '20. Jahresüberschuss / Jahresfehlbetrag', type: 'number' },
];
const STRUKTURBILANZ_FIELDS = [
  { key: 'sachanlagen_struktur', label: '2. Sachanlagen', type: 'number' },
  { key: 'finanzanlagevermoegen', label: '3. Finanzanlagevermögen', type: 'number' },
  { key: 'forderungen_langfristig', label: '4. Forderungen (Restlaufzeit > 1 Jahr)', type: 'number' },
  { key: 'stille_reserven_av', label: '5. Überbewertung / Stille Reserven Anlagevermögen', type: 'number' },
  { key: 'vorraete_struktur', label: '1. Vorräte', type: 'number' },
  { key: 'forderungen_kurzfristig', label: '2. Forderungen (Restlaufzeit < 1 Jahr)', type: 'number' },
  { key: 'wertpapiere_uv_struktur', label: '3. Wertpapiere des Umlaufvermögens', type: 'number' },
  { key: 'liquide_mittel_struktur', label: '4. Liquide Mittel', type: 'number' },
  { key: 'aktive_rap_struktur', label: '5. Aktive Rechnungsabgrenzungsposten', type: 'number' },
  { key: 'stille_reserven_uv', label: '6. Überbewertung / Stille Reserven Umlaufvermögen', type: 'number' },
  { key: 'summe_aktiva_struktur', label: 'Summe Aktiva (Strukturbilanz)', type: 'number' },
  { key: 'bilanziertes_ek', label: '1. Bilanziertes Eigenkapital', type: 'number' },
  { key: 'kuerzung_ausstehende_einlagen', label: 'Kürzung: Ausstehende Einlagen', type: 'number' },
  { key: 'kuerzung_ueberbewertung', label: 'Kürzung: Überbewertung von Aktiva', type: 'number' },
  { key: 'kuerzung_ingangsetzung', label: 'Kürzung: Ingangsetzungsaufwand', type: 'number' },
  { key: 'kuerzung_firmenwert', label: 'Kürzung: Geschäfts- oder Firmenwert', type: 'number' },
  { key: 'kuerzung_latente_steuern', label: 'Kürzung: Aktive latente Steuern', type: 'number' },
  { key: 'kuerzung_disagio', label: 'Kürzung: Disagio', type: 'number' },
  { key: 'kuerzung_pensionsrueckst', label: 'Kürzung: Unterlassene Pensionsrückstellungen', type: 'number' },
  { key: 'kuerzung_ausschuettung', label: 'Kürzung: Zur Ausschüttung vorgesehene Beträge', type: 'number' },
  { key: 'kuerzung_eigene_anteile', label: 'Kürzung: Eigene Anteile', type: 'number' },
  { key: 'erhoehung_stille_reserven_av', label: 'Erhöhung: Stille Reserven im Anlagevermögen', type: 'number' },
  { key: 'erhoehung_stille_reserven_uv', label: 'Erhöhung: Stille Reserven im Umlaufvermögen', type: 'number' },
  { key: 'erhoehung_sonderposten_50', label: 'Erhöhung: Sonderposten mit Rücklagenanteil zu 50%', type: 'number' },
  { key: 'bereinigtes_ek', label: 'Bereinigtes Eigenkapital', type: 'number' },
  { key: 'pensionsrueckstellungen_lfk', label: '1. Pensionsrückstellungen', type: 'number' },
  { key: 'verbindl_ueber_5_jahre', label: '2. Verbindlichkeiten (Restlaufzeit > 5 Jahre)', type: 'number' },
  { key: 'unterlassene_pensionsrueckst', label: '3. Unterlassene Pensionsrückstellungen', type: 'number' },
  { key: 'summe_lfk', label: 'Summe Langfristiges Fremdkapital', type: 'number' },
  { key: 'sonderposten_50_mfk', label: '1. 50% Sonderposten mit Rücklagenanteil', type: 'number' },
  { key: 'verbindl_1_5_jahre', label: '2. Verbindlichkeiten (Restlaufzeit 1–5 Jahre)', type: 'number' },
  { key: 'summe_mfk', label: 'Summe Mittelfristiges Fremdkapital', type: 'number' },
  { key: 'steuern_sonstige_rueckst_kfk', label: '1. Steuern und sonstige Rückstellungen', type: 'number' },
  { key: 'verbindl_unter_1_jahr', label: '2. Verbindlichkeiten (Restlaufzeit < 1 Jahr)', type: 'number' },
  { key: 'ausschuettung_jahresueberschuss', label: '3. Ausschüttung des Jahresüberschusses', type: 'number' },
  { key: 'passive_rap_struktur', label: '4. Passive Rechnungsabgrenzungsposten', type: 'number' },
  { key: 'summe_kfk', label: 'Summe Kurzfristiges Fremdkapital', type: 'number' },
  { key: 'summe_passiva_struktur', label: 'Summe Passiva (Strukturbilanz)', type: 'number' },
  { key: 'periode_struktur', label: 'Bilanzperiode', type: 'applookup/select', targetEntity: 'bilanzperiode', targetAppId: 'BILANZPERIODE', displayField: 'unternehmen' },
  { key: 'immat_anlagevermoegen', label: '1. Immaterielles Anlagevermögen', type: 'number' },
];
const ANALYSEKENNZAHLEN_FIELDS = [
  { key: 'periode_kennzahlen', label: 'Bilanzperiode', type: 'applookup/select', targetEntity: 'bilanzperiode', targetAppId: 'BILANZPERIODE', displayField: 'unternehmen' },
  { key: 'anlagevermoegensintensitaet', label: '1. Anlagevermögensintensität', type: 'number' },
  { key: 'umlaufvermoegensintensitaet', label: '2. Umlaufvermögensintensität', type: 'number' },
  { key: 'vermoegensstruktur', label: '3. Vermögensstruktur', type: 'number' },
  { key: 'intensitaet_av_vorraete', label: '4. Intensität von AV und Vorräten', type: 'number' },
  { key: 'vorratsquote_rhb', label: '5. Vorratsquote für Roh-, Hilfs- und Betriebsstoffe', type: 'number' },
  { key: 'vorratsquote_erzeugnisse', label: '6. Vorratsquote für fertige und unfertige Erzeugnisse', type: 'number' },
  { key: 'umschlaghaeufigkeit_gesamtkapital', label: '7. Umschlaghäufigkeit des Gesamtkapitals', type: 'number' },
  { key: 'bindungsdauer_gesamtkapital', label: '8. Bindungsdauer des Gesamtkapitals (Tage)', type: 'number' },
  { key: 'reichweite_erzeugnisse', label: '9. Reichweite der Erzeugnisse', type: 'number' },
  { key: 'umschlagshaeufigkeit_rhb', label: '10. Umschlagshäufigkeit der RHB', type: 'number' },
  { key: 'lagerdauer_rhb', label: '11. Lagerdauer der RHB (Tage)', type: 'number' },
  { key: 'umschlagshaeufigkeit_erzeugnisse', label: '12. Umschlagshäufigkeit der Erzeugnisse', type: 'number' },
  { key: 'debitorenumschlag', label: '13. Debitorenumschlag', type: 'number' },
  { key: 'kundenziel', label: '14. Kundenziel (Tage)', type: 'number' },
  { key: 'eigenkapitalquote', label: '1. Eigenkapitalquote', type: 'number' },
  { key: 'fremdkapitalquote', label: '2. Fremdkapitalquote', type: 'number' },
  { key: 'verschuldungsgrad', label: '3. Verschuldungsgrad', type: 'number' },
  { key: 'kreditorenumschlag', label: '4. Kreditorenumschlag', type: 'number' },
  { key: 'lieferantenziel', label: '5. Lieferantenziel (Tage)', type: 'number' },
  { key: 'goldene_bilanzregel_ies', label: '1. Goldene Bilanzregel i.e.S.', type: 'number' },
  { key: 'goldene_bilanzregel_iws', label: '2. Goldene Bilanzregel i.w.S.', type: 'number' },
  { key: 'anlagedeckungsgrad_3', label: '3. Anlagedeckungsgrad 3', type: 'number' },
  { key: 'deckungsgrad_geb_vermoegen', label: '4. Deckungsgrad des gebundenen Vermögens', type: 'number' },
  { key: 'liquiditaet_1_grad', label: '5. Liquidität 1. Grades', type: 'number' },
  { key: 'liquiditaet_2_grad', label: '6. Liquidität 2. Grades', type: 'number' },
  { key: 'liquiditaet_3_grad', label: '7. Liquidität 3. Grades', type: 'number' },
  { key: 'working_capital', label: '8. Working Capital', type: 'number' },
  { key: 'jahresueberschuss_cf', label: '1. Jahresüberschuss / -fehlbetrag', type: 'number' },
  { key: 'abschreibungen_cf', label: '2. Abschreibungen', type: 'number' },
  { key: 'zuschreibungen_cf', label: '3. Zuschreibungen', type: 'number' },
  { key: 'veraenderung_pensionsrueckst', label: '4. Veränderung der Rückstellungen für Pensionen', type: 'number' },
  { key: 'veraenderung_langfr_rueckst', label: '5. Veränderung anderer langfristiger Rückstellungen', type: 'number' },
  { key: 'veraenderung_sonderposten', label: '6. Veränderung der Sonderposten mit Rücklageanteil', type: 'number' },
  { key: 'nicht_zahlungswirksame_ertraege', label: '7. Andere nicht zahlungswirksame Erträge', type: 'number' },
  { key: 'nicht_zahlungswirksame_aufwend', label: '8. Andere nicht zahlungswirksame Aufwendungen', type: 'number' },
  { key: 'cashflow', label: 'Cash-Flow', type: 'number' },
  { key: 'cashflow_umsatzrate', label: 'Cash-Flow-Umsatzrate', type: 'number' },
  { key: 'dynamischer_verschuldungsgrad', label: 'Dynamischer Verschuldungsgrad', type: 'number' },
  { key: 'eigenkapitalrentabilitaet', label: '1. Eigenkapitalrentabilität', type: 'number' },
  { key: 'gesamtkapitalrentabilitaet', label: '2. Gesamtkapitalrentabilität', type: 'number' },
  { key: 'umsatzrentabilitaet', label: '3. Umsatzrentabilität', type: 'number' },
  { key: 'cashflow_ek_rentabilitaet', label: '4. Cash-Flow Eigenkapitalrentabilität', type: 'number' },
  { key: 'cashflow_umsatzrentabilitaet', label: '5. Cash-Flow Umsatzrentabilität', type: 'number' },
  { key: 'personalintensitaet', label: '1. Personalintensität', type: 'number' },
  { key: 'materialintensitaet', label: '2. Materialintensität', type: 'number' },
];

const ENTITY_TABS = [
  { key: 'bilanzperiode', label: 'Bilanzperiode', pascal: 'Bilanzperiode' },
  { key: 'aktiva_erfassung', label: 'Aktiva-Erfassung', pascal: 'AktivaErfassung' },
  { key: 'passiva_erfassung', label: 'Passiva-Erfassung', pascal: 'PassivaErfassung' },
  { key: 'guv_erfassung', label: 'GuV-Erfassung', pascal: 'GuvErfassung' },
  { key: 'strukturbilanz', label: 'Strukturbilanz', pascal: 'Strukturbilanz' },
  { key: 'analysekennzahlen', label: 'Analysekennzahlen', pascal: 'Analysekennzahlen' },
] as const;

type EntityKey = typeof ENTITY_TABS[number]['key'];

export default function AdminPage() {
  const data = useDashboardData();
  const { loading, error, fetchAll } = data;

  const [activeTab, setActiveTab] = useState<EntityKey>('bilanzperiode');
  const [selectedIds, setSelectedIds] = useState<Record<EntityKey, Set<string>>>(() => ({
    'bilanzperiode': new Set(),
    'aktiva_erfassung': new Set(),
    'passiva_erfassung': new Set(),
    'guv_erfassung': new Set(),
    'strukturbilanz': new Set(),
    'analysekennzahlen': new Set(),
  }));
  const [filters, setFilters] = useState<Record<EntityKey, Record<string, string>>>(() => ({
    'bilanzperiode': {},
    'aktiva_erfassung': {},
    'passiva_erfassung': {},
    'guv_erfassung': {},
    'strukturbilanz': {},
    'analysekennzahlen': {},
  }));
  const [showFilters, setShowFilters] = useState(false);
  const [dialogState, setDialogState] = useState<{ entity: EntityKey; record: any } | null>(null);
  const [createEntity, setCreateEntity] = useState<EntityKey | null>(null);
  const [deleteTargets, setDeleteTargets] = useState<{ entity: EntityKey; ids: string[] } | null>(null);
  const [bulkEditOpen, setBulkEditOpen] = useState<EntityKey | null>(null);
  const [viewState, setViewState] = useState<{ entity: EntityKey; record: any } | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [sortKey, setSortKey] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [search, setSearch] = useState('');

  const getRecords = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'bilanzperiode': return (data as any).bilanzperiode as Bilanzperiode[] ?? [];
      case 'aktiva_erfassung': return (data as any).aktivaErfassung as AktivaErfassung[] ?? [];
      case 'passiva_erfassung': return (data as any).passivaErfassung as PassivaErfassung[] ?? [];
      case 'guv_erfassung': return (data as any).guvErfassung as GuvErfassung[] ?? [];
      case 'strukturbilanz': return (data as any).strukturbilanz as Strukturbilanz[] ?? [];
      case 'analysekennzahlen': return (data as any).analysekennzahlen as Analysekennzahlen[] ?? [];
      default: return [];
    }
  }, [data]);

  const getLookupLists = useCallback((entity: EntityKey) => {
    const lists: Record<string, any[]> = {};
    switch (entity) {
      case 'aktiva_erfassung':
        lists.bilanzperiodeList = (data as any).bilanzperiode ?? [];
        break;
      case 'passiva_erfassung':
        lists.bilanzperiodeList = (data as any).bilanzperiode ?? [];
        break;
      case 'guv_erfassung':
        lists.bilanzperiodeList = (data as any).bilanzperiode ?? [];
        break;
      case 'strukturbilanz':
        lists.bilanzperiodeList = (data as any).bilanzperiode ?? [];
        break;
      case 'analysekennzahlen':
        lists.bilanzperiodeList = (data as any).bilanzperiode ?? [];
        break;
    }
    return lists;
  }, [data]);

  const getApplookupDisplay = useCallback((entity: EntityKey, fieldKey: string, url?: unknown) => {
    if (!url) return '—';
    const id = extractRecordId(url);
    if (!id) return '—';
    const lists = getLookupLists(entity);
    void fieldKey; // ensure used for noUnusedParameters
    if (entity === 'aktiva_erfassung' && fieldKey === 'periode_aktiva') {
      const match = (lists.bilanzperiodeList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.unternehmen ?? '—';
    }
    if (entity === 'passiva_erfassung' && fieldKey === 'periode_passiva') {
      const match = (lists.bilanzperiodeList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.unternehmen ?? '—';
    }
    if (entity === 'guv_erfassung' && fieldKey === 'periode_guv') {
      const match = (lists.bilanzperiodeList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.unternehmen ?? '—';
    }
    if (entity === 'strukturbilanz' && fieldKey === 'periode_struktur') {
      const match = (lists.bilanzperiodeList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.unternehmen ?? '—';
    }
    if (entity === 'analysekennzahlen' && fieldKey === 'periode_kennzahlen') {
      const match = (lists.bilanzperiodeList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.unternehmen ?? '—';
    }
    return String(url);
  }, [getLookupLists]);

  const getFieldMeta = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'bilanzperiode': return BILANZPERIODE_FIELDS;
      case 'aktiva_erfassung': return AKTIVAERFASSUNG_FIELDS;
      case 'passiva_erfassung': return PASSIVAERFASSUNG_FIELDS;
      case 'guv_erfassung': return GUVERFASSUNG_FIELDS;
      case 'strukturbilanz': return STRUKTURBILANZ_FIELDS;
      case 'analysekennzahlen': return ANALYSEKENNZAHLEN_FIELDS;
      default: return [];
    }
  }, []);

  const getFilteredRecords = useCallback((entity: EntityKey) => {
    const records = getRecords(entity);
    const s = search.toLowerCase();
    const searched = !s ? records : records.filter((r: any) => {
      return Object.values(r.fields).some((v: any) => {
        if (v == null) return false;
        if (Array.isArray(v)) return v.some((item: any) => typeof item === 'object' && item !== null && 'label' in item ? String((item as any).label).toLowerCase().includes(s) : String(item).toLowerCase().includes(s));
        if (typeof v === 'object' && 'label' in (v as any)) return String((v as any).label).toLowerCase().includes(s);
        return String(v).toLowerCase().includes(s);
      });
    });
    const entityFilters = filters[entity] ?? {};
    const fieldMeta = getFieldMeta(entity);
    return searched.filter((r: any) => {
      return fieldMeta.every((fm: any) => {
        const fv = entityFilters[fm.key];
        if (!fv || fv === '') return true;
        const val = r.fields?.[fm.key];
        if (fm.type === 'bool') {
          if (fv === 'true') return val === true;
          if (fv === 'false') return val !== true;
          return true;
        }
        if (fm.type === 'lookup/select' || fm.type === 'lookup/radio') {
          const label = val && typeof val === 'object' && 'label' in val ? val.label : '';
          return String(label).toLowerCase().includes(fv.toLowerCase());
        }
        if (fm.type.includes('multiplelookup')) {
          if (!Array.isArray(val)) return false;
          return val.some((item: any) => String(item?.label ?? '').toLowerCase().includes(fv.toLowerCase()));
        }
        if (fm.type.includes('applookup')) {
          const display = getApplookupDisplay(entity, fm.key, val);
          return String(display).toLowerCase().includes(fv.toLowerCase());
        }
        return String(val ?? '').toLowerCase().includes(fv.toLowerCase());
      });
    });
  }, [getRecords, filters, getFieldMeta, getApplookupDisplay, search]);

  function toggleSort(key: string) {
    if (sortKey === key) {
      if (sortDir === 'asc') setSortDir('desc');
      else { setSortKey(''); setSortDir('asc'); }
    } else { setSortKey(key); setSortDir('asc'); }
  }

  function sortRecords<T extends { fields: Record<string, any> }>(recs: T[]): T[] {
    if (!sortKey) return recs;
    return [...recs].sort((a, b) => {
      let va: any = a.fields[sortKey], vb: any = b.fields[sortKey];
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === 'object' && 'label' in va) va = va.label;
      if (typeof vb === 'object' && 'label' in vb) vb = vb.label;
      if (typeof va === 'number' && typeof vb === 'number') return sortDir === 'asc' ? va - vb : vb - va;
      return sortDir === 'asc' ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
    });
  }

  const toggleSelect = useCallback((entity: EntityKey, id: string) => {
    setSelectedIds(prev => {
      const next = { ...prev, [entity]: new Set(prev[entity]) };
      if (next[entity].has(id)) next[entity].delete(id);
      else next[entity].add(id);
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback((entity: EntityKey) => {
    const filtered = getFilteredRecords(entity);
    setSelectedIds(prev => {
      const allSelected = filtered.every((r: any) => prev[entity].has(r.record_id));
      const next = { ...prev, [entity]: new Set(prev[entity]) };
      if (allSelected) {
        filtered.forEach((r: any) => next[entity].delete(r.record_id));
      } else {
        filtered.forEach((r: any) => next[entity].add(r.record_id));
      }
      return next;
    });
  }, [getFilteredRecords]);

  const clearSelection = useCallback((entity: EntityKey) => {
    setSelectedIds(prev => ({ ...prev, [entity]: new Set() }));
  }, []);

  const getServiceMethods = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'bilanzperiode': return {
        create: (fields: any) => LivingAppsService.createBilanzperiodeEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateBilanzperiodeEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteBilanzperiodeEntry(id),
      };
      case 'aktiva_erfassung': return {
        create: (fields: any) => LivingAppsService.createAktivaErfassungEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateAktivaErfassungEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteAktivaErfassungEntry(id),
      };
      case 'passiva_erfassung': return {
        create: (fields: any) => LivingAppsService.createPassivaErfassungEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updatePassivaErfassungEntry(id, fields),
        remove: (id: string) => LivingAppsService.deletePassivaErfassungEntry(id),
      };
      case 'guv_erfassung': return {
        create: (fields: any) => LivingAppsService.createGuvErfassungEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateGuvErfassungEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteGuvErfassungEntry(id),
      };
      case 'strukturbilanz': return {
        create: (fields: any) => LivingAppsService.createStrukturbilanzEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateStrukturbilanzEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteStrukturbilanzEntry(id),
      };
      case 'analysekennzahlen': return {
        create: (fields: any) => LivingAppsService.createAnalysekennzahlenEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateAnalysekennzahlenEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteAnalysekennzahlenEntry(id),
      };
      default: return null;
    }
  }, []);

  async function handleCreate(entity: EntityKey, fields: any) {
    const svc = getServiceMethods(entity);
    if (!svc) return;
    await svc.create(fields);
    fetchAll();
    setCreateEntity(null);
  }

  async function handleUpdate(fields: any) {
    if (!dialogState) return;
    const svc = getServiceMethods(dialogState.entity);
    if (!svc) return;
    await svc.update(dialogState.record.record_id, fields);
    fetchAll();
    setDialogState(null);
  }

  async function handleBulkDelete() {
    if (!deleteTargets) return;
    const svc = getServiceMethods(deleteTargets.entity);
    if (!svc) return;
    setBulkLoading(true);
    try {
      for (const id of deleteTargets.ids) {
        await svc.remove(id);
      }
      clearSelection(deleteTargets.entity);
      fetchAll();
    } finally {
      setBulkLoading(false);
      setDeleteTargets(null);
    }
  }

  async function handleBulkClone() {
    const svc = getServiceMethods(activeTab);
    if (!svc) return;
    setBulkLoading(true);
    try {
      const records = getRecords(activeTab);
      const ids = Array.from(selectedIds[activeTab]);
      for (const id of ids) {
        const rec = records.find((r: any) => r.record_id === id);
        if (!rec) continue;
        const clean = cleanFieldsForApi(rec.fields, activeTab);
        await svc.create(clean as any);
      }
      clearSelection(activeTab);
      fetchAll();
    } finally {
      setBulkLoading(false);
    }
  }

  async function handleBulkEdit(fieldKey: string, value: any) {
    if (!bulkEditOpen) return;
    const svc = getServiceMethods(bulkEditOpen);
    if (!svc) return;
    setBulkLoading(true);
    try {
      const ids = Array.from(selectedIds[bulkEditOpen]);
      for (const id of ids) {
        await svc.update(id, { [fieldKey]: value });
      }
      clearSelection(bulkEditOpen);
      fetchAll();
    } finally {
      setBulkLoading(false);
      setBulkEditOpen(null);
    }
  }

  function updateFilter(entity: EntityKey, fieldKey: string, value: string) {
    setFilters(prev => ({
      ...prev,
      [entity]: { ...prev[entity], [fieldKey]: value },
    }));
  }

  function clearEntityFilters(entity: EntityKey) {
    setFilters(prev => ({ ...prev, [entity]: {} }));
  }

  const activeFilterCount = useMemo(() => {
    const f = filters[activeTab] ?? {};
    return Object.values(f).filter(v => v && v !== '').length;
  }, [filters, activeTab]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4">
        <p className="text-destructive">{error.message}</p>
        <Button onClick={fetchAll}>Erneut versuchen</Button>
      </div>
    );
  }

  const filtered = getFilteredRecords(activeTab);
  const sel = selectedIds[activeTab];
  const allFiltered = filtered.every((r: any) => sel.has(r.record_id)) && filtered.length > 0;
  const fieldMeta = getFieldMeta(activeTab);

  return (
    <PageShell
      title="Verwaltung"
      subtitle="Alle Daten verwalten"
      action={
        <Button onClick={() => setCreateEntity(activeTab)} className="shrink-0">
          <IconPlus className="h-4 w-4 mr-2" /> Hinzufügen
        </Button>
      }
    >
      <div className="flex gap-2 flex-wrap">
        {ENTITY_TABS.map(tab => {
          const count = getRecords(tab.key).length;
          return (
            <button
              key={tab.key}
              onClick={() => { setActiveTab(tab.key); setSearch(''); setSortKey(''); setSortDir('asc'); fetchAll(); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                activeTab === tab.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {tab.label}
              <Badge variant="secondary" className="ml-1 text-xs">{count}</Badge>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="relative w-full max-w-sm">
            <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Suchen..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
          <Button variant="outline" size="sm" onClick={() => setShowFilters(f => !f)} className="gap-2">
            <IconFilter className="h-4 w-4" />
            Filtern
            {activeFilterCount > 0 && (
              <Badge variant="secondary" className="ml-1">{activeFilterCount}</Badge>
            )}
          </Button>
          {activeFilterCount > 0 && (
            <Button variant="ghost" size="sm" onClick={() => clearEntityFilters(activeTab)}>
              Filter zurücksetzen
            </Button>
          )}
        </div>
        {sel.size > 0 && (
          <div className="flex items-center gap-2 flex-wrap bg-muted/60 rounded-lg px-3 py-1.5">
            <span className="text-sm font-medium">{sel.size} ausgewählt</span>
            <Button variant="outline" size="sm" onClick={() => setBulkEditOpen(activeTab)}>
              <IconPencil className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Feld bearbeiten</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkClone()}>
              <IconCopy className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Kopieren</span>
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setDeleteTargets({ entity: activeTab, ids: Array.from(sel) })}>
              <IconTrash className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Ausgewählte löschen</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => clearSelection(activeTab)}>
              <IconX className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Auswahl aufheben</span>
            </Button>
          </div>
        )}
      </div>

      {showFilters && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 p-4 rounded-lg border bg-muted/30">
          {fieldMeta.map((fm: any) => (
            <div key={fm.key} className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">{fm.label}</label>
              {fm.type === 'bool' ? (
                <Select value={filters[activeTab]?.[fm.key] ?? ''} onValueChange={v => updateFilter(activeTab, fm.key, v === 'all' ? '' : v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Alle" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle</SelectItem>
                    <SelectItem value="true">Ja</SelectItem>
                    <SelectItem value="false">Nein</SelectItem>
                  </SelectContent>
                </Select>
              ) : fm.type === 'lookup/select' || fm.type === 'lookup/radio' ? (
                <Select value={filters[activeTab]?.[fm.key] ?? ''} onValueChange={v => updateFilter(activeTab, fm.key, v === 'all' ? '' : v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Alle" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle</SelectItem>
                    {fm.options?.map((o: any) => (
                      <SelectItem key={o.key} value={o.label}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  className="h-8 text-xs"
                  placeholder="Filtern..."
                  value={filters[activeTab]?.[fm.key] ?? ''}
                  onChange={e => updateFilter(activeTab, fm.key, e.target.value)}
                />
              )}
            </div>
          ))}
        </div>
      )}

      <div className="rounded-[27px] bg-card shadow-lg overflow-x-auto">
        <Table className="[&_tbody_td]:px-6 [&_tbody_td]:py-2 [&_tbody_td]:text-base [&_tbody_td]:font-medium [&_tbody_tr:first-child_td]:pt-6 [&_tbody_tr:last-child_td]:pb-10">
          <TableHeader className="bg-secondary">
            <TableRow className="border-b border-input">
              <TableHead className="w-10 px-6">
                <Checkbox
                  checked={allFiltered}
                  onCheckedChange={() => toggleSelectAll(activeTab)}
                />
              </TableHead>
              {fieldMeta.map((fm: any) => (
                <TableHead key={fm.key} className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort(fm.key)}>
                  <span className="inline-flex items-center gap-1">
                    {fm.label}
                    {sortKey === fm.key ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                  </span>
                </TableHead>
              ))}
              <TableHead className="w-24 uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6">Aktionen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortRecords(filtered).map((record: any) => (
              <TableRow key={record.record_id} className={`transition-colors cursor-pointer ${sel.has(record.record_id) ? "bg-primary/5" : "hover:bg-muted/50"}`} onClick={(e) => { if ((e.target as HTMLElement).closest('button, [role="checkbox"]')) return; setViewState({ entity: activeTab, record }); }}>
                <TableCell>
                  <Checkbox
                    checked={sel.has(record.record_id)}
                    onCheckedChange={() => toggleSelect(activeTab, record.record_id)}
                  />
                </TableCell>
                {fieldMeta.map((fm: any) => {
                  const val = record.fields?.[fm.key];
                  if (fm.type === 'bool') {
                    return (
                      <TableCell key={fm.key}>
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                          val ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                        }`}>
                          {val ? 'Ja' : 'Nein'}
                        </span>
                      </TableCell>
                    );
                  }
                  if (fm.type === 'lookup/select' || fm.type === 'lookup/radio') {
                    return <TableCell key={fm.key}><span className="inline-flex items-center bg-secondary border border-[#bfdbfe] text-[#2563eb] rounded-[10px] px-2 py-1 text-sm font-medium">{val?.label ?? '—'}</span></TableCell>;
                  }
                  if (fm.type.includes('multiplelookup')) {
                    return <TableCell key={fm.key}>{Array.isArray(val) ? val.map((v: any) => v?.label ?? v).join(', ') : '—'}</TableCell>;
                  }
                  if (fm.type.includes('applookup')) {
                    return <TableCell key={fm.key}><span className="inline-flex items-center bg-secondary border border-[#bfdbfe] text-[#2563eb] rounded-[10px] px-2 py-1 text-sm font-medium">{getApplookupDisplay(activeTab, fm.key, val)}</span></TableCell>;
                  }
                  if (fm.type.includes('date')) {
                    return <TableCell key={fm.key}>{val ?? '—'}</TableCell>;
                  }
                  if (fm.type.startsWith('file')) {
                    return (
                      <TableCell key={fm.key}>
                        {val ? (
                          <div className="relative h-8 w-8 rounded bg-muted overflow-hidden">
                            <img src={val} alt="" className="h-full w-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
                          </div>
                        ) : '—'}
                      </TableCell>
                    );
                  }
                  if (fm.type === 'string/textarea') {
                    return <TableCell key={fm.key} className="max-w-xs"><span className="truncate block">{val ?? '—'}</span></TableCell>;
                  }
                  if (fm.type === 'geo') {
                    return (
                      <TableCell key={fm.key} className="max-w-[200px]">
                        <span className="truncate block" title={val ? `${val.lat}, ${val.long}` : undefined}>
                          {val?.info ?? (val ? `${val.lat?.toFixed(4)}, ${val.long?.toFixed(4)}` : '—')}
                        </span>
                      </TableCell>
                    );
                  }
                  return <TableCell key={fm.key}>{val ?? '—'}</TableCell>;
                })}
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setDialogState({ entity: activeTab, record })}>
                      <IconPencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteTargets({ entity: activeTab, ids: [record.record_id] })}>
                      <IconTrash className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={fieldMeta.length + 2} className="text-center py-16 text-muted-foreground">
                  Keine Ergebnisse gefunden.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {(createEntity === 'bilanzperiode' || dialogState?.entity === 'bilanzperiode') && (
        <BilanzperiodeDialog
          open={createEntity === 'bilanzperiode' || dialogState?.entity === 'bilanzperiode'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'bilanzperiode' ? handleUpdate : (fields: any) => handleCreate('bilanzperiode', fields)}
          defaultValues={dialogState?.entity === 'bilanzperiode' ? dialogState.record?.fields : undefined}
          enablePhotoScan={AI_PHOTO_SCAN['Bilanzperiode']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Bilanzperiode']}
        />
      )}
      {(createEntity === 'aktiva_erfassung' || dialogState?.entity === 'aktiva_erfassung') && (
        <AktivaErfassungDialog
          open={createEntity === 'aktiva_erfassung' || dialogState?.entity === 'aktiva_erfassung'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'aktiva_erfassung' ? handleUpdate : (fields: any) => handleCreate('aktiva_erfassung', fields)}
          defaultValues={dialogState?.entity === 'aktiva_erfassung' ? dialogState.record?.fields : undefined}
          bilanzperiodeList={(data as any).bilanzperiode ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['AktivaErfassung']}
          enablePhotoLocation={AI_PHOTO_LOCATION['AktivaErfassung']}
        />
      )}
      {(createEntity === 'passiva_erfassung' || dialogState?.entity === 'passiva_erfassung') && (
        <PassivaErfassungDialog
          open={createEntity === 'passiva_erfassung' || dialogState?.entity === 'passiva_erfassung'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'passiva_erfassung' ? handleUpdate : (fields: any) => handleCreate('passiva_erfassung', fields)}
          defaultValues={dialogState?.entity === 'passiva_erfassung' ? dialogState.record?.fields : undefined}
          bilanzperiodeList={(data as any).bilanzperiode ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['PassivaErfassung']}
          enablePhotoLocation={AI_PHOTO_LOCATION['PassivaErfassung']}
        />
      )}
      {(createEntity === 'guv_erfassung' || dialogState?.entity === 'guv_erfassung') && (
        <GuvErfassungDialog
          open={createEntity === 'guv_erfassung' || dialogState?.entity === 'guv_erfassung'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'guv_erfassung' ? handleUpdate : (fields: any) => handleCreate('guv_erfassung', fields)}
          defaultValues={dialogState?.entity === 'guv_erfassung' ? dialogState.record?.fields : undefined}
          bilanzperiodeList={(data as any).bilanzperiode ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['GuvErfassung']}
          enablePhotoLocation={AI_PHOTO_LOCATION['GuvErfassung']}
        />
      )}
      {(createEntity === 'strukturbilanz' || dialogState?.entity === 'strukturbilanz') && (
        <StrukturbilanzDialog
          open={createEntity === 'strukturbilanz' || dialogState?.entity === 'strukturbilanz'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'strukturbilanz' ? handleUpdate : (fields: any) => handleCreate('strukturbilanz', fields)}
          defaultValues={dialogState?.entity === 'strukturbilanz' ? dialogState.record?.fields : undefined}
          bilanzperiodeList={(data as any).bilanzperiode ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['Strukturbilanz']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Strukturbilanz']}
        />
      )}
      {(createEntity === 'analysekennzahlen' || dialogState?.entity === 'analysekennzahlen') && (
        <AnalysekennzahlenDialog
          open={createEntity === 'analysekennzahlen' || dialogState?.entity === 'analysekennzahlen'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'analysekennzahlen' ? handleUpdate : (fields: any) => handleCreate('analysekennzahlen', fields)}
          defaultValues={dialogState?.entity === 'analysekennzahlen' ? dialogState.record?.fields : undefined}
          bilanzperiodeList={(data as any).bilanzperiode ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['Analysekennzahlen']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Analysekennzahlen']}
        />
      )}
      {viewState?.entity === 'bilanzperiode' && (
        <BilanzperiodeViewDialog
          open={viewState?.entity === 'bilanzperiode'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'bilanzperiode', record: r }); }}
        />
      )}
      {viewState?.entity === 'aktiva_erfassung' && (
        <AktivaErfassungViewDialog
          open={viewState?.entity === 'aktiva_erfassung'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'aktiva_erfassung', record: r }); }}
          bilanzperiodeList={(data as any).bilanzperiode ?? []}
        />
      )}
      {viewState?.entity === 'passiva_erfassung' && (
        <PassivaErfassungViewDialog
          open={viewState?.entity === 'passiva_erfassung'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'passiva_erfassung', record: r }); }}
          bilanzperiodeList={(data as any).bilanzperiode ?? []}
        />
      )}
      {viewState?.entity === 'guv_erfassung' && (
        <GuvErfassungViewDialog
          open={viewState?.entity === 'guv_erfassung'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'guv_erfassung', record: r }); }}
          bilanzperiodeList={(data as any).bilanzperiode ?? []}
        />
      )}
      {viewState?.entity === 'strukturbilanz' && (
        <StrukturbilanzViewDialog
          open={viewState?.entity === 'strukturbilanz'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'strukturbilanz', record: r }); }}
          bilanzperiodeList={(data as any).bilanzperiode ?? []}
        />
      )}
      {viewState?.entity === 'analysekennzahlen' && (
        <AnalysekennzahlenViewDialog
          open={viewState?.entity === 'analysekennzahlen'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'analysekennzahlen', record: r }); }}
          bilanzperiodeList={(data as any).bilanzperiode ?? []}
        />
      )}

      <BulkEditDialog
        open={!!bulkEditOpen}
        onClose={() => setBulkEditOpen(null)}
        onApply={handleBulkEdit}
        fields={bulkEditOpen ? getFieldMeta(bulkEditOpen) : []}
        selectedCount={bulkEditOpen ? selectedIds[bulkEditOpen].size : 0}
        loading={bulkLoading}
        lookupLists={bulkEditOpen ? getLookupLists(bulkEditOpen) : {}}
      />

      <ConfirmDialog
        open={!!deleteTargets}
        onClose={() => setDeleteTargets(null)}
        onConfirm={handleBulkDelete}
        title="Ausgewählte löschen"
        description={`Sollen ${deleteTargets?.ids.length ?? 0} Einträge wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden.`}
      />
    </PageShell>
  );
}
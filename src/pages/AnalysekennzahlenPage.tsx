import { useState, useEffect } from 'react';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import type { Analysekennzahlen, Bilanzperiode } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from '@/components/ui/table';
import { IconPencil, IconTrash, IconPlus, IconSearch, IconArrowsUpDown, IconArrowUp, IconArrowDown } from '@tabler/icons-react';
import { AnalysekennzahlenDialog } from '@/components/dialogs/AnalysekennzahlenDialog';
import { AnalysekennzahlenViewDialog } from '@/components/dialogs/AnalysekennzahlenViewDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { PageShell } from '@/components/PageShell';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';

export default function AnalysekennzahlenPage() {
  const [records, setRecords] = useState<Analysekennzahlen[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<Analysekennzahlen | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Analysekennzahlen | null>(null);
  const [viewingRecord, setViewingRecord] = useState<Analysekennzahlen | null>(null);
  const [sortKey, setSortKey] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [bilanzperiodeList, setBilanzperiodeList] = useState<Bilanzperiode[]>([]);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [mainData, bilanzperiodeData] = await Promise.all([
        LivingAppsService.getAnalysekennzahlen(),
        LivingAppsService.getBilanzperiode(),
      ]);
      setRecords(mainData);
      setBilanzperiodeList(bilanzperiodeData);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(fields: Analysekennzahlen['fields']) {
    await LivingAppsService.createAnalysekennzahlenEntry(fields);
    await loadData();
    setDialogOpen(false);
  }

  async function handleUpdate(fields: Analysekennzahlen['fields']) {
    if (!editingRecord) return;
    await LivingAppsService.updateAnalysekennzahlenEntry(editingRecord.record_id, fields);
    await loadData();
    setEditingRecord(null);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await LivingAppsService.deleteAnalysekennzahlenEntry(deleteTarget.record_id);
    setRecords(prev => prev.filter(r => r.record_id !== deleteTarget.record_id));
    setDeleteTarget(null);
  }

  function getBilanzperiodeDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return bilanzperiodeList.find(r => r.record_id === id)?.fields.unternehmen ?? '—';
  }

  const filtered = records.filter(r => {
    if (!search) return true;
    const s = search.toLowerCase();
    return Object.values(r.fields).some(v => {
      if (v == null) return false;
      if (Array.isArray(v)) return v.some(item => typeof item === 'object' && item !== null && 'label' in item ? String((item as any).label).toLowerCase().includes(s) : String(item).toLowerCase().includes(s));
      if (typeof v === 'object' && 'label' in (v as any)) return String((v as any).label).toLowerCase().includes(s);
      return String(v).toLowerCase().includes(s);
    });
  });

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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <PageShell
      title="Analysekennzahlen"
      subtitle={`${records.length} Analysekennzahlen im System`}
      action={
        <Button onClick={() => setDialogOpen(true)} className="shrink-0 rounded-full shadow-sm">
          <IconPlus className="h-4 w-4 mr-2" /> Hinzufügen
        </Button>
      }
    >
      <div className="relative w-full max-w-sm">
        <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Analysekennzahlen suchen..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>
      <div className="rounded-[27px] bg-card shadow-lg overflow-hidden">
        <Table className="[&_tbody_td]:px-6 [&_tbody_td]:py-2 [&_tbody_td]:text-base [&_tbody_td]:font-medium [&_tbody_tr:first-child_td]:pt-6 [&_tbody_tr:last-child_td]:pb-10">
          <TableHeader className="bg-secondary">
            <TableRow className="border-b border-input">
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('periode_kennzahlen')}>
                <span className="inline-flex items-center gap-1">
                  Bilanzperiode
                  {sortKey === 'periode_kennzahlen' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('anlagevermoegensintensitaet')}>
                <span className="inline-flex items-center gap-1">
                  1. Anlagevermögensintensität
                  {sortKey === 'anlagevermoegensintensitaet' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('umlaufvermoegensintensitaet')}>
                <span className="inline-flex items-center gap-1">
                  2. Umlaufvermögensintensität
                  {sortKey === 'umlaufvermoegensintensitaet' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('vermoegensstruktur')}>
                <span className="inline-flex items-center gap-1">
                  3. Vermögensstruktur
                  {sortKey === 'vermoegensstruktur' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('intensitaet_av_vorraete')}>
                <span className="inline-flex items-center gap-1">
                  4. Intensität von AV und Vorräten
                  {sortKey === 'intensitaet_av_vorraete' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('vorratsquote_rhb')}>
                <span className="inline-flex items-center gap-1">
                  5. Vorratsquote für Roh-, Hilfs- und Betriebsstoffe
                  {sortKey === 'vorratsquote_rhb' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('vorratsquote_erzeugnisse')}>
                <span className="inline-flex items-center gap-1">
                  6. Vorratsquote für fertige und unfertige Erzeugnisse
                  {sortKey === 'vorratsquote_erzeugnisse' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('umschlaghaeufigkeit_gesamtkapital')}>
                <span className="inline-flex items-center gap-1">
                  7. Umschlaghäufigkeit des Gesamtkapitals
                  {sortKey === 'umschlaghaeufigkeit_gesamtkapital' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('bindungsdauer_gesamtkapital')}>
                <span className="inline-flex items-center gap-1">
                  8. Bindungsdauer des Gesamtkapitals (Tage)
                  {sortKey === 'bindungsdauer_gesamtkapital' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('reichweite_erzeugnisse')}>
                <span className="inline-flex items-center gap-1">
                  9. Reichweite der Erzeugnisse
                  {sortKey === 'reichweite_erzeugnisse' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('umschlagshaeufigkeit_rhb')}>
                <span className="inline-flex items-center gap-1">
                  10. Umschlagshäufigkeit der RHB
                  {sortKey === 'umschlagshaeufigkeit_rhb' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('lagerdauer_rhb')}>
                <span className="inline-flex items-center gap-1">
                  11. Lagerdauer der RHB (Tage)
                  {sortKey === 'lagerdauer_rhb' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('umschlagshaeufigkeit_erzeugnisse')}>
                <span className="inline-flex items-center gap-1">
                  12. Umschlagshäufigkeit der Erzeugnisse
                  {sortKey === 'umschlagshaeufigkeit_erzeugnisse' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('debitorenumschlag')}>
                <span className="inline-flex items-center gap-1">
                  13. Debitorenumschlag
                  {sortKey === 'debitorenumschlag' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('kundenziel')}>
                <span className="inline-flex items-center gap-1">
                  14. Kundenziel (Tage)
                  {sortKey === 'kundenziel' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('eigenkapitalquote')}>
                <span className="inline-flex items-center gap-1">
                  1. Eigenkapitalquote
                  {sortKey === 'eigenkapitalquote' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('fremdkapitalquote')}>
                <span className="inline-flex items-center gap-1">
                  2. Fremdkapitalquote
                  {sortKey === 'fremdkapitalquote' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('verschuldungsgrad')}>
                <span className="inline-flex items-center gap-1">
                  3. Verschuldungsgrad
                  {sortKey === 'verschuldungsgrad' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('kreditorenumschlag')}>
                <span className="inline-flex items-center gap-1">
                  4. Kreditorenumschlag
                  {sortKey === 'kreditorenumschlag' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('lieferantenziel')}>
                <span className="inline-flex items-center gap-1">
                  5. Lieferantenziel (Tage)
                  {sortKey === 'lieferantenziel' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('goldene_bilanzregel_ies')}>
                <span className="inline-flex items-center gap-1">
                  1. Goldene Bilanzregel i.e.S.
                  {sortKey === 'goldene_bilanzregel_ies' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('goldene_bilanzregel_iws')}>
                <span className="inline-flex items-center gap-1">
                  2. Goldene Bilanzregel i.w.S.
                  {sortKey === 'goldene_bilanzregel_iws' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('anlagedeckungsgrad_3')}>
                <span className="inline-flex items-center gap-1">
                  3. Anlagedeckungsgrad 3
                  {sortKey === 'anlagedeckungsgrad_3' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('deckungsgrad_geb_vermoegen')}>
                <span className="inline-flex items-center gap-1">
                  4. Deckungsgrad des gebundenen Vermögens
                  {sortKey === 'deckungsgrad_geb_vermoegen' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('liquiditaet_1_grad')}>
                <span className="inline-flex items-center gap-1">
                  5. Liquidität 1. Grades
                  {sortKey === 'liquiditaet_1_grad' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('liquiditaet_2_grad')}>
                <span className="inline-flex items-center gap-1">
                  6. Liquidität 2. Grades
                  {sortKey === 'liquiditaet_2_grad' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('liquiditaet_3_grad')}>
                <span className="inline-flex items-center gap-1">
                  7. Liquidität 3. Grades
                  {sortKey === 'liquiditaet_3_grad' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('working_capital')}>
                <span className="inline-flex items-center gap-1">
                  8. Working Capital
                  {sortKey === 'working_capital' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('jahresueberschuss_cf')}>
                <span className="inline-flex items-center gap-1">
                  1. Jahresüberschuss / -fehlbetrag
                  {sortKey === 'jahresueberschuss_cf' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('abschreibungen_cf')}>
                <span className="inline-flex items-center gap-1">
                  2. Abschreibungen
                  {sortKey === 'abschreibungen_cf' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('zuschreibungen_cf')}>
                <span className="inline-flex items-center gap-1">
                  3. Zuschreibungen
                  {sortKey === 'zuschreibungen_cf' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('veraenderung_pensionsrueckst')}>
                <span className="inline-flex items-center gap-1">
                  4. Veränderung der Rückstellungen für Pensionen
                  {sortKey === 'veraenderung_pensionsrueckst' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('veraenderung_langfr_rueckst')}>
                <span className="inline-flex items-center gap-1">
                  5. Veränderung anderer langfristiger Rückstellungen
                  {sortKey === 'veraenderung_langfr_rueckst' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('veraenderung_sonderposten')}>
                <span className="inline-flex items-center gap-1">
                  6. Veränderung der Sonderposten mit Rücklageanteil
                  {sortKey === 'veraenderung_sonderposten' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('nicht_zahlungswirksame_ertraege')}>
                <span className="inline-flex items-center gap-1">
                  7. Andere nicht zahlungswirksame Erträge
                  {sortKey === 'nicht_zahlungswirksame_ertraege' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('nicht_zahlungswirksame_aufwend')}>
                <span className="inline-flex items-center gap-1">
                  8. Andere nicht zahlungswirksame Aufwendungen
                  {sortKey === 'nicht_zahlungswirksame_aufwend' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('cashflow')}>
                <span className="inline-flex items-center gap-1">
                  Cash-Flow
                  {sortKey === 'cashflow' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('cashflow_umsatzrate')}>
                <span className="inline-flex items-center gap-1">
                  Cash-Flow-Umsatzrate
                  {sortKey === 'cashflow_umsatzrate' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('dynamischer_verschuldungsgrad')}>
                <span className="inline-flex items-center gap-1">
                  Dynamischer Verschuldungsgrad
                  {sortKey === 'dynamischer_verschuldungsgrad' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('eigenkapitalrentabilitaet')}>
                <span className="inline-flex items-center gap-1">
                  1. Eigenkapitalrentabilität
                  {sortKey === 'eigenkapitalrentabilitaet' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('gesamtkapitalrentabilitaet')}>
                <span className="inline-flex items-center gap-1">
                  2. Gesamtkapitalrentabilität
                  {sortKey === 'gesamtkapitalrentabilitaet' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('umsatzrentabilitaet')}>
                <span className="inline-flex items-center gap-1">
                  3. Umsatzrentabilität
                  {sortKey === 'umsatzrentabilitaet' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('cashflow_ek_rentabilitaet')}>
                <span className="inline-flex items-center gap-1">
                  4. Cash-Flow Eigenkapitalrentabilität
                  {sortKey === 'cashflow_ek_rentabilitaet' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('cashflow_umsatzrentabilitaet')}>
                <span className="inline-flex items-center gap-1">
                  5. Cash-Flow Umsatzrentabilität
                  {sortKey === 'cashflow_umsatzrentabilitaet' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('personalintensitaet')}>
                <span className="inline-flex items-center gap-1">
                  1. Personalintensität
                  {sortKey === 'personalintensitaet' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('materialintensitaet')}>
                <span className="inline-flex items-center gap-1">
                  2. Materialintensität
                  {sortKey === 'materialintensitaet' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="w-24 uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6">Aktionen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortRecords(filtered).map(record => (
              <TableRow key={record.record_id} className="hover:bg-muted/50 transition-colors cursor-pointer" onClick={(e) => { if ((e.target as HTMLElement).closest('button, [role="checkbox"]')) return; setViewingRecord(record); }}>
                <TableCell><span className="inline-flex items-center bg-secondary border border-[#bfdbfe] text-[#2563eb] rounded-[10px] px-2 py-1 text-sm font-medium">{getBilanzperiodeDisplayName(record.fields.periode_kennzahlen)}</span></TableCell>
                <TableCell>{record.fields.anlagevermoegensintensitaet ?? '—'}</TableCell>
                <TableCell>{record.fields.umlaufvermoegensintensitaet ?? '—'}</TableCell>
                <TableCell>{record.fields.vermoegensstruktur ?? '—'}</TableCell>
                <TableCell>{record.fields.intensitaet_av_vorraete ?? '—'}</TableCell>
                <TableCell>{record.fields.vorratsquote_rhb ?? '—'}</TableCell>
                <TableCell>{record.fields.vorratsquote_erzeugnisse ?? '—'}</TableCell>
                <TableCell>{record.fields.umschlaghaeufigkeit_gesamtkapital ?? '—'}</TableCell>
                <TableCell>{record.fields.bindungsdauer_gesamtkapital ?? '—'}</TableCell>
                <TableCell>{record.fields.reichweite_erzeugnisse ?? '—'}</TableCell>
                <TableCell>{record.fields.umschlagshaeufigkeit_rhb ?? '—'}</TableCell>
                <TableCell>{record.fields.lagerdauer_rhb ?? '—'}</TableCell>
                <TableCell>{record.fields.umschlagshaeufigkeit_erzeugnisse ?? '—'}</TableCell>
                <TableCell>{record.fields.debitorenumschlag ?? '—'}</TableCell>
                <TableCell>{record.fields.kundenziel ?? '—'}</TableCell>
                <TableCell>{record.fields.eigenkapitalquote ?? '—'}</TableCell>
                <TableCell>{record.fields.fremdkapitalquote ?? '—'}</TableCell>
                <TableCell>{record.fields.verschuldungsgrad ?? '—'}</TableCell>
                <TableCell>{record.fields.kreditorenumschlag ?? '—'}</TableCell>
                <TableCell>{record.fields.lieferantenziel ?? '—'}</TableCell>
                <TableCell>{record.fields.goldene_bilanzregel_ies ?? '—'}</TableCell>
                <TableCell>{record.fields.goldene_bilanzregel_iws ?? '—'}</TableCell>
                <TableCell>{record.fields.anlagedeckungsgrad_3 ?? '—'}</TableCell>
                <TableCell>{record.fields.deckungsgrad_geb_vermoegen ?? '—'}</TableCell>
                <TableCell>{record.fields.liquiditaet_1_grad ?? '—'}</TableCell>
                <TableCell>{record.fields.liquiditaet_2_grad ?? '—'}</TableCell>
                <TableCell>{record.fields.liquiditaet_3_grad ?? '—'}</TableCell>
                <TableCell>{record.fields.working_capital ?? '—'}</TableCell>
                <TableCell>{record.fields.jahresueberschuss_cf ?? '—'}</TableCell>
                <TableCell>{record.fields.abschreibungen_cf ?? '—'}</TableCell>
                <TableCell>{record.fields.zuschreibungen_cf ?? '—'}</TableCell>
                <TableCell>{record.fields.veraenderung_pensionsrueckst ?? '—'}</TableCell>
                <TableCell>{record.fields.veraenderung_langfr_rueckst ?? '—'}</TableCell>
                <TableCell>{record.fields.veraenderung_sonderposten ?? '—'}</TableCell>
                <TableCell>{record.fields.nicht_zahlungswirksame_ertraege ?? '—'}</TableCell>
                <TableCell>{record.fields.nicht_zahlungswirksame_aufwend ?? '—'}</TableCell>
                <TableCell>{record.fields.cashflow ?? '—'}</TableCell>
                <TableCell>{record.fields.cashflow_umsatzrate ?? '—'}</TableCell>
                <TableCell>{record.fields.dynamischer_verschuldungsgrad ?? '—'}</TableCell>
                <TableCell>{record.fields.eigenkapitalrentabilitaet ?? '—'}</TableCell>
                <TableCell>{record.fields.gesamtkapitalrentabilitaet ?? '—'}</TableCell>
                <TableCell>{record.fields.umsatzrentabilitaet ?? '—'}</TableCell>
                <TableCell>{record.fields.cashflow_ek_rentabilitaet ?? '—'}</TableCell>
                <TableCell>{record.fields.cashflow_umsatzrentabilitaet ?? '—'}</TableCell>
                <TableCell>{record.fields.personalintensitaet ?? '—'}</TableCell>
                <TableCell>{record.fields.materialintensitaet ?? '—'}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setEditingRecord(record)}>
                      <IconPencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(record)}>
                      <IconTrash className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={47} className="text-center py-16 text-muted-foreground">
                  {search ? 'Keine Ergebnisse gefunden.' : 'Noch keine Analysekennzahlen. Jetzt hinzufügen!'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <AnalysekennzahlenDialog
        open={dialogOpen || !!editingRecord}
        onClose={() => { setDialogOpen(false); setEditingRecord(null); }}
        onSubmit={editingRecord ? handleUpdate : handleCreate}
        defaultValues={editingRecord?.fields}
        bilanzperiodeList={bilanzperiodeList}
        enablePhotoScan={AI_PHOTO_SCAN['Analysekennzahlen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Analysekennzahlen']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Analysekennzahlen löschen"
        description="Soll dieser Eintrag wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden."
      />

      <AnalysekennzahlenViewDialog
        open={!!viewingRecord}
        onClose={() => setViewingRecord(null)}
        record={viewingRecord}
        onEdit={(r) => { setViewingRecord(null); setEditingRecord(r); }}
        bilanzperiodeList={bilanzperiodeList}
      />
    </PageShell>
  );
}
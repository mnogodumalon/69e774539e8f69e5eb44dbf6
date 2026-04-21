import { useState, useEffect } from 'react';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import type { Strukturbilanz, Bilanzperiode } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from '@/components/ui/table';
import { IconPencil, IconTrash, IconPlus, IconSearch, IconArrowsUpDown, IconArrowUp, IconArrowDown } from '@tabler/icons-react';
import { StrukturbilanzDialog } from '@/components/dialogs/StrukturbilanzDialog';
import { StrukturbilanzViewDialog } from '@/components/dialogs/StrukturbilanzViewDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { PageShell } from '@/components/PageShell';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';

export default function StrukturbilanzPage() {
  const [records, setRecords] = useState<Strukturbilanz[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<Strukturbilanz | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Strukturbilanz | null>(null);
  const [viewingRecord, setViewingRecord] = useState<Strukturbilanz | null>(null);
  const [sortKey, setSortKey] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [bilanzperiodeList, setBilanzperiodeList] = useState<Bilanzperiode[]>([]);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [mainData, bilanzperiodeData] = await Promise.all([
        LivingAppsService.getStrukturbilanz(),
        LivingAppsService.getBilanzperiode(),
      ]);
      setRecords(mainData);
      setBilanzperiodeList(bilanzperiodeData);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(fields: Strukturbilanz['fields']) {
    await LivingAppsService.createStrukturbilanzEntry(fields);
    await loadData();
    setDialogOpen(false);
  }

  async function handleUpdate(fields: Strukturbilanz['fields']) {
    if (!editingRecord) return;
    await LivingAppsService.updateStrukturbilanzEntry(editingRecord.record_id, fields);
    await loadData();
    setEditingRecord(null);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await LivingAppsService.deleteStrukturbilanzEntry(deleteTarget.record_id);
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
      title="Strukturbilanz"
      subtitle={`${records.length} Strukturbilanz im System`}
      action={
        <Button onClick={() => setDialogOpen(true)} className="shrink-0 rounded-full shadow-sm">
          <IconPlus className="h-4 w-4 mr-2" /> Hinzufügen
        </Button>
      }
    >
      <div className="relative w-full max-w-sm">
        <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Strukturbilanz suchen..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>
      <div className="rounded-[27px] bg-card shadow-lg overflow-hidden">
        <Table className="[&_tbody_td]:px-6 [&_tbody_td]:py-2 [&_tbody_td]:text-base [&_tbody_td]:font-medium [&_tbody_tr:first-child_td]:pt-6 [&_tbody_tr:last-child_td]:pb-10">
          <TableHeader className="bg-secondary">
            <TableRow className="border-b border-input">
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('sachanlagen_struktur')}>
                <span className="inline-flex items-center gap-1">
                  2. Sachanlagen
                  {sortKey === 'sachanlagen_struktur' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('finanzanlagevermoegen')}>
                <span className="inline-flex items-center gap-1">
                  3. Finanzanlagevermögen
                  {sortKey === 'finanzanlagevermoegen' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('forderungen_langfristig')}>
                <span className="inline-flex items-center gap-1">
                  4. Forderungen (Restlaufzeit &gt; 1 Jahr)
                  {sortKey === 'forderungen_langfristig' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('stille_reserven_av')}>
                <span className="inline-flex items-center gap-1">
                  5. Überbewertung / Stille Reserven Anlagevermögen
                  {sortKey === 'stille_reserven_av' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('vorraete_struktur')}>
                <span className="inline-flex items-center gap-1">
                  1. Vorräte
                  {sortKey === 'vorraete_struktur' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('forderungen_kurzfristig')}>
                <span className="inline-flex items-center gap-1">
                  2. Forderungen (Restlaufzeit &lt; 1 Jahr)
                  {sortKey === 'forderungen_kurzfristig' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('wertpapiere_uv_struktur')}>
                <span className="inline-flex items-center gap-1">
                  3. Wertpapiere des Umlaufvermögens
                  {sortKey === 'wertpapiere_uv_struktur' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('liquide_mittel_struktur')}>
                <span className="inline-flex items-center gap-1">
                  4. Liquide Mittel
                  {sortKey === 'liquide_mittel_struktur' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('aktive_rap_struktur')}>
                <span className="inline-flex items-center gap-1">
                  5. Aktive Rechnungsabgrenzungsposten
                  {sortKey === 'aktive_rap_struktur' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('stille_reserven_uv')}>
                <span className="inline-flex items-center gap-1">
                  6. Überbewertung / Stille Reserven Umlaufvermögen
                  {sortKey === 'stille_reserven_uv' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('summe_aktiva_struktur')}>
                <span className="inline-flex items-center gap-1">
                  Summe Aktiva (Strukturbilanz)
                  {sortKey === 'summe_aktiva_struktur' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('bilanziertes_ek')}>
                <span className="inline-flex items-center gap-1">
                  1. Bilanziertes Eigenkapital
                  {sortKey === 'bilanziertes_ek' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('kuerzung_ausstehende_einlagen')}>
                <span className="inline-flex items-center gap-1">
                  Kürzung: Ausstehende Einlagen
                  {sortKey === 'kuerzung_ausstehende_einlagen' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('kuerzung_ueberbewertung')}>
                <span className="inline-flex items-center gap-1">
                  Kürzung: Überbewertung von Aktiva
                  {sortKey === 'kuerzung_ueberbewertung' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('kuerzung_ingangsetzung')}>
                <span className="inline-flex items-center gap-1">
                  Kürzung: Ingangsetzungsaufwand
                  {sortKey === 'kuerzung_ingangsetzung' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('kuerzung_firmenwert')}>
                <span className="inline-flex items-center gap-1">
                  Kürzung: Geschäfts- oder Firmenwert
                  {sortKey === 'kuerzung_firmenwert' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('kuerzung_latente_steuern')}>
                <span className="inline-flex items-center gap-1">
                  Kürzung: Aktive latente Steuern
                  {sortKey === 'kuerzung_latente_steuern' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('kuerzung_disagio')}>
                <span className="inline-flex items-center gap-1">
                  Kürzung: Disagio
                  {sortKey === 'kuerzung_disagio' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('kuerzung_pensionsrueckst')}>
                <span className="inline-flex items-center gap-1">
                  Kürzung: Unterlassene Pensionsrückstellungen
                  {sortKey === 'kuerzung_pensionsrueckst' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('kuerzung_ausschuettung')}>
                <span className="inline-flex items-center gap-1">
                  Kürzung: Zur Ausschüttung vorgesehene Beträge
                  {sortKey === 'kuerzung_ausschuettung' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('kuerzung_eigene_anteile')}>
                <span className="inline-flex items-center gap-1">
                  Kürzung: Eigene Anteile
                  {sortKey === 'kuerzung_eigene_anteile' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('erhoehung_stille_reserven_av')}>
                <span className="inline-flex items-center gap-1">
                  Erhöhung: Stille Reserven im Anlagevermögen
                  {sortKey === 'erhoehung_stille_reserven_av' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('erhoehung_stille_reserven_uv')}>
                <span className="inline-flex items-center gap-1">
                  Erhöhung: Stille Reserven im Umlaufvermögen
                  {sortKey === 'erhoehung_stille_reserven_uv' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('erhoehung_sonderposten_50')}>
                <span className="inline-flex items-center gap-1">
                  Erhöhung: Sonderposten mit Rücklagenanteil zu 50%
                  {sortKey === 'erhoehung_sonderposten_50' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('bereinigtes_ek')}>
                <span className="inline-flex items-center gap-1">
                  Bereinigtes Eigenkapital
                  {sortKey === 'bereinigtes_ek' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('pensionsrueckstellungen_lfk')}>
                <span className="inline-flex items-center gap-1">
                  1. Pensionsrückstellungen
                  {sortKey === 'pensionsrueckstellungen_lfk' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('verbindl_ueber_5_jahre')}>
                <span className="inline-flex items-center gap-1">
                  2. Verbindlichkeiten (Restlaufzeit &gt; 5 Jahre)
                  {sortKey === 'verbindl_ueber_5_jahre' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('unterlassene_pensionsrueckst')}>
                <span className="inline-flex items-center gap-1">
                  3. Unterlassene Pensionsrückstellungen
                  {sortKey === 'unterlassene_pensionsrueckst' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('summe_lfk')}>
                <span className="inline-flex items-center gap-1">
                  Summe Langfristiges Fremdkapital
                  {sortKey === 'summe_lfk' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('sonderposten_50_mfk')}>
                <span className="inline-flex items-center gap-1">
                  1. 50% Sonderposten mit Rücklagenanteil
                  {sortKey === 'sonderposten_50_mfk' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('verbindl_1_5_jahre')}>
                <span className="inline-flex items-center gap-1">
                  2. Verbindlichkeiten (Restlaufzeit 1–5 Jahre)
                  {sortKey === 'verbindl_1_5_jahre' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('summe_mfk')}>
                <span className="inline-flex items-center gap-1">
                  Summe Mittelfristiges Fremdkapital
                  {sortKey === 'summe_mfk' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('steuern_sonstige_rueckst_kfk')}>
                <span className="inline-flex items-center gap-1">
                  1. Steuern und sonstige Rückstellungen
                  {sortKey === 'steuern_sonstige_rueckst_kfk' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('verbindl_unter_1_jahr')}>
                <span className="inline-flex items-center gap-1">
                  2. Verbindlichkeiten (Restlaufzeit &lt; 1 Jahr)
                  {sortKey === 'verbindl_unter_1_jahr' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('ausschuettung_jahresueberschuss')}>
                <span className="inline-flex items-center gap-1">
                  3. Ausschüttung des Jahresüberschusses
                  {sortKey === 'ausschuettung_jahresueberschuss' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('passive_rap_struktur')}>
                <span className="inline-flex items-center gap-1">
                  4. Passive Rechnungsabgrenzungsposten
                  {sortKey === 'passive_rap_struktur' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('summe_kfk')}>
                <span className="inline-flex items-center gap-1">
                  Summe Kurzfristiges Fremdkapital
                  {sortKey === 'summe_kfk' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('summe_passiva_struktur')}>
                <span className="inline-flex items-center gap-1">
                  Summe Passiva (Strukturbilanz)
                  {sortKey === 'summe_passiva_struktur' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('periode_struktur')}>
                <span className="inline-flex items-center gap-1">
                  Bilanzperiode
                  {sortKey === 'periode_struktur' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('immat_anlagevermoegen')}>
                <span className="inline-flex items-center gap-1">
                  1. Immaterielles Anlagevermögen
                  {sortKey === 'immat_anlagevermoegen' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="w-24 uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6">Aktionen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortRecords(filtered).map(record => (
              <TableRow key={record.record_id} className="hover:bg-muted/50 transition-colors cursor-pointer" onClick={(e) => { if ((e.target as HTMLElement).closest('button, [role="checkbox"]')) return; setViewingRecord(record); }}>
                <TableCell>{record.fields.sachanlagen_struktur ?? '—'}</TableCell>
                <TableCell>{record.fields.finanzanlagevermoegen ?? '—'}</TableCell>
                <TableCell>{record.fields.forderungen_langfristig ?? '—'}</TableCell>
                <TableCell>{record.fields.stille_reserven_av ?? '—'}</TableCell>
                <TableCell>{record.fields.vorraete_struktur ?? '—'}</TableCell>
                <TableCell>{record.fields.forderungen_kurzfristig ?? '—'}</TableCell>
                <TableCell>{record.fields.wertpapiere_uv_struktur ?? '—'}</TableCell>
                <TableCell>{record.fields.liquide_mittel_struktur ?? '—'}</TableCell>
                <TableCell>{record.fields.aktive_rap_struktur ?? '—'}</TableCell>
                <TableCell>{record.fields.stille_reserven_uv ?? '—'}</TableCell>
                <TableCell>{record.fields.summe_aktiva_struktur ?? '—'}</TableCell>
                <TableCell>{record.fields.bilanziertes_ek ?? '—'}</TableCell>
                <TableCell>{record.fields.kuerzung_ausstehende_einlagen ?? '—'}</TableCell>
                <TableCell>{record.fields.kuerzung_ueberbewertung ?? '—'}</TableCell>
                <TableCell>{record.fields.kuerzung_ingangsetzung ?? '—'}</TableCell>
                <TableCell>{record.fields.kuerzung_firmenwert ?? '—'}</TableCell>
                <TableCell>{record.fields.kuerzung_latente_steuern ?? '—'}</TableCell>
                <TableCell>{record.fields.kuerzung_disagio ?? '—'}</TableCell>
                <TableCell>{record.fields.kuerzung_pensionsrueckst ?? '—'}</TableCell>
                <TableCell>{record.fields.kuerzung_ausschuettung ?? '—'}</TableCell>
                <TableCell>{record.fields.kuerzung_eigene_anteile ?? '—'}</TableCell>
                <TableCell>{record.fields.erhoehung_stille_reserven_av ?? '—'}</TableCell>
                <TableCell>{record.fields.erhoehung_stille_reserven_uv ?? '—'}</TableCell>
                <TableCell>{record.fields.erhoehung_sonderposten_50 ?? '—'}</TableCell>
                <TableCell>{record.fields.bereinigtes_ek ?? '—'}</TableCell>
                <TableCell>{record.fields.pensionsrueckstellungen_lfk ?? '—'}</TableCell>
                <TableCell>{record.fields.verbindl_ueber_5_jahre ?? '—'}</TableCell>
                <TableCell>{record.fields.unterlassene_pensionsrueckst ?? '—'}</TableCell>
                <TableCell>{record.fields.summe_lfk ?? '—'}</TableCell>
                <TableCell>{record.fields.sonderposten_50_mfk ?? '—'}</TableCell>
                <TableCell>{record.fields.verbindl_1_5_jahre ?? '—'}</TableCell>
                <TableCell>{record.fields.summe_mfk ?? '—'}</TableCell>
                <TableCell>{record.fields.steuern_sonstige_rueckst_kfk ?? '—'}</TableCell>
                <TableCell>{record.fields.verbindl_unter_1_jahr ?? '—'}</TableCell>
                <TableCell>{record.fields.ausschuettung_jahresueberschuss ?? '—'}</TableCell>
                <TableCell>{record.fields.passive_rap_struktur ?? '—'}</TableCell>
                <TableCell>{record.fields.summe_kfk ?? '—'}</TableCell>
                <TableCell>{record.fields.summe_passiva_struktur ?? '—'}</TableCell>
                <TableCell><span className="inline-flex items-center bg-secondary border border-[#bfdbfe] text-[#2563eb] rounded-[10px] px-2 py-1 text-sm font-medium">{getBilanzperiodeDisplayName(record.fields.periode_struktur)}</span></TableCell>
                <TableCell>{record.fields.immat_anlagevermoegen ?? '—'}</TableCell>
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
                <TableCell colSpan={41} className="text-center py-16 text-muted-foreground">
                  {search ? 'Keine Ergebnisse gefunden.' : 'Noch keine Strukturbilanz. Jetzt hinzufügen!'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <StrukturbilanzDialog
        open={dialogOpen || !!editingRecord}
        onClose={() => { setDialogOpen(false); setEditingRecord(null); }}
        onSubmit={editingRecord ? handleUpdate : handleCreate}
        defaultValues={editingRecord?.fields}
        bilanzperiodeList={bilanzperiodeList}
        enablePhotoScan={AI_PHOTO_SCAN['Strukturbilanz']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Strukturbilanz']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Strukturbilanz löschen"
        description="Soll dieser Eintrag wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden."
      />

      <StrukturbilanzViewDialog
        open={!!viewingRecord}
        onClose={() => setViewingRecord(null)}
        record={viewingRecord}
        onEdit={(r) => { setViewingRecord(null); setEditingRecord(r); }}
        bilanzperiodeList={bilanzperiodeList}
      />
    </PageShell>
  );
}
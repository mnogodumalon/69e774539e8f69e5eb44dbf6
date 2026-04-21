import { useState, useEffect } from 'react';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import type { GuvErfassung, Bilanzperiode } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from '@/components/ui/table';
import { IconPencil, IconTrash, IconPlus, IconSearch, IconArrowsUpDown, IconArrowUp, IconArrowDown } from '@tabler/icons-react';
import { GuvErfassungDialog } from '@/components/dialogs/GuvErfassungDialog';
import { GuvErfassungViewDialog } from '@/components/dialogs/GuvErfassungViewDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { PageShell } from '@/components/PageShell';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';

export default function GuvErfassungPage() {
  const [records, setRecords] = useState<GuvErfassung[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<GuvErfassung | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GuvErfassung | null>(null);
  const [viewingRecord, setViewingRecord] = useState<GuvErfassung | null>(null);
  const [sortKey, setSortKey] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [bilanzperiodeList, setBilanzperiodeList] = useState<Bilanzperiode[]>([]);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [mainData, bilanzperiodeData] = await Promise.all([
        LivingAppsService.getGuvErfassung(),
        LivingAppsService.getBilanzperiode(),
      ]);
      setRecords(mainData);
      setBilanzperiodeList(bilanzperiodeData);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(fields: GuvErfassung['fields']) {
    await LivingAppsService.createGuvErfassungEntry(fields);
    await loadData();
    setDialogOpen(false);
  }

  async function handleUpdate(fields: GuvErfassung['fields']) {
    if (!editingRecord) return;
    await LivingAppsService.updateGuvErfassungEntry(editingRecord.record_id, fields);
    await loadData();
    setEditingRecord(null);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await LivingAppsService.deleteGuvErfassungEntry(deleteTarget.record_id);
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
      title="GuV-Erfassung"
      subtitle={`${records.length} GuV-Erfassung im System`}
      action={
        <Button onClick={() => setDialogOpen(true)} className="shrink-0 rounded-full shadow-sm">
          <IconPlus className="h-4 w-4 mr-2" /> Hinzufügen
        </Button>
      }
    >
      <div className="relative w-full max-w-sm">
        <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="GuV-Erfassung suchen..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>
      <div className="rounded-[27px] bg-card shadow-lg overflow-hidden">
        <Table className="[&_tbody_td]:px-6 [&_tbody_td]:py-2 [&_tbody_td]:text-base [&_tbody_td]:font-medium [&_tbody_tr:first-child_td]:pt-6 [&_tbody_tr:last-child_td]:pb-10">
          <TableHeader className="bg-secondary">
            <TableRow className="border-b border-input">
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('periode_guv')}>
                <span className="inline-flex items-center gap-1">
                  Bilanzperiode
                  {sortKey === 'periode_guv' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('umsatzerloese')}>
                <span className="inline-flex items-center gap-1">
                  1. Umsatzerlöse
                  {sortKey === 'umsatzerloese' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('bestandsveraenderung')}>
                <span className="inline-flex items-center gap-1">
                  2. Erhöhung / Verminderung des Bestands an fertigen und unfertigen Erzeugnissen
                  {sortKey === 'bestandsveraenderung' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('aktivierte_eigenleistung')}>
                <span className="inline-flex items-center gap-1">
                  3. Andere aktivierte Eigenleistungen
                  {sortKey === 'aktivierte_eigenleistung' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('sonstige_betriebl_ertraege')}>
                <span className="inline-flex items-center gap-1">
                  4. Sonstige betriebliche Erträge
                  {sortKey === 'sonstige_betriebl_ertraege' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('gesamtleistung')}>
                <span className="inline-flex items-center gap-1">
                  Gesamtleistung
                  {sortKey === 'gesamtleistung' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('materialaufwand_gesamt')}>
                <span className="inline-flex items-center gap-1">
                  5. Materialaufwand (gesamt)
                  {sortKey === 'materialaufwand_gesamt' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('materialaufwand_roh')}>
                <span className="inline-flex items-center gap-1">
                  5a. Aufwendungen für Roh-, Hilfs- und Betriebsstoffe sowie bezogene Waren
                  {sortKey === 'materialaufwand_roh' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('materialaufwand_leistungen')}>
                <span className="inline-flex items-center gap-1">
                  5b. Aufwendungen für bezogene Leistungen
                  {sortKey === 'materialaufwand_leistungen' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('rohertrag')}>
                <span className="inline-flex items-center gap-1">
                  Rohertrag
                  {sortKey === 'rohertrag' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('personalaufwand_gesamt')}>
                <span className="inline-flex items-center gap-1">
                  6. Personalaufwand (gesamt)
                  {sortKey === 'personalaufwand_gesamt' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('loehne_gehaelter')}>
                <span className="inline-flex items-center gap-1">
                  6a. Löhne und Gehälter
                  {sortKey === 'loehne_gehaelter' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('soziale_abgaben')}>
                <span className="inline-flex items-center gap-1">
                  6b. Soziale Abgaben und Aufwendungen für Altersversorgung
                  {sortKey === 'soziale_abgaben' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('abschreibungen_gesamt')}>
                <span className="inline-flex items-center gap-1">
                  7. Abschreibungen (gesamt)
                  {sortKey === 'abschreibungen_gesamt' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('abschreibungen_av')}>
                <span className="inline-flex items-center gap-1">
                  7a. Abschreibungen auf immaterielle Vermögensgegenstände und Sachanlagen
                  {sortKey === 'abschreibungen_av' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('abschreibungen_uv')}>
                <span className="inline-flex items-center gap-1">
                  7b. Abschreibungen auf Umlaufvermögen (außergewöhnlich)
                  {sortKey === 'abschreibungen_uv' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('sonstige_betriebl_aufwendungen')}>
                <span className="inline-flex items-center gap-1">
                  8. Sonstige betriebliche Aufwendungen
                  {sortKey === 'sonstige_betriebl_aufwendungen' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('bereinigtes_betriebsergebnis')}>
                <span className="inline-flex items-center gap-1">
                  Bereinigtes Betriebsergebnis
                  {sortKey === 'bereinigtes_betriebsergebnis' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('ertraege_beteiligungen')}>
                <span className="inline-flex items-center gap-1">
                  9. Erträge aus Beteiligungen
                  {sortKey === 'ertraege_beteiligungen' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('ertraege_wertpapiere_av')}>
                <span className="inline-flex items-center gap-1">
                  10. Erträge aus anderen Wertpapieren und Ausleihungen des Finanz-AV
                  {sortKey === 'ertraege_wertpapiere_av' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('sonstige_zinsen_ertraege')}>
                <span className="inline-flex items-center gap-1">
                  11. Sonstige Zinsen und ähnliche Erträge
                  {sortKey === 'sonstige_zinsen_ertraege' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('zinsen_aufwendungen')}>
                <span className="inline-flex items-center gap-1">
                  12. Zinsen und ähnliche Aufwendungen
                  {sortKey === 'zinsen_aufwendungen' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('abschreibungen_finanzanlagen')}>
                <span className="inline-flex items-center gap-1">
                  13. Abschreibungen auf Finanzanlagen und Wertpapiere des UV
                  {sortKey === 'abschreibungen_finanzanlagen' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('ergebnis_gewoehnl_geschaeft')}>
                <span className="inline-flex items-center gap-1">
                  14. Ergebnis der gewöhnlichen Geschäftstätigkeit
                  {sortKey === 'ergebnis_gewoehnl_geschaeft' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('ausserordentl_ertraege')}>
                <span className="inline-flex items-center gap-1">
                  15. Außerordentliche Erträge
                  {sortKey === 'ausserordentl_ertraege' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('ausserordentl_aufwendungen')}>
                <span className="inline-flex items-center gap-1">
                  16. Außerordentliche Aufwendungen
                  {sortKey === 'ausserordentl_aufwendungen' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('ausserordentl_ergebnis')}>
                <span className="inline-flex items-center gap-1">
                  17. Außerordentliches Ergebnis
                  {sortKey === 'ausserordentl_ergebnis' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('steuern_einkommen_ertrag')}>
                <span className="inline-flex items-center gap-1">
                  18. Steuern vom Einkommen und Ertrag
                  {sortKey === 'steuern_einkommen_ertrag' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('sonstige_steuern')}>
                <span className="inline-flex items-center gap-1">
                  19. Sonstige Steuern
                  {sortKey === 'sonstige_steuern' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('jahresueberschuss')}>
                <span className="inline-flex items-center gap-1">
                  20. Jahresüberschuss / Jahresfehlbetrag
                  {sortKey === 'jahresueberschuss' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="w-24 uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6">Aktionen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortRecords(filtered).map(record => (
              <TableRow key={record.record_id} className="hover:bg-muted/50 transition-colors cursor-pointer" onClick={(e) => { if ((e.target as HTMLElement).closest('button, [role="checkbox"]')) return; setViewingRecord(record); }}>
                <TableCell><span className="inline-flex items-center bg-secondary border border-[#bfdbfe] text-[#2563eb] rounded-[10px] px-2 py-1 text-sm font-medium">{getBilanzperiodeDisplayName(record.fields.periode_guv)}</span></TableCell>
                <TableCell>{record.fields.umsatzerloese ?? '—'}</TableCell>
                <TableCell>{record.fields.bestandsveraenderung ?? '—'}</TableCell>
                <TableCell>{record.fields.aktivierte_eigenleistung ?? '—'}</TableCell>
                <TableCell>{record.fields.sonstige_betriebl_ertraege ?? '—'}</TableCell>
                <TableCell>{record.fields.gesamtleistung ?? '—'}</TableCell>
                <TableCell>{record.fields.materialaufwand_gesamt ?? '—'}</TableCell>
                <TableCell>{record.fields.materialaufwand_roh ?? '—'}</TableCell>
                <TableCell>{record.fields.materialaufwand_leistungen ?? '—'}</TableCell>
                <TableCell>{record.fields.rohertrag ?? '—'}</TableCell>
                <TableCell>{record.fields.personalaufwand_gesamt ?? '—'}</TableCell>
                <TableCell>{record.fields.loehne_gehaelter ?? '—'}</TableCell>
                <TableCell>{record.fields.soziale_abgaben ?? '—'}</TableCell>
                <TableCell>{record.fields.abschreibungen_gesamt ?? '—'}</TableCell>
                <TableCell>{record.fields.abschreibungen_av ?? '—'}</TableCell>
                <TableCell>{record.fields.abschreibungen_uv ?? '—'}</TableCell>
                <TableCell>{record.fields.sonstige_betriebl_aufwendungen ?? '—'}</TableCell>
                <TableCell>{record.fields.bereinigtes_betriebsergebnis ?? '—'}</TableCell>
                <TableCell>{record.fields.ertraege_beteiligungen ?? '—'}</TableCell>
                <TableCell>{record.fields.ertraege_wertpapiere_av ?? '—'}</TableCell>
                <TableCell>{record.fields.sonstige_zinsen_ertraege ?? '—'}</TableCell>
                <TableCell>{record.fields.zinsen_aufwendungen ?? '—'}</TableCell>
                <TableCell>{record.fields.abschreibungen_finanzanlagen ?? '—'}</TableCell>
                <TableCell>{record.fields.ergebnis_gewoehnl_geschaeft ?? '—'}</TableCell>
                <TableCell>{record.fields.ausserordentl_ertraege ?? '—'}</TableCell>
                <TableCell>{record.fields.ausserordentl_aufwendungen ?? '—'}</TableCell>
                <TableCell>{record.fields.ausserordentl_ergebnis ?? '—'}</TableCell>
                <TableCell>{record.fields.steuern_einkommen_ertrag ?? '—'}</TableCell>
                <TableCell>{record.fields.sonstige_steuern ?? '—'}</TableCell>
                <TableCell>{record.fields.jahresueberschuss ?? '—'}</TableCell>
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
                <TableCell colSpan={31} className="text-center py-16 text-muted-foreground">
                  {search ? 'Keine Ergebnisse gefunden.' : 'Noch keine GuV-Erfassung. Jetzt hinzufügen!'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <GuvErfassungDialog
        open={dialogOpen || !!editingRecord}
        onClose={() => { setDialogOpen(false); setEditingRecord(null); }}
        onSubmit={editingRecord ? handleUpdate : handleCreate}
        defaultValues={editingRecord?.fields}
        bilanzperiodeList={bilanzperiodeList}
        enablePhotoScan={AI_PHOTO_SCAN['GuvErfassung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['GuvErfassung']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="GuV-Erfassung löschen"
        description="Soll dieser Eintrag wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden."
      />

      <GuvErfassungViewDialog
        open={!!viewingRecord}
        onClose={() => setViewingRecord(null)}
        record={viewingRecord}
        onEdit={(r) => { setViewingRecord(null); setEditingRecord(r); }}
        bilanzperiodeList={bilanzperiodeList}
      />
    </PageShell>
  );
}
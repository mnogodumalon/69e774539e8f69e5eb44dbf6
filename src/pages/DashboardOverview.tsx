import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichAktivaErfassung, enrichPassivaErfassung, enrichGuvErfassung, enrichAnalysekennzahlen } from '@/lib/enrich';
import type { Bilanzperiode, AktivaErfassung, PassivaErfassung, GuvErfassung, Analysekennzahlen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { BilanzperiodeDialog } from '@/components/dialogs/BilanzperiodeDialog';
import { AktivaErfassungDialog } from '@/components/dialogs/AktivaErfassungDialog';
import { PassivaErfassungDialog } from '@/components/dialogs/PassivaErfassungDialog';
import { GuvErfassungDialog } from '@/components/dialogs/GuvErfassungDialog';
import { AnalysekennzahlenDialog } from '@/components/dialogs/AnalysekennzahlenDialog';
import {
  IconAlertCircle, IconTool, IconRefresh, IconCheck,
  IconPlus, IconPencil, IconTrash, IconBuilding, IconCalendar,
  IconChevronDown, IconChevronUp, IconTrendingUp, IconTrendingDown,
  IconScale, IconCash, IconChartBar, IconReportAnalytics, IconChevronRight, IconClipboardList,
} from '@tabler/icons-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
} from 'recharts';

const APPGROUP_ID = '69e774539e8f69e5eb44dbf6';
const REPAIR_ENDPOINT = '/claude/build/repair';

function fmt(v: number | undefined, digits = 0): string {
  if (v == null || isNaN(v)) return '—';
  return new Intl.NumberFormat('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);
}

function fmtPct(v: number | undefined): string {
  if (v == null || isNaN(v)) return '—';
  return new Intl.NumberFormat('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v) + ' %';
}

function fmtK(v: number | undefined): string {
  if (v == null || isNaN(v)) return '—';
  if (Math.abs(v) >= 1_000_000) return new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }).format(v / 1_000_000) + ' Mio.';
  if (Math.abs(v) >= 1_000) return new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }).format(v / 1_000) + ' T';
  return new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }).format(v);
}

type DialogType = 'periode' | 'aktiva' | 'passiva' | 'guv' | 'kennzahlen' | null;

export default function DashboardOverview() {
  const {
    bilanzperiode, aktivaErfassung, passivaErfassung, guvErfassung, analysekennzahlen,
    bilanzperiodeMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedAktiva = enrichAktivaErfassung(aktivaErfassung, { bilanzperiodeMap });
  const enrichedPassiva = enrichPassivaErfassung(passivaErfassung, { bilanzperiodeMap });
  const enrichedGuv = enrichGuvErfassung(guvErfassung, { bilanzperiodeMap });
  const enrichedKennzahlen = enrichAnalysekennzahlen(analysekennzahlen, { bilanzperiodeMap });

  const [selectedPeriodeId, setSelectedPeriodeId] = useState<string | null>(null);
  const [openDialog, setOpenDialog] = useState<DialogType>(null);
  const [editPeriode, setEditPeriode] = useState<Bilanzperiode | null>(null);
  const [editAktiva, setEditAktiva] = useState<AktivaErfassung | null>(null);
  const [editPassiva, setEditPassiva] = useState<PassivaErfassung | null>(null);
  const [editGuv, setEditGuv] = useState<GuvErfassung | null>(null);
  const [editKennzahlen, setEditKennzahlen] = useState<Analysekennzahlen | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: string; id: string; label: string } | null>(null);
  const [expandedSection, setExpandedSection] = useState<string | null>('bilanz');

  // Sorted periods - newest first
  const sortedPerioden = useMemo(() => {
    return [...bilanzperiode].sort((a, b) => (b.fields.geschaeftsjahr ?? 0) - (a.fields.geschaeftsjahr ?? 0));
  }, [bilanzperiode]);

  const activePeriode = useMemo(() => {
    if (selectedPeriodeId) return bilanzperiodeMap.get(selectedPeriodeId) ?? sortedPerioden[0] ?? null;
    return sortedPerioden[0] ?? null;
  }, [selectedPeriodeId, bilanzperiodeMap, sortedPerioden]);

  const periodeId = activePeriode?.record_id;

  const currentAktiva = useMemo(() => enrichedAktiva.find(r => {
    const id = r.fields.periode_aktiva?.split('/').pop();
    return id === periodeId;
  }), [enrichedAktiva, periodeId]);

  const currentPassiva = useMemo(() => enrichedPassiva.find(r => {
    const id = r.fields.periode_passiva?.split('/').pop();
    return id === periodeId;
  }), [enrichedPassiva, periodeId]);

  const currentGuv = useMemo(() => enrichedGuv.find(r => {
    const id = r.fields.periode_guv?.split('/').pop();
    return id === periodeId;
  }), [enrichedGuv, periodeId]);

  const currentKennzahlen = useMemo(() => enrichedKennzahlen.find(r => {
    const id = r.fields.periode_kennzahlen?.split('/').pop();
    return id === periodeId;
  }), [enrichedKennzahlen, periodeId]);

  // Trend chart data (all periods)
  const trendData = useMemo(() => {
    return sortedPerioden.slice(0, 5).reverse().map(p => {
      const a = enrichedAktiva.find(r => r.fields.periode_aktiva?.split('/').pop() === p.record_id);
      const pa = enrichedPassiva.find(r => r.fields.periode_passiva?.split('/').pop() === p.record_id);
      const g = enrichedGuv.find(r => r.fields.periode_guv?.split('/').pop() === p.record_id);
      return {
        name: String(p.fields.geschaeftsjahr ?? ''),
        Bilanzsumme: a?.fields.summe_aktiva ?? 0,
        Eigenkapital: pa?.fields.summe_eigenkapital ?? 0,
        Umsatz: g?.fields.umsatzerloese ?? 0,
        Jahresueberschuss: g?.fields.jahresueberschuss ?? 0,
      };
    });
  }, [sortedPerioden, enrichedAktiva, enrichedPassiva, enrichedGuv]);

  // Radar chart data for Analysekennzahlen
  const radarData = useMemo(() => {
    if (!currentKennzahlen) return [];
    const k = currentKennzahlen.fields;
    return [
      { subject: 'EK-Quote', value: Math.min(Math.abs(k.eigenkapitalquote ?? 0), 100) },
      { subject: 'Liquidität I', value: Math.min(Math.abs(k.liquiditaet_1_grad ?? 0), 100) },
      { subject: 'Liquidität II', value: Math.min(Math.abs(k.liquiditaet_2_grad ?? 0), 100) },
      { subject: 'EK-Rentab.', value: Math.min(Math.abs(k.eigenkapitalrentabilitaet ?? 0), 100) },
      { subject: 'GK-Rentab.', value: Math.min(Math.abs(k.gesamtkapitalrentabilitaet ?? 0), 100) },
      { subject: 'Umsatzrent.', value: Math.min(Math.abs(k.umsatzrentabilitaet ?? 0), 100) },
    ];
  }, [currentKennzahlen]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const { type, id } = deleteTarget;
    if (type === 'periode') await LivingAppsService.deleteBilanzperiodeEntry(id);
    else if (type === 'aktiva') await LivingAppsService.deleteAktivaErfassungEntry(id);
    else if (type === 'passiva') await LivingAppsService.deletePassivaErfassungEntry(id);
    else if (type === 'guv') await LivingAppsService.deleteGuvErfassungEntry(id);
    else if (type === 'kennzahlen') await LivingAppsService.deleteAnalysekennzahlenEntry(id);
    setDeleteTarget(null);
    fetchAll();
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const periodeUrl = periodeId ? createRecordUrl(APP_IDS.BILANZPERIODE, periodeId) : undefined;

  return (
    <div className="space-y-6 pb-8">
      {/* Workflow-Navigation */}
      <div className="grid grid-cols-1 gap-3">
        <a href="#/intents/periode-erfassen" className="bg-card border border-border border-l-4 border-l-primary rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow flex items-center gap-4 min-w-0 overflow-hidden">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <IconClipboardList size={20} className="text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-foreground truncate">Periode vollständig erfassen</p>
            <p className="text-sm text-muted-foreground truncate">Schritt-für-Schritt: Aktiva, Passiva, GuV, Strukturbilanz & Kennzahlen</p>
          </div>
          <IconChevronRight size={18} className="text-muted-foreground shrink-0" />
        </a>
      </div>
      {/* Header: Perioden-Auswahl */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {sortedPerioden.map(p => (
            <button
              key={p.record_id}
              onClick={() => setSelectedPeriodeId(p.record_id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all border ${
                activePeriode?.record_id === p.record_id
                  ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                  : 'bg-card text-muted-foreground border-border hover:border-primary/50 hover:text-foreground'
              }`}
            >
              <IconBuilding size={13} className="shrink-0" />
              <span className="truncate max-w-[120px]">{p.fields.unternehmen ?? '–'}</span>
              <span className="opacity-70">{p.fields.geschaeftsjahr}</span>
            </button>
          ))}
          <Button size="sm" variant="outline" onClick={() => { setEditPeriode(null); setOpenDialog('periode'); }}>
            <IconPlus size={14} className="mr-1 shrink-0" />
            <span className="hidden sm:inline">Periode</span>
          </Button>
        </div>
        {activePeriode && (
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => { setEditPeriode(activePeriode); setOpenDialog('periode'); }}>
              <IconPencil size={14} className="shrink-0" />
            </Button>
            <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setDeleteTarget({ type: 'periode', id: activePeriode.record_id, label: `${activePeriode.fields.unternehmen} ${activePeriode.fields.geschaeftsjahr}` })}>
              <IconTrash size={14} className="shrink-0" />
            </Button>
          </div>
        )}
      </div>

      {sortedPerioden.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
          <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
            <IconReportAnalytics size={28} className="text-muted-foreground" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground mb-1">Keine Bilanzperiode vorhanden</h3>
            <p className="text-sm text-muted-foreground max-w-xs">Erstelle zuerst eine Bilanzperiode, um Daten zu erfassen.</p>
          </div>
          <Button onClick={() => { setEditPeriode(null); setOpenDialog('periode'); }}>
            <IconPlus size={14} className="mr-1" />Bilanzperiode erstellen
          </Button>
        </div>
      ) : (
        <>
          {/* Aktuelle Periode Infos */}
          {activePeriode && (
            <div className="flex flex-wrap gap-2 items-center text-sm text-muted-foreground">
              <IconCalendar size={14} className="shrink-0" />
              <span className="font-medium text-foreground">{activePeriode.fields.unternehmen}</span>
              <span>·</span>
              <span>Geschäftsjahr {activePeriode.fields.geschaeftsjahr}</span>
              {activePeriode.fields.waehrung && (
                <>
                  <span>·</span>
                  <Badge variant="secondary">{activePeriode.fields.waehrung.label}</Badge>
                </>
              )}
            </div>
          )}

          {/* KPI-Karten */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <KpiCard
              title="Bilanzsumme"
              value={fmtK(currentAktiva?.fields.summe_aktiva)}
              icon={<IconScale size={16} className="text-primary shrink-0" />}
              color="blue"
            />
            <KpiCard
              title="Eigenkapital"
              value={fmtK(currentPassiva?.fields.summe_eigenkapital)}
              icon={<IconCash size={16} className="text-emerald-500 shrink-0" />}
              color="green"
            />
            <KpiCard
              title="Umsatzerlöse"
              value={fmtK(currentGuv?.fields.umsatzerloese)}
              icon={<IconChartBar size={16} className="text-amber-500 shrink-0" />}
              color="amber"
            />
            <KpiCard
              title="Jahresüberschuss"
              value={fmtK(currentGuv?.fields.jahresueberschuss)}
              icon={(currentGuv?.fields.jahresueberschuss ?? 0) >= 0
                ? <IconTrendingUp size={16} className="text-emerald-500 shrink-0" />
                : <IconTrendingDown size={16} className="text-destructive shrink-0" />}
              color={(currentGuv?.fields.jahresueberschuss ?? 0) >= 0 ? 'green' : 'red'}
            />
          </div>

          {/* Trend Chart */}
          {trendData.length > 1 && (
            <div className="bg-card border border-border rounded-2xl p-4 overflow-hidden">
              <h3 className="font-semibold text-sm mb-3">Entwicklung im Zeitverlauf</h3>
              <div className="w-full overflow-x-auto">
                <div style={{ minWidth: 320 }}>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={trendData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} tickFormatter={v => fmtK(v)} width={60} />
                      <Tooltip formatter={(v: number) => fmtK(v)} />
                      <Legend />
                      <Bar dataKey="Bilanzsumme" fill="hsl(var(--primary))" radius={[3,3,0,0]} />
                      <Bar dataKey="Eigenkapital" fill="#10b981" radius={[3,3,0,0]} />
                      <Bar dataKey="Umsatz" fill="#f59e0b" radius={[3,3,0,0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* Daten-Sektionen */}
          <div className="space-y-3">
            {/* Bilanzstruktur */}
            <Section
              title="Bilanzstruktur"
              expanded={expandedSection === 'bilanz'}
              onToggle={() => setExpandedSection(expandedSection === 'bilanz' ? null : 'bilanz')}
              hasData={!!(currentAktiva || currentPassiva)}
              actions={
                <div className="flex gap-2">
                  {currentAktiva ? (
                    <>
                      <Button size="sm" variant="ghost" onClick={() => { setEditAktiva(currentAktiva as unknown as AktivaErfassung); setOpenDialog('aktiva'); }}>
                        <IconPencil size={13} className="shrink-0" /><span className="hidden sm:inline ml-1">Aktiva</span>
                      </Button>
                      <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setDeleteTarget({ type: 'aktiva', id: currentAktiva.record_id, label: 'Aktiva-Erfassung' })}>
                        <IconTrash size={13} className="shrink-0" />
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => { setEditAktiva(null); setOpenDialog('aktiva'); }}>
                      <IconPlus size={13} className="mr-1 shrink-0" />Aktiva
                    </Button>
                  )}
                  {currentPassiva ? (
                    <>
                      <Button size="sm" variant="ghost" onClick={() => { setEditPassiva(currentPassiva as unknown as PassivaErfassung); setOpenDialog('passiva'); }}>
                        <IconPencil size={13} className="shrink-0" /><span className="hidden sm:inline ml-1">Passiva</span>
                      </Button>
                      <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setDeleteTarget({ type: 'passiva', id: currentPassiva.record_id, label: 'Passiva-Erfassung' })}>
                        <IconTrash size={13} className="shrink-0" />
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => { setEditPassiva(null); setOpenDialog('passiva'); }}>
                      <IconPlus size={13} className="mr-1 shrink-0" />Passiva
                    </Button>
                  )}
                </div>
              }
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Aktiva */}
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Aktiva</h4>
                  {currentAktiva ? (
                    <div className="space-y-1">
                      <BilanzRow label="Anlagevermögen" value={fmt(currentAktiva.fields.summe_anlagevermoegen)} bold />
                      <BilanzRow label="  davon Immateriell" value={fmt(currentAktiva.fields.summe_immat_av)} indent />
                      <BilanzRow label="  davon Sachanlagen" value={fmt(currentAktiva.fields.summe_sachanlagen)} indent />
                      <BilanzRow label="  davon Finanzanlagen" value={fmt(currentAktiva.fields.summe_finanzanlagen)} indent />
                      <BilanzRow label="Umlaufvermögen" value={fmt(currentAktiva.fields.summe_umlaufvermoegen)} bold />
                      <BilanzRow label="  davon Vorräte" value={fmt(currentAktiva.fields.summe_vorraete)} indent />
                      <BilanzRow label="  davon Forderungen" value={fmt(currentAktiva.fields.summe_forderungen)} indent />
                      <BilanzRow label="  davon Liquide Mittel" value={fmt(currentAktiva.fields.summe_liquide_mittel)} indent />
                      <div className="border-t border-border mt-1 pt-1">
                        <BilanzRow label="Bilanzsumme Aktiva" value={fmt(currentAktiva.fields.summe_aktiva)} total />
                      </div>
                    </div>
                  ) : <p className="text-sm text-muted-foreground">Keine Aktiva-Daten erfasst.</p>}
                </div>
                {/* Passiva */}
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Passiva</h4>
                  {currentPassiva ? (
                    <div className="space-y-1">
                      <BilanzRow label="Eigenkapital" value={fmt(currentPassiva.fields.summe_eigenkapital)} bold />
                      <BilanzRow label="  Gezeichnetes Kapital" value={fmt(currentPassiva.fields.gezeichnetes_kapital)} indent />
                      <BilanzRow label="  Gewinnrücklagen" value={fmt(currentPassiva.fields.summe_gewinnruecklagen)} indent />
                      <BilanzRow label="  Bilanzgewinn/-verlust" value={fmt(currentPassiva.fields.bilanzgewinn_verlust)} indent />
                      <BilanzRow label="Rückstellungen" value={fmt(currentPassiva.fields.summe_rueckstellungen)} bold />
                      <BilanzRow label="Verbindlichkeiten" value={fmt(currentPassiva.fields.summe_verbindlichkeiten)} bold />
                      <BilanzRow label="  Kreditinstitute" value={fmt(currentPassiva.fields.verbindl_kreditinstitute)} indent />
                      <BilanzRow label="  Lieferungen/Leist." value={fmt(currentPassiva.fields.verbindl_ll)} indent />
                      <div className="border-t border-border mt-1 pt-1">
                        <BilanzRow label="Bilanzsumme Passiva" value={fmt(currentPassiva.fields.summe_passiva)} total />
                      </div>
                    </div>
                  ) : <p className="text-sm text-muted-foreground">Keine Passiva-Daten erfasst.</p>}
                </div>
              </div>
            </Section>

            {/* GuV */}
            <Section
              title="Gewinn- und Verlustrechnung"
              expanded={expandedSection === 'guv'}
              onToggle={() => setExpandedSection(expandedSection === 'guv' ? null : 'guv')}
              hasData={!!currentGuv}
              actions={
                currentGuv ? (
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => { setEditGuv(currentGuv as unknown as GuvErfassung); setOpenDialog('guv'); }}>
                      <IconPencil size={13} className="shrink-0" /><span className="hidden sm:inline ml-1">Bearbeiten</span>
                    </Button>
                    <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setDeleteTarget({ type: 'guv', id: currentGuv.record_id, label: 'GuV-Erfassung' })}>
                      <IconTrash size={13} className="shrink-0" />
                    </Button>
                  </div>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => { setEditGuv(null); setOpenDialog('guv'); }}>
                    <IconPlus size={13} className="mr-1 shrink-0" />GuV erfassen
                  </Button>
                )
              }
            >
              {currentGuv ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <BilanzRow label="Umsatzerlöse" value={fmt(currentGuv.fields.umsatzerloese)} bold />
                    <BilanzRow label="Gesamtleistung" value={fmt(currentGuv.fields.gesamtleistung)} bold />
                    <BilanzRow label="Materialaufwand" value={fmt(currentGuv.fields.materialaufwand_gesamt)} />
                    <BilanzRow label="Rohertrag" value={fmt(currentGuv.fields.rohertrag)} bold />
                    <BilanzRow label="Personalaufwand" value={fmt(currentGuv.fields.personalaufwand_gesamt)} />
                    <BilanzRow label="Abschreibungen" value={fmt(currentGuv.fields.abschreibungen_gesamt)} />
                    <BilanzRow label="Sonst. betr. Aufwand" value={fmt(currentGuv.fields.sonstige_betriebl_aufwendungen)} />
                  </div>
                  <div className="space-y-1">
                    <BilanzRow label="Bereinigtes EBIT" value={fmt(currentGuv.fields.bereinigtes_betriebsergebnis)} bold />
                    <BilanzRow label="Zinserträge" value={fmt(currentGuv.fields.sonstige_zinsen_ertraege)} />
                    <BilanzRow label="Zinsaufwand" value={fmt(currentGuv.fields.zinsen_aufwendungen)} />
                    <BilanzRow label="Ergebnis gew. Gesch." value={fmt(currentGuv.fields.ergebnis_gewoehnl_geschaeft)} bold />
                    <BilanzRow label="Steuern Eink./Ertrag" value={fmt(currentGuv.fields.steuern_einkommen_ertrag)} />
                    <div className="border-t border-border mt-1 pt-1">
                      <BilanzRow label="Jahresüberschuss" value={fmt(currentGuv.fields.jahresueberschuss)} total />
                    </div>
                  </div>
                </div>
              ) : <p className="text-sm text-muted-foreground">Keine GuV-Daten erfasst.</p>}
            </Section>

            {/* Analysekennzahlen */}
            <Section
              title="Analysekennzahlen"
              expanded={expandedSection === 'kennzahlen'}
              onToggle={() => setExpandedSection(expandedSection === 'kennzahlen' ? null : 'kennzahlen')}
              hasData={!!currentKennzahlen}
              actions={
                currentKennzahlen ? (
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => { setEditKennzahlen(currentKennzahlen as unknown as Analysekennzahlen); setOpenDialog('kennzahlen'); }}>
                      <IconPencil size={13} className="shrink-0" /><span className="hidden sm:inline ml-1">Bearbeiten</span>
                    </Button>
                    <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setDeleteTarget({ type: 'kennzahlen', id: currentKennzahlen.record_id, label: 'Analysekennzahlen' })}>
                      <IconTrash size={13} className="shrink-0" />
                    </Button>
                  </div>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => { setEditKennzahlen(null); setOpenDialog('kennzahlen'); }}>
                    <IconPlus size={13} className="mr-1 shrink-0" />Kennzahlen erfassen
                  </Button>
                )
              }
            >
              {currentKennzahlen ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Kennzahlen Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <KennzahlCard label="EK-Quote" value={fmtPct(currentKennzahlen.fields.eigenkapitalquote)} />
                    <KennzahlCard label="FK-Quote" value={fmtPct(currentKennzahlen.fields.fremdkapitalquote)} />
                    <KennzahlCard label="Liquidität I" value={fmtPct(currentKennzahlen.fields.liquiditaet_1_grad)} />
                    <KennzahlCard label="Liquidität II" value={fmtPct(currentKennzahlen.fields.liquiditaet_2_grad)} />
                    <KennzahlCard label="Liquidität III" value={fmtPct(currentKennzahlen.fields.liquiditaet_3_grad)} />
                    <KennzahlCard label="Verschuldungsgrad" value={fmtPct(currentKennzahlen.fields.verschuldungsgrad)} />
                    <KennzahlCard label="EK-Rentabilität" value={fmtPct(currentKennzahlen.fields.eigenkapitalrentabilitaet)} />
                    <KennzahlCard label="GK-Rentabilität" value={fmtPct(currentKennzahlen.fields.gesamtkapitalrentabilitaet)} />
                    <KennzahlCard label="Umsatzrentabilität" value={fmtPct(currentKennzahlen.fields.umsatzrentabilitaet)} />
                    <KennzahlCard label="Cashflow" value={fmtK(currentKennzahlen.fields.cashflow)} />
                    <KennzahlCard label="Kundenziel (Tage)" value={fmt(currentKennzahlen.fields.kundenziel)} />
                    <KennzahlCard label="Lieferantenziel (Tage)" value={fmt(currentKennzahlen.fields.lieferantenziel)} />
                  </div>
                  {/* Radar */}
                  {radarData.length > 0 && (
                    <div className="w-full overflow-hidden">
                      <ResponsiveContainer width="100%" height={220}>
                        <RadarChart data={radarData}>
                          <PolarGrid stroke="hsl(var(--border))" />
                          <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10 }} />
                          <Radar name="Kennzahlen" dataKey="value" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.2} />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              ) : <p className="text-sm text-muted-foreground">Keine Analysekennzahlen erfasst.</p>}
            </Section>
          </div>
        </>
      )}

      {/* Dialogs */}
      <BilanzperiodeDialog
        open={openDialog === 'periode'}
        onClose={() => { setOpenDialog(null); setEditPeriode(null); }}
        onSubmit={async (fields) => {
          if (editPeriode) await LivingAppsService.updateBilanzperiodeEntry(editPeriode.record_id, fields);
          else await LivingAppsService.createBilanzperiodeEntry(fields);
          fetchAll();
        }}
        defaultValues={editPeriode?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['Bilanzperiode']}
      />

      <AktivaErfassungDialog
        open={openDialog === 'aktiva'}
        onClose={() => { setOpenDialog(null); setEditAktiva(null); }}
        onSubmit={async (fields) => {
          if (editAktiva) await LivingAppsService.updateAktivaErfassungEntry(editAktiva.record_id, fields);
          else {
            const f = { ...fields };
            if (!f.periode_aktiva && periodeUrl) f.periode_aktiva = periodeUrl;
            await LivingAppsService.createAktivaErfassungEntry(f);
          }
          fetchAll();
        }}
        defaultValues={editAktiva ? editAktiva.fields : (periodeUrl ? { periode_aktiva: periodeUrl } : undefined)}
        bilanzperiodeList={bilanzperiode}
        enablePhotoScan={AI_PHOTO_SCAN['AktivaErfassung']}
      />

      <PassivaErfassungDialog
        open={openDialog === 'passiva'}
        onClose={() => { setOpenDialog(null); setEditPassiva(null); }}
        onSubmit={async (fields) => {
          if (editPassiva) await LivingAppsService.updatePassivaErfassungEntry(editPassiva.record_id, fields);
          else {
            const f = { ...fields };
            if (!f.periode_passiva && periodeUrl) f.periode_passiva = periodeUrl;
            await LivingAppsService.createPassivaErfassungEntry(f);
          }
          fetchAll();
        }}
        defaultValues={editPassiva ? editPassiva.fields : (periodeUrl ? { periode_passiva: periodeUrl } : undefined)}
        bilanzperiodeList={bilanzperiode}
        enablePhotoScan={AI_PHOTO_SCAN['PassivaErfassung']}
      />

      <GuvErfassungDialog
        open={openDialog === 'guv'}
        onClose={() => { setOpenDialog(null); setEditGuv(null); }}
        onSubmit={async (fields) => {
          if (editGuv) await LivingAppsService.updateGuvErfassungEntry(editGuv.record_id, fields);
          else {
            const f = { ...fields };
            if (!f.periode_guv && periodeUrl) f.periode_guv = periodeUrl;
            await LivingAppsService.createGuvErfassungEntry(f);
          }
          fetchAll();
        }}
        defaultValues={editGuv ? editGuv.fields : (periodeUrl ? { periode_guv: periodeUrl } : undefined)}
        bilanzperiodeList={bilanzperiode}
        enablePhotoScan={AI_PHOTO_SCAN['GuvErfassung']}
      />

      <AnalysekennzahlenDialog
        open={openDialog === 'kennzahlen'}
        onClose={() => { setOpenDialog(null); setEditKennzahlen(null); }}
        onSubmit={async (fields) => {
          if (editKennzahlen) await LivingAppsService.updateAnalysekennzahlenEntry(editKennzahlen.record_id, fields);
          else {
            const f = { ...fields };
            if (!f.periode_kennzahlen && periodeUrl) f.periode_kennzahlen = periodeUrl;
            await LivingAppsService.createAnalysekennzahlenEntry(f);
          }
          fetchAll();
        }}
        defaultValues={editKennzahlen ? editKennzahlen.fields : (periodeUrl ? { periode_kennzahlen: periodeUrl } : undefined)}
        bilanzperiodeList={bilanzperiode}
        enablePhotoScan={AI_PHOTO_SCAN['Analysekennzahlen']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Eintrag löschen"
        description={`"${deleteTarget?.label}" wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

// Sub-components

function KpiCard({ title, value, icon, color }: { title: string; value: string; icon: React.ReactNode; color: 'blue' | 'green' | 'amber' | 'red' }) {
  const bgMap = { blue: 'bg-primary/8', green: 'bg-emerald-500/8', amber: 'bg-amber-500/8', red: 'bg-destructive/8' };
  return (
    <div className={`rounded-2xl border border-border p-4 overflow-hidden ${bgMap[color]}`}>
      <div className="flex items-center gap-2 mb-1">
        {icon}
        <span className="text-xs text-muted-foreground truncate">{title}</span>
      </div>
      <p className="text-xl font-bold text-foreground truncate">{value}</p>
    </div>
  );
}

function Section({
  title, expanded, onToggle, hasData, actions, children,
}: {
  title: string; expanded: boolean; onToggle: () => void;
  hasData: boolean; actions: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <button
          onClick={onToggle}
          className="flex items-center gap-2 text-sm font-semibold text-foreground hover:text-primary transition-colors min-w-0"
        >
          {expanded ? <IconChevronUp size={16} className="shrink-0" /> : <IconChevronDown size={16} className="shrink-0" />}
          <span className="truncate">{title}</span>
          {!hasData && <Badge variant="outline" className="text-xs shrink-0">Keine Daten</Badge>}
        </button>
        <div className="flex flex-wrap gap-1">{actions}</div>
      </div>
      {expanded && (
        <div className="px-4 pb-4 border-t border-border pt-3">
          {children}
        </div>
      )}
    </div>
  );
}

function BilanzRow({ label, value, bold, indent, total }: { label: string; value: string; bold?: boolean; indent?: boolean; total?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-2 py-0.5 ${total ? 'font-bold text-foreground' : ''}`}>
      <span className={`text-xs min-w-0 truncate ${indent ? 'text-muted-foreground pl-3' : bold ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>{label}</span>
      <span className={`text-xs font-mono shrink-0 tabular-nums ${total ? 'text-foreground' : bold ? 'text-foreground' : 'text-muted-foreground'}`}>{value}</span>
    </div>
  );
}

function KennzahlCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-muted/40 rounded-lg px-3 py-2 flex items-center justify-between gap-2 overflow-hidden">
      <span className="text-xs text-muted-foreground truncate min-w-0">{label}</span>
      <span className="text-sm font-semibold text-foreground shrink-0 tabular-nums">{value}</span>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const [repairing, setRepairing] = useState(false);
  const [repairStatus, setRepairStatus] = useState('');
  const [repairDone, setRepairDone] = useState(false);
  const [repairFailed, setRepairFailed] = useState(false);

  const handleRepair = async () => {
    setRepairing(true);
    setRepairStatus('Reparatur wird gestartet...');
    setRepairFailed(false);

    const errorContext = JSON.stringify({
      type: 'data_loading',
      message: error.message,
      stack: (error.stack ?? '').split('\n').slice(0, 10).join('\n'),
      url: window.location.href,
    });

    try {
      const resp = await fetch(REPAIR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appgroup_id: APPGROUP_ID, error_context: errorContext }),
      });

      if (!resp.ok || !resp.body) {
        setRepairing(false);
        setRepairFailed(true);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data: ')) continue;
          const content = line.slice(6);
          if (content.startsWith('[STATUS]')) {
            setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          }
          if (content.startsWith('[DONE]')) {
            setRepairDone(true);
            setRepairing(false);
          }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) {
            setRepairFailed(true);
          }
        }
      }
    } catch {
      setRepairing(false);
      setRepairFailed(true);
    }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Das Problem wurde behoben. Bitte laden Sie die Seite neu.</p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" />Neu laden
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>Erneut versuchen</Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing
            ? <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
            : <IconTool size={14} className="mr-1" />}
          {repairing ? 'Reparatur läuft...' : 'Dashboard reparieren'}
        </Button>
      </div>
      {repairFailed && <p className="text-sm text-destructive">Automatische Reparatur fehlgeschlagen. Bitte kontaktieren Sie den Support.</p>}
    </div>
  );
}

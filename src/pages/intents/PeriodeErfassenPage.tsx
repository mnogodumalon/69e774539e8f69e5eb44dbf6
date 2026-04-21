import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { IntentWizardShell } from '@/components/IntentWizardShell';
import { EntitySelectStep } from '@/components/EntitySelectStep';
import { BilanzperiodeDialog } from '@/components/dialogs/BilanzperiodeDialog';
import { AktivaErfassungDialog } from '@/components/dialogs/AktivaErfassungDialog';
import { PassivaErfassungDialog } from '@/components/dialogs/PassivaErfassungDialog';
import { GuvErfassungDialog } from '@/components/dialogs/GuvErfassungDialog';
import { StrukturbilanzDialog } from '@/components/dialogs/StrukturbilanzDialog';
import { AnalysekennzahlenDialog } from '@/components/dialogs/AnalysekennzahlenDialog';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { APP_IDS } from '@/types/app';
import type {
  Bilanzperiode,
  AktivaErfassung,
  PassivaErfassung,
  GuvErfassung,
  Strukturbilanz,
  Analysekennzahlen,
} from '@/types/app';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import { Button } from '@/components/ui/button';
import {
  IconCheck,
  IconX,
  IconPlus,
  IconPencil,
  IconChevronRight,
  IconBuilding,
  IconScale,
  IconCash,
  IconChartBar,
} from '@tabler/icons-react';

const WIZARD_STEPS = [
  { label: 'Periode' },
  { label: 'Aktiva' },
  { label: 'Passiva' },
  { label: 'GuV' },
  { label: 'Strukturbilanz' },
  { label: 'Kennzahlen' },
  { label: 'Abschluss' },
];

function formatNumber(value: number | undefined): string {
  if (value === undefined || value === null) return '–';
  return value.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function PeriodeErfassenPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  // ---- All hooks before any early returns ----
  const [currentStep, setCurrentStep] = useState<number>(() => {
    const urlStep = parseInt(searchParams.get('step') ?? '', 10);
    if (urlStep >= 1 && urlStep <= 7) return urlStep;
    return 1;
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const [bilanzperioden, setBilanzperioden] = useState<Bilanzperiode[]>([]);
  const [aktivas, setAktivas] = useState<AktivaErfassung[]>([]);
  const [passivas, setPassivas] = useState<PassivaErfassung[]>([]);
  const [guvs, setGuvs] = useState<GuvErfassung[]>([]);
  const [strukturen, setStrukturen] = useState<Strukturbilanz[]>([]);
  const [kennzahlen, setKennzahlen] = useState<Analysekennzahlen[]>([]);

  const [selectedPeriodeId, setSelectedPeriodeId] = useState<string | null>(
    () => searchParams.get('periodeId')
  );

  // Dialog open states
  const [periodeDialogOpen, setPeriodeDialogOpen] = useState(false);
  const [aktivaDialogOpen, setAktivaDialogOpen] = useState(false);
  const [passivaDialogOpen, setPassivaDialogOpen] = useState(false);
  const [guvDialogOpen, setGuvDialogOpen] = useState(false);
  const [strukturDialogOpen, setStrukturDialogOpen] = useState(false);
  const [kennzahlenDialogOpen, setKennzahlenDialogOpen] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [bp, ak, pa, gu, st, kz] = await Promise.all([
        LivingAppsService.getBilanzperiode(),
        LivingAppsService.getAktivaErfassung(),
        LivingAppsService.getPassivaErfassung(),
        LivingAppsService.getGuvErfassung(),
        LivingAppsService.getStrukturbilanz(),
        LivingAppsService.getAnalysekennzahlen(),
      ]);
      setBilanzperioden(bp);
      setAktivas(ak);
      setPassivas(pa);
      setGuvs(gu);
      setStrukturen(st);
      setKennzahlen(kz);
    } catch (e) {
      setError(e instanceof Error ? e : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Sync step + periodeId to URL params
  useEffect(() => {
    const params: Record<string, string> = {};
    if (currentStep > 1) params.step = String(currentStep);
    if (selectedPeriodeId) params.periodeId = selectedPeriodeId;
    setSearchParams(params, { replace: true });
  }, [currentStep, selectedPeriodeId, setSearchParams]);

  // ---- Derived values ----
  const periodeUrl = selectedPeriodeId
    ? createRecordUrl(APP_IDS.BILANZPERIODE, selectedPeriodeId)
    : null;

  const selectedPeriode = bilanzperioden.find(p => p.record_id === selectedPeriodeId) ?? null;

  const editAktiva = aktivas.find(
    a => a.fields.periode_aktiva?.split('/').pop() === selectedPeriodeId
  ) ?? null;
  const editPassiva = passivas.find(
    p => p.fields.periode_passiva?.split('/').pop() === selectedPeriodeId
  ) ?? null;
  const editGuv = guvs.find(
    g => g.fields.periode_guv?.split('/').pop() === selectedPeriodeId
  ) ?? null;
  const editStruktur = strukturen.find(
    s => s.fields.periode_struktur?.split('/').pop() === selectedPeriodeId
  ) ?? null;
  const editKennzahlen = kennzahlen.find(
    k => k.fields.periode_kennzahlen?.split('/').pop() === selectedPeriodeId
  ) ?? null;

  const hasAktiva = editAktiva !== null;
  const hasPassiva = editPassiva !== null;
  const hasGuv = editGuv !== null;
  const hasStruktur = editStruktur !== null;
  const hasKennzahlen = editKennzahlen !== null;

  // Bilanz-Differenz (Schritt 3)
  const bilanzdifferenz =
    hasAktiva && hasPassiva
      ? (editAktiva!.fields.summe_aktiva ?? 0) - (editPassiva!.fields.summe_passiva ?? 0)
      : null;

  const handleSelectPeriode = (id: string) => {
    setSelectedPeriodeId(id);
    setCurrentStep(2);
  };

  const handleStepChange = (step: number) => {
    // Only allow going to steps <= currentStep (no jumping ahead without completing)
    setCurrentStep(step);
  };

  const goNext = () => setCurrentStep(s => Math.min(s + 1, 7));
  const goBack = () => setCurrentStep(s => Math.max(s - 1, 1));

  const resetWizard = () => {
    setSelectedPeriodeId(null);
    setCurrentStep(1);
  };

  // ---- Step header helper ----
  const PeriodeHeader = () =>
    selectedPeriode ? (
      <div className="flex items-center gap-2 p-3 rounded-xl bg-secondary mb-4 overflow-hidden">
        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
          <IconBuilding size={16} className="text-primary" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">
            {selectedPeriode.fields.unternehmen ?? '–'}
          </p>
          <p className="text-xs text-muted-foreground">
            Geschäftsjahr {selectedPeriode.fields.geschaeftsjahr ?? '–'} ·{' '}
            {selectedPeriode.fields.waehrung?.label ?? '–'}
          </p>
        </div>
        <button
          className="ml-auto text-xs text-muted-foreground hover:text-foreground underline shrink-0"
          onClick={() => setCurrentStep(1)}
        >
          Ändern
        </button>
      </div>
    ) : null;

  // ---- Status badge helper ----
  const StatusBadge = ({ ok, label }: { ok: boolean; label: string }) => (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
        ok
          ? 'bg-green-100 text-green-700'
          : 'bg-muted text-muted-foreground'
      }`}
    >
      {ok ? <IconCheck size={12} stroke={2.5} /> : <IconX size={12} stroke={2.5} />}
      {label}
    </span>
  );

  // ---- Data-step component ----
  interface DataStepProps {
    icon: React.ReactNode;
    title: string;
    description: string;
    hasData: boolean;
    onCapture: () => void;
    onSkip: () => void;
    onBack: () => void;
    feedback?: React.ReactNode;
    dialog: React.ReactNode;
  }

  const DataStep = ({
    icon,
    title,
    description,
    hasData,
    onCapture,
    onSkip,
    onBack,
    feedback,
    dialog,
  }: DataStepProps) => (
    <div className="space-y-4">
      <PeriodeHeader />
      {dialog}
      <div className="rounded-2xl border bg-card p-6 space-y-4 overflow-hidden">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            {icon}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-foreground">{title}</h3>
              <StatusBadge ok={hasData} label={hasData ? 'Erfasst' : 'Ausstehend'} />
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">{description}</p>
          </div>
        </div>

        {feedback && (
          <div className="rounded-xl bg-secondary p-3 text-sm">{feedback}</div>
        )}

        <div className="flex flex-wrap gap-2 pt-2">
          <Button onClick={onCapture} className="gap-1.5">
            {hasData ? (
              <>
                <IconPencil size={15} />
                Bearbeiten
              </>
            ) : (
              <>
                <IconPlus size={15} />
                {title} erfassen
              </>
            )}
          </Button>
          <Button variant="outline" onClick={onSkip} className="gap-1.5">
            Überspringen
            <IconChevronRight size={15} />
          </Button>
        </div>
      </div>

      <div className="flex justify-between pt-2">
        <Button variant="ghost" size="sm" onClick={onBack}>
          Zurück
        </Button>
      </div>
    </div>
  );

  // ---- Summary item helper ----
  const SummaryRow = ({
    icon,
    label,
    ok,
  }: {
    icon: React.ReactNode;
    label: string;
    ok: boolean;
  }) => (
    <div className="flex items-center gap-3 py-2">
      <div
        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
          ok ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
        }`}
      >
        {ok ? <IconCheck size={16} stroke={2.5} /> : <IconX size={16} stroke={2.5} />}
      </div>
      <div className="flex items-center gap-2 min-w-0">
        <span className="shrink-0 text-muted-foreground">{icon}</span>
        <span className="text-sm font-medium truncate">{label}</span>
      </div>
      <span
        className={`ml-auto text-xs font-medium shrink-0 ${
          ok ? 'text-green-600' : 'text-red-500'
        }`}
      >
        {ok ? 'Vorhanden' : 'Fehlt'}
      </span>
    </div>
  );

  // ---- Render ----
  return (
    <IntentWizardShell
      title="Bilanzperiode erfassen"
      subtitle="Schritt-für-Schritt alle Bilanzdaten einer Periode erfassen"
      steps={WIZARD_STEPS}
      currentStep={currentStep}
      onStepChange={handleStepChange}
      loading={loading}
      error={error}
      onRetry={fetchData}
    >
      {/* ===== SCHRITT 1: Periode wählen ===== */}
      {currentStep === 1 && (
        <EntitySelectStep
          items={bilanzperioden.map(p => ({
            id: p.record_id,
            title: p.fields.unternehmen ?? '–',
            subtitle: `Geschäftsjahr ${p.fields.geschaeftsjahr ?? '–'}`,
            status: p.fields.waehrung
              ? { key: p.fields.waehrung.key, label: p.fields.waehrung.label }
              : undefined,
            icon: <IconBuilding size={20} className="text-primary" />,
          }))}
          onSelect={handleSelectPeriode}
          searchPlaceholder="Unternehmen oder Jahr suchen..."
          emptyIcon={<IconBuilding size={32} />}
          emptyText="Noch keine Bilanzperioden vorhanden."
          createLabel="Neue Periode anlegen"
          onCreateNew={() => setPeriodeDialogOpen(true)}
          createDialog={
            <BilanzperiodeDialog
              open={periodeDialogOpen}
              onClose={() => setPeriodeDialogOpen(false)}
              onSubmit={async fields => {
                const result = await LivingAppsService.createBilanzperiodeEntry(fields);
                await fetchData();
                // Auto-select the new record if we can extract its id
                const newId =
                  result && typeof result === 'object' && 'record_id' in result
                    ? (result as { record_id: string }).record_id
                    : null;
                if (newId) {
                  setSelectedPeriodeId(newId);
                  setCurrentStep(2);
                }
                setPeriodeDialogOpen(false);
              }}
              enablePhotoScan={AI_PHOTO_SCAN['Bilanzperiode']}
            />
          }
        />
      )}

      {/* ===== SCHRITT 2: Aktiva ===== */}
      {currentStep === 2 && periodeUrl && (
        <DataStep
          icon={<IconScale size={18} className="text-primary" />}
          title="Aktiva"
          description="Anlagevermögen, Umlaufvermögen und weitere Aktivpositionen der Bilanz erfassen."
          hasData={hasAktiva}
          onCapture={() => setAktivaDialogOpen(true)}
          onSkip={goNext}
          onBack={goBack}
          dialog={
            <AktivaErfassungDialog
              open={aktivaDialogOpen}
              onClose={() => setAktivaDialogOpen(false)}
              onSubmit={async fields => {
                await LivingAppsService.createAktivaErfassungEntry(fields);
                await fetchData();
                setAktivaDialogOpen(false);
                goNext();
              }}
              defaultValues={{ periode_aktiva: periodeUrl, ...(editAktiva?.fields ?? {}) }}
              bilanzperiodeList={bilanzperioden}
              enablePhotoScan={AI_PHOTO_SCAN['AktivaErfassung']}
            />
          }
        />
      )}

      {/* ===== SCHRITT 3: Passiva ===== */}
      {currentStep === 3 && periodeUrl && (
        <DataStep
          icon={<IconScale size={18} className="text-primary" />}
          title="Passiva"
          description="Eigenkapital, Rückstellungen, Verbindlichkeiten und weitere Passivpositionen erfassen."
          hasData={hasPassiva}
          onCapture={() => setPassivaDialogOpen(true)}
          onSkip={goNext}
          onBack={goBack}
          feedback={
            bilanzdifferenz !== null ? (
              <div className="flex items-center gap-2">
                {Math.abs(bilanzdifferenz) < 1 ? (
                  <span className="inline-flex items-center gap-1 text-green-700 font-medium">
                    <IconCheck size={14} stroke={2.5} />
                    Bilanz ausgeglichen
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                    <IconX size={14} stroke={2.5} />
                    Differenz: {formatNumber(Math.abs(bilanzdifferenz))} (Aktiva{' '}
                    {bilanzdifferenz > 0 ? '>' : '<'} Passiva)
                  </span>
                )}
                <span className="text-muted-foreground ml-auto">
                  Aktiva: {formatNumber(editAktiva?.fields.summe_aktiva)} · Passiva:{' '}
                  {formatNumber(editPassiva?.fields.summe_passiva)}
                </span>
              </div>
            ) : null
          }
          dialog={
            <PassivaErfassungDialog
              open={passivaDialogOpen}
              onClose={() => setPassivaDialogOpen(false)}
              onSubmit={async fields => {
                await LivingAppsService.createPassivaErfassungEntry(fields);
                await fetchData();
                setPassivaDialogOpen(false);
                goNext();
              }}
              defaultValues={{ periode_passiva: periodeUrl, ...(editPassiva?.fields ?? {}) }}
              bilanzperiodeList={bilanzperioden}
              enablePhotoScan={AI_PHOTO_SCAN['PassivaErfassung']}
            />
          }
        />
      )}

      {/* ===== SCHRITT 4: GuV ===== */}
      {currentStep === 4 && periodeUrl && (
        <DataStep
          icon={<IconCash size={18} className="text-primary" />}
          title="Gewinn- und Verlustrechnung"
          description="Umsatzerlöse, Aufwendungen, Erträge und den Jahresüberschuss erfassen."
          hasData={hasGuv}
          onCapture={() => setGuvDialogOpen(true)}
          onSkip={goNext}
          onBack={goBack}
          feedback={
            hasGuv && editGuv?.fields.jahresueberschuss !== undefined ? (
              <div className="flex items-center gap-2">
                <IconCash size={14} className="text-primary" />
                <span className="text-sm">
                  Jahresüberschuss:{' '}
                  <span
                    className={`font-semibold ${
                      (editGuv.fields.jahresueberschuss ?? 0) >= 0
                        ? 'text-green-700'
                        : 'text-red-600'
                    }`}
                  >
                    {formatNumber(editGuv.fields.jahresueberschuss)}
                  </span>
                </span>
              </div>
            ) : null
          }
          dialog={
            <GuvErfassungDialog
              open={guvDialogOpen}
              onClose={() => setGuvDialogOpen(false)}
              onSubmit={async fields => {
                await LivingAppsService.createGuvErfassungEntry(fields);
                await fetchData();
                setGuvDialogOpen(false);
                goNext();
              }}
              defaultValues={{ periode_guv: periodeUrl, ...(editGuv?.fields ?? {}) }}
              bilanzperiodeList={bilanzperioden}
              enablePhotoScan={AI_PHOTO_SCAN['GuvErfassung']}
            />
          }
        />
      )}

      {/* ===== SCHRITT 5: Strukturbilanz ===== */}
      {currentStep === 5 && periodeUrl && (
        <DataStep
          icon={<IconChartBar size={18} className="text-primary" />}
          title="Strukturbilanz"
          description="Bereinigte Bilanzpositionen für die Strukturanalyse erfassen."
          hasData={hasStruktur}
          onCapture={() => setStrukturDialogOpen(true)}
          onSkip={goNext}
          onBack={goBack}
          dialog={
            <StrukturbilanzDialog
              open={strukturDialogOpen}
              onClose={() => setStrukturDialogOpen(false)}
              onSubmit={async fields => {
                await LivingAppsService.createStrukturbilanzEntry(fields);
                await fetchData();
                setStrukturDialogOpen(false);
                goNext();
              }}
              defaultValues={{ periode_struktur: periodeUrl, ...(editStruktur?.fields ?? {}) }}
              bilanzperiodeList={bilanzperioden}
              enablePhotoScan={AI_PHOTO_SCAN['Strukturbilanz']}
            />
          }
        />
      )}

      {/* ===== SCHRITT 6: Analysekennzahlen ===== */}
      {currentStep === 6 && periodeUrl && (
        <DataStep
          icon={<IconChartBar size={18} className="text-primary" />}
          title="Analysekennzahlen"
          description="Rentabilität, Liquidität, Kapitalstruktur und weitere Kennzahlen erfassen."
          hasData={hasKennzahlen}
          onCapture={() => setKennzahlenDialogOpen(true)}
          onSkip={goNext}
          onBack={goBack}
          dialog={
            <AnalysekennzahlenDialog
              open={kennzahlenDialogOpen}
              onClose={() => setKennzahlenDialogOpen(false)}
              onSubmit={async fields => {
                await LivingAppsService.createAnalysekennzahlenEntry(fields);
                await fetchData();
                setKennzahlenDialogOpen(false);
                goNext();
              }}
              defaultValues={{ periode_kennzahlen: periodeUrl, ...(editKennzahlen?.fields ?? {}) }}
              bilanzperiodeList={bilanzperioden}
              enablePhotoScan={AI_PHOTO_SCAN['Analysekennzahlen']}
            />
          }
        />
      )}

      {/* ===== SCHRITT 7: Abschluss ===== */}
      {currentStep === 7 && (
        <div className="space-y-6">
          {/* Zusammenfassung */}
          <div className="rounded-2xl border bg-card overflow-hidden">
            <div className="px-6 pt-5 pb-3 border-b">
              <h3 className="font-semibold text-foreground">Erfassung abgeschlossen</h3>
              {selectedPeriode && (
                <p className="text-sm text-muted-foreground mt-0.5">
                  {selectedPeriode.fields.unternehmen ?? '–'} · Geschäftsjahr{' '}
                  {selectedPeriode.fields.geschaeftsjahr ?? '–'}
                </p>
              )}
            </div>

            <div className="px-6 divide-y">
              <SummaryRow
                icon={<IconScale size={15} />}
                label="Aktiva"
                ok={hasAktiva}
              />
              <SummaryRow
                icon={<IconScale size={15} />}
                label="Passiva"
                ok={hasPassiva}
              />
              <SummaryRow
                icon={<IconCash size={15} />}
                label="Gewinn- und Verlustrechnung"
                ok={hasGuv}
              />
              <SummaryRow
                icon={<IconChartBar size={15} />}
                label="Strukturbilanz"
                ok={hasStruktur}
              />
              <SummaryRow
                icon={<IconChartBar size={15} />}
                label="Analysekennzahlen"
                ok={hasKennzahlen}
              />
            </div>
          </div>

          {/* Kennzahlen-Übersicht */}
          {(hasAktiva || hasPassiva || hasGuv || hasKennzahlen) && (
            <div className="rounded-2xl border bg-card overflow-hidden">
              <div className="px-6 pt-5 pb-3 border-b">
                <h3 className="font-semibold text-foreground">Wichtige Kennzahlen</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-border">
                {hasAktiva && (
                  <div className="bg-card px-6 py-4">
                    <p className="text-xs text-muted-foreground">Bilanzsumme (Aktiva)</p>
                    <p className="text-lg font-semibold text-foreground mt-0.5">
                      {formatNumber(editAktiva?.fields.summe_aktiva)}
                    </p>
                  </div>
                )}
                {hasPassiva && (
                  <div className="bg-card px-6 py-4">
                    <p className="text-xs text-muted-foreground">Eigenkapital</p>
                    <p className="text-lg font-semibold text-foreground mt-0.5">
                      {formatNumber(editPassiva?.fields.summe_eigenkapital)}
                    </p>
                  </div>
                )}
                {hasGuv && (
                  <div className="bg-card px-6 py-4">
                    <p className="text-xs text-muted-foreground">Jahresüberschuss</p>
                    <p
                      className={`text-lg font-semibold mt-0.5 ${
                        (editGuv?.fields.jahresueberschuss ?? 0) >= 0
                          ? 'text-green-700'
                          : 'text-red-600'
                      }`}
                    >
                      {formatNumber(editGuv?.fields.jahresueberschuss)}
                    </p>
                  </div>
                )}
                {hasKennzahlen && editKennzahlen?.fields.eigenkapitalquote !== undefined && (
                  <div className="bg-card px-6 py-4">
                    <p className="text-xs text-muted-foreground">Eigenkapitalquote</p>
                    <p className="text-lg font-semibold text-foreground mt-0.5">
                      {formatNumber(editKennzahlen.fields.eigenkapitalquote)} %
                    </p>
                  </div>
                )}
                {hasAktiva && hasPassiva && bilanzdifferenz !== null && (
                  <div className="bg-card px-6 py-4 sm:col-span-2">
                    <p className="text-xs text-muted-foreground">Bilanzabgleich</p>
                    <p
                      className={`text-base font-semibold mt-0.5 flex items-center gap-1 ${
                        Math.abs(bilanzdifferenz) < 1 ? 'text-green-700' : 'text-amber-700'
                      }`}
                    >
                      {Math.abs(bilanzdifferenz) < 1 ? (
                        <>
                          <IconCheck size={16} stroke={2.5} />
                          Bilanz ausgeglichen
                        </>
                      ) : (
                        <>
                          <IconX size={16} stroke={2.5} />
                          Differenz: {formatNumber(Math.abs(bilanzdifferenz))}
                        </>
                      )}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Aktionsbuttons */}
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => navigate('/')} variant="default" className="gap-1.5">
              <IconCheck size={15} />
              Zum Dashboard
            </Button>
            <Button
              variant="outline"
              onClick={resetWizard}
              className="gap-1.5"
            >
              <IconPlus size={15} />
              Weitere Periode erfassen
            </Button>
          </div>
        </div>
      )}
    </IntentWizardShell>
  );
}

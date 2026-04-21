import { useState, useEffect, useRef, useCallback } from 'react';
import type { Analysekennzahlen, Bilanzperiode } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId, createRecordUrl, cleanFieldsForApi, getUserProfile } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { IconArrowBigDownLinesFilled, IconCamera, IconCircleCheck, IconClipboard, IconFileText, IconLoader2, IconPhotoPlus, IconSparkles, IconUpload, IconX } from '@tabler/icons-react';
import { fileToDataUri, extractFromInput, extractPhotoMeta, reverseGeocode } from '@/lib/ai';

interface AnalysekennzahlenDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (fields: Analysekennzahlen['fields']) => Promise<void>;
  defaultValues?: Analysekennzahlen['fields'];
  bilanzperiodeList: Bilanzperiode[];
  enablePhotoScan?: boolean;
  enablePhotoLocation?: boolean;
}

export function AnalysekennzahlenDialog({ open, onClose, onSubmit, defaultValues, bilanzperiodeList, enablePhotoScan = true, enablePhotoLocation = true }: AnalysekennzahlenDialogProps) {
  const [fields, setFields] = useState<Partial<Analysekennzahlen['fields']>>({});
  const [saving, setSaving] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [usePersonalInfo, setUsePersonalInfo] = useState(() => {
    try { return localStorage.getItem('ai-use-personal-info') === 'true'; } catch { return false; }
  });
  const [showProfileInfo, setShowProfileInfo] = useState(false);
  const [profileData, setProfileData] = useState<Record<string, unknown> | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [aiText, setAiText] = useState('');

  useEffect(() => {
    if (open) {
      setFields(defaultValues ?? {});
      setPreview(null);
      setScanSuccess(false);
      setAiText('');
    }
  }, [open, defaultValues]);
  useEffect(() => {
    try { localStorage.setItem('ai-use-personal-info', String(usePersonalInfo)); } catch {}
  }, [usePersonalInfo]);
  async function handleShowProfileInfo() {
    if (showProfileInfo) { setShowProfileInfo(false); return; }
    setProfileLoading(true);
    try {
      const p = await getUserProfile();
      setProfileData(p);
    } catch {
      setProfileData(null);
    } finally {
      setProfileLoading(false);
      setShowProfileInfo(true);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const clean = cleanFieldsForApi({ ...fields }, 'analysekennzahlen');
      await onSubmit(clean as Analysekennzahlen['fields']);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handleAiExtract(file?: File) {
    if (!file && !aiText.trim()) return;
    setScanning(true);
    setScanSuccess(false);
    try {
      let uri: string | undefined;
      let gps: { latitude: number; longitude: number } | null = null;
      let geoAddr = '';
      const parts: string[] = [];
      if (file) {
        const [dataUri, meta] = await Promise.all([fileToDataUri(file), extractPhotoMeta(file)]);
        uri = dataUri;
        if (file.type.startsWith('image/')) setPreview(uri);
        gps = enablePhotoLocation ? meta?.gps ?? null : null;
        if (gps) {
          geoAddr = await reverseGeocode(gps.latitude, gps.longitude);
          parts.push(`Location coordinates: ${gps.latitude}, ${gps.longitude}`);
          if (geoAddr) parts.push(`Reverse-geocoded address: ${geoAddr}`);
        }
        if (meta?.dateTime) {
          parts.push(`Date taken: ${meta.dateTime.replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3')}`);
        }
      }
      const contextParts: string[] = [];
      if (parts.length) {
        contextParts.push(`<photo-metadata>\nThe following metadata was extracted from the photo\'s EXIF data:\n${parts.join('\n')}\n</photo-metadata>`);
      }
      contextParts.push(`<available-records field="periode_kennzahlen" entity="Bilanzperiode">\n${JSON.stringify(bilanzperiodeList.map(r => ({ record_id: r.record_id, ...r.fields })), null, 2)}\n</available-records>`);
      if (usePersonalInfo) {
        try {
          const profile = await getUserProfile();
          contextParts.push(`<user-profile>\nThe following is the logged-in user\'s personal information. Use this to pre-fill relevant fields like name, email, address, company etc. when appropriate:\n${JSON.stringify(profile, null, 2)}\n</user-profile>`);
        } catch (err) {
          console.warn('Failed to fetch user profile:', err);
        }
      }
      const photoContext = contextParts.length ? contextParts.join('\n') : undefined;
      const schema = `{\n  "periode_kennzahlen": string | null, // Display name from Bilanzperiode (see <available-records>)\n  "anlagevermoegensintensitaet": number | null, // 1. Anlagevermögensintensität\n  "umlaufvermoegensintensitaet": number | null, // 2. Umlaufvermögensintensität\n  "vermoegensstruktur": number | null, // 3. Vermögensstruktur\n  "intensitaet_av_vorraete": number | null, // 4. Intensität von AV und Vorräten\n  "vorratsquote_rhb": number | null, // 5. Vorratsquote für Roh-, Hilfs- und Betriebsstoffe\n  "vorratsquote_erzeugnisse": number | null, // 6. Vorratsquote für fertige und unfertige Erzeugnisse\n  "umschlaghaeufigkeit_gesamtkapital": number | null, // 7. Umschlaghäufigkeit des Gesamtkapitals\n  "bindungsdauer_gesamtkapital": number | null, // 8. Bindungsdauer des Gesamtkapitals (Tage)\n  "reichweite_erzeugnisse": number | null, // 9. Reichweite der Erzeugnisse\n  "umschlagshaeufigkeit_rhb": number | null, // 10. Umschlagshäufigkeit der RHB\n  "lagerdauer_rhb": number | null, // 11. Lagerdauer der RHB (Tage)\n  "umschlagshaeufigkeit_erzeugnisse": number | null, // 12. Umschlagshäufigkeit der Erzeugnisse\n  "debitorenumschlag": number | null, // 13. Debitorenumschlag\n  "kundenziel": number | null, // 14. Kundenziel (Tage)\n  "eigenkapitalquote": number | null, // 1. Eigenkapitalquote\n  "fremdkapitalquote": number | null, // 2. Fremdkapitalquote\n  "verschuldungsgrad": number | null, // 3. Verschuldungsgrad\n  "kreditorenumschlag": number | null, // 4. Kreditorenumschlag\n  "lieferantenziel": number | null, // 5. Lieferantenziel (Tage)\n  "goldene_bilanzregel_ies": number | null, // 1. Goldene Bilanzregel i.e.S.\n  "goldene_bilanzregel_iws": number | null, // 2. Goldene Bilanzregel i.w.S.\n  "anlagedeckungsgrad_3": number | null, // 3. Anlagedeckungsgrad 3\n  "deckungsgrad_geb_vermoegen": number | null, // 4. Deckungsgrad des gebundenen Vermögens\n  "liquiditaet_1_grad": number | null, // 5. Liquidität 1. Grades\n  "liquiditaet_2_grad": number | null, // 6. Liquidität 2. Grades\n  "liquiditaet_3_grad": number | null, // 7. Liquidität 3. Grades\n  "working_capital": number | null, // 8. Working Capital\n  "jahresueberschuss_cf": number | null, // 1. Jahresüberschuss / -fehlbetrag\n  "abschreibungen_cf": number | null, // 2. Abschreibungen\n  "zuschreibungen_cf": number | null, // 3. Zuschreibungen\n  "veraenderung_pensionsrueckst": number | null, // 4. Veränderung der Rückstellungen für Pensionen\n  "veraenderung_langfr_rueckst": number | null, // 5. Veränderung anderer langfristiger Rückstellungen\n  "veraenderung_sonderposten": number | null, // 6. Veränderung der Sonderposten mit Rücklageanteil\n  "nicht_zahlungswirksame_ertraege": number | null, // 7. Andere nicht zahlungswirksame Erträge\n  "nicht_zahlungswirksame_aufwend": number | null, // 8. Andere nicht zahlungswirksame Aufwendungen\n  "cashflow": number | null, // Cash-Flow\n  "cashflow_umsatzrate": number | null, // Cash-Flow-Umsatzrate\n  "dynamischer_verschuldungsgrad": number | null, // Dynamischer Verschuldungsgrad\n  "eigenkapitalrentabilitaet": number | null, // 1. Eigenkapitalrentabilität\n  "gesamtkapitalrentabilitaet": number | null, // 2. Gesamtkapitalrentabilität\n  "umsatzrentabilitaet": number | null, // 3. Umsatzrentabilität\n  "cashflow_ek_rentabilitaet": number | null, // 4. Cash-Flow Eigenkapitalrentabilität\n  "cashflow_umsatzrentabilitaet": number | null, // 5. Cash-Flow Umsatzrentabilität\n  "personalintensitaet": number | null, // 1. Personalintensität\n  "materialintensitaet": number | null, // 2. Materialintensität\n}`;
      const raw = await extractFromInput<Record<string, unknown>>(schema, {
        dataUri: uri,
        userText: aiText.trim() || undefined,
        photoContext,
        intent: DIALOG_INTENT,
      });
      setFields(prev => {
        const merged = { ...prev } as Record<string, unknown>;
        function matchName(name: string, candidates: string[]): boolean {
          const n = name.toLowerCase().trim();
          return candidates.some(c => c.toLowerCase().includes(n) || n.includes(c.toLowerCase()));
        }
        const applookupKeys = new Set<string>(["periode_kennzahlen"]);
        for (const [k, v] of Object.entries(raw)) {
          if (applookupKeys.has(k)) continue;
          if (v != null) merged[k] = v;
        }
        const periode_kennzahlenName = raw['periode_kennzahlen'] as string | null;
        if (periode_kennzahlenName) {
          const periode_kennzahlenMatch = bilanzperiodeList.find(r => matchName(periode_kennzahlenName!, [String(r.fields.unternehmen ?? '')]));
          if (periode_kennzahlenMatch) merged['periode_kennzahlen'] = createRecordUrl(APP_IDS.BILANZPERIODE, periode_kennzahlenMatch.record_id);
        }
        return merged as Partial<Analysekennzahlen['fields']>;
      });
      setAiText('');
      setScanSuccess(true);
      setTimeout(() => setScanSuccess(false), 3000);
    } catch (err) {
      console.error('Scan fehlgeschlagen:', err);
      alert(err instanceof Error ? err.message : String(err));
    } finally {
      setScanning(false);
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) handleAiExtract(f);
    e.target.value = '';
  }

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && (file.type.startsWith('image/') || file.type === 'application/pdf')) {
      handleAiExtract(file);
    }
  }, []);

  const DIALOG_INTENT = defaultValues ? 'Analysekennzahlen bearbeiten' : 'Analysekennzahlen hinzufügen';

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{DIALOG_INTENT}</DialogTitle>
        </DialogHeader>

        {enablePhotoScan && (
          <div className="rounded-lg border bg-muted/30 p-4 space-y-3">
            <div>
              <div className="flex items-center gap-1.5 font-medium">
                <IconSparkles className="h-4 w-4 text-primary" />
                KI-Assistent
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">Versteht Fotos, Dokumente und Text und füllt alles für dich aus</p>
            </div>
            <div className="flex items-start gap-2 pl-0.5">
              <Checkbox
                id="ai-use-personal-info"
                checked={usePersonalInfo}
                onCheckedChange={(v) => setUsePersonalInfo(!!v)}
                className="mt-0.5"
              />
              <span className="text-xs text-muted-foreground leading-snug">
                <Label htmlFor="ai-use-personal-info" className="text-xs font-normal text-muted-foreground cursor-pointer inline">
                  KI-Assistent darf zusätzlich Informationen zu meiner Person verwenden
                </Label>
                {' '}
                <button type="button" onClick={handleShowProfileInfo} className="text-xs text-primary hover:underline whitespace-nowrap">
                  {profileLoading ? 'Lade...' : '(mehr Infos)'}
                </button>
              </span>
            </div>
            {showProfileInfo && (
              <div className="rounded-md border bg-muted/50 p-2 text-xs max-h-40 overflow-y-auto">
                <p className="font-medium mb-1">Folgende Infos über dich können von der KI genutzt werden:</p>
                {profileData ? Object.values(profileData).map((v, i) => (
                  <span key={i}>{i > 0 && ", "}{typeof v === "object" ? JSON.stringify(v) : String(v)}</span>
                )) : (
                  <span className="text-muted-foreground">Profil konnte nicht geladen werden</span>
                )}
              </div>
            )}

            <input ref={fileInputRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={handleFileSelect} />
            <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileSelect} />

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => !scanning && fileInputRef.current?.click()}
              className={`
                relative rounded-xl border-2 border-dashed transition-all duration-200 cursor-pointer
                ${scanning
                  ? 'border-primary/40 bg-primary/5'
                  : scanSuccess
                    ? 'border-green-500/40 bg-green-50/50 dark:bg-green-950/20'
                    : dragOver
                      ? 'border-primary bg-primary/10 scale-[1.01]'
                      : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50'
                }
              `}
            >
              {scanning ? (
                <div className="flex flex-col items-center justify-center py-8 gap-3">
                  <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                    <IconLoader2 className="h-7 w-7 text-primary animate-spin" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium">KI analysiert...</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Felder werden automatisch ausgefüllt</p>
                  </div>
                </div>
              ) : scanSuccess ? (
                <div className="flex flex-col items-center justify-center py-8 gap-3">
                  <div className="h-14 w-14 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                    <IconCircleCheck className="h-7 w-7 text-green-600 dark:text-green-400" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-green-700 dark:text-green-400">Felder ausgefüllt!</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Prüfe die Werte und passe sie ggf. an</p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 gap-3">
                  <div className="h-14 w-14 rounded-full bg-primary/8 flex items-center justify-center">
                    <IconPhotoPlus className="h-7 w-7 text-primary/70" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium">Foto oder Dokument hierher ziehen oder auswählen</p>
                  </div>
                </div>
              )}

              {preview && !scanning && (
                <div className="absolute top-2 right-2">
                  <div className="relative group">
                    <img src={preview} alt="" className="h-10 w-10 rounded-md object-cover border shadow-sm" />
                    <button
                      type="button"
                      onClick={e => { e.stopPropagation(); setPreview(null); }}
                      className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-muted-foreground/80 text-white flex items-center justify-center"
                    >
                      <IconX className="h-2.5 w-2.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <Button type="button" variant="outline" size="sm" className="h-10 text-xs" disabled={scanning}
                onClick={e => { e.stopPropagation(); cameraInputRef.current?.click(); }}>
                <IconCamera className="h-3.5 w-3.5 mr-1" />Kamera
              </Button>
              <Button type="button" variant="outline" size="sm" className="h-10 text-xs" disabled={scanning}
                onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}>
                <IconUpload className="h-3.5 w-3.5 mr-1" />Foto wählen
              </Button>
              <Button type="button" variant="outline" size="sm" className="h-10 text-xs" disabled={scanning}
                onClick={e => {
                  e.stopPropagation();
                  if (fileInputRef.current) {
                    fileInputRef.current.accept = 'application/pdf,.pdf';
                    fileInputRef.current.click();
                    setTimeout(() => { if (fileInputRef.current) fileInputRef.current.accept = 'image/*,application/pdf'; }, 100);
                  }
                }}>
                <IconFileText className="h-3.5 w-3.5 mr-1" />Dokument
              </Button>
            </div>

            <div className="relative">
              <Textarea
                placeholder="Text eingeben oder einfügen, z.B. Notizen, E-Mails, Beschreibungen..."
                value={aiText}
                onChange={e => {
                  setAiText(e.target.value);
                  const el = e.target;
                  el.style.height = 'auto';
                  el.style.height = Math.min(Math.max(el.scrollHeight, 56), 96) + 'px';
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && aiText.trim() && !scanning) {
                    e.preventDefault();
                    handleAiExtract();
                  }
                }}
                disabled={scanning}
                rows={2}
                className="pr-12 resize-none text-sm overflow-y-auto"
              />
              <button
                type="button"
                className="absolute right-2 top-2 h-8 w-8 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                disabled={scanning}
                onClick={async () => {
                  try {
                    const text = await navigator.clipboard.readText();
                    if (text) setAiText(prev => prev ? prev + '\n' + text : text);
                  } catch {}
                }}
                title="Paste"
              >
                <IconClipboard className="h-4 w-4" />
              </button>
            </div>
            {aiText.trim() && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full h-9 text-xs"
                disabled={scanning}
                onClick={() => handleAiExtract()}
              >
                <IconSparkles className="h-3.5 w-3.5 mr-1.5" />Analysieren
              </Button>
            )}
            <div className="flex justify-center pt-1">
              <IconArrowBigDownLinesFilled className="h-8 w-8 text-muted-foreground/30" />
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="periode_kennzahlen">Bilanzperiode</Label>
            <Select
              value={extractRecordId(fields.periode_kennzahlen) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, periode_kennzahlen: v === 'none' ? undefined : createRecordUrl(APP_IDS.BILANZPERIODE, v) }))}
            >
              <SelectTrigger id="periode_kennzahlen"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                {bilanzperiodeList.map(r => (
                  <SelectItem key={r.record_id} value={r.record_id}>
                    {r.fields.unternehmen ?? r.record_id}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="anlagevermoegensintensitaet">1. Anlagevermögensintensität</Label>
            <Input
              id="anlagevermoegensintensitaet"
              type="number"
              value={fields.anlagevermoegensintensitaet ?? ''}
              onChange={e => setFields(f => ({ ...f, anlagevermoegensintensitaet: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="umlaufvermoegensintensitaet">2. Umlaufvermögensintensität</Label>
            <Input
              id="umlaufvermoegensintensitaet"
              type="number"
              value={fields.umlaufvermoegensintensitaet ?? ''}
              onChange={e => setFields(f => ({ ...f, umlaufvermoegensintensitaet: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="vermoegensstruktur">3. Vermögensstruktur</Label>
            <Input
              id="vermoegensstruktur"
              type="number"
              value={fields.vermoegensstruktur ?? ''}
              onChange={e => setFields(f => ({ ...f, vermoegensstruktur: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="intensitaet_av_vorraete">4. Intensität von AV und Vorräten</Label>
            <Input
              id="intensitaet_av_vorraete"
              type="number"
              value={fields.intensitaet_av_vorraete ?? ''}
              onChange={e => setFields(f => ({ ...f, intensitaet_av_vorraete: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="vorratsquote_rhb">5. Vorratsquote für Roh-, Hilfs- und Betriebsstoffe</Label>
            <Input
              id="vorratsquote_rhb"
              type="number"
              value={fields.vorratsquote_rhb ?? ''}
              onChange={e => setFields(f => ({ ...f, vorratsquote_rhb: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="vorratsquote_erzeugnisse">6. Vorratsquote für fertige und unfertige Erzeugnisse</Label>
            <Input
              id="vorratsquote_erzeugnisse"
              type="number"
              value={fields.vorratsquote_erzeugnisse ?? ''}
              onChange={e => setFields(f => ({ ...f, vorratsquote_erzeugnisse: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="umschlaghaeufigkeit_gesamtkapital">7. Umschlaghäufigkeit des Gesamtkapitals</Label>
            <Input
              id="umschlaghaeufigkeit_gesamtkapital"
              type="number"
              value={fields.umschlaghaeufigkeit_gesamtkapital ?? ''}
              onChange={e => setFields(f => ({ ...f, umschlaghaeufigkeit_gesamtkapital: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bindungsdauer_gesamtkapital">8. Bindungsdauer des Gesamtkapitals (Tage)</Label>
            <Input
              id="bindungsdauer_gesamtkapital"
              type="number"
              value={fields.bindungsdauer_gesamtkapital ?? ''}
              onChange={e => setFields(f => ({ ...f, bindungsdauer_gesamtkapital: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reichweite_erzeugnisse">9. Reichweite der Erzeugnisse</Label>
            <Input
              id="reichweite_erzeugnisse"
              type="number"
              value={fields.reichweite_erzeugnisse ?? ''}
              onChange={e => setFields(f => ({ ...f, reichweite_erzeugnisse: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="umschlagshaeufigkeit_rhb">10. Umschlagshäufigkeit der RHB</Label>
            <Input
              id="umschlagshaeufigkeit_rhb"
              type="number"
              value={fields.umschlagshaeufigkeit_rhb ?? ''}
              onChange={e => setFields(f => ({ ...f, umschlagshaeufigkeit_rhb: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lagerdauer_rhb">11. Lagerdauer der RHB (Tage)</Label>
            <Input
              id="lagerdauer_rhb"
              type="number"
              value={fields.lagerdauer_rhb ?? ''}
              onChange={e => setFields(f => ({ ...f, lagerdauer_rhb: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="umschlagshaeufigkeit_erzeugnisse">12. Umschlagshäufigkeit der Erzeugnisse</Label>
            <Input
              id="umschlagshaeufigkeit_erzeugnisse"
              type="number"
              value={fields.umschlagshaeufigkeit_erzeugnisse ?? ''}
              onChange={e => setFields(f => ({ ...f, umschlagshaeufigkeit_erzeugnisse: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="debitorenumschlag">13. Debitorenumschlag</Label>
            <Input
              id="debitorenumschlag"
              type="number"
              value={fields.debitorenumschlag ?? ''}
              onChange={e => setFields(f => ({ ...f, debitorenumschlag: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kundenziel">14. Kundenziel (Tage)</Label>
            <Input
              id="kundenziel"
              type="number"
              value={fields.kundenziel ?? ''}
              onChange={e => setFields(f => ({ ...f, kundenziel: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="eigenkapitalquote">1. Eigenkapitalquote</Label>
            <Input
              id="eigenkapitalquote"
              type="number"
              value={fields.eigenkapitalquote ?? ''}
              onChange={e => setFields(f => ({ ...f, eigenkapitalquote: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fremdkapitalquote">2. Fremdkapitalquote</Label>
            <Input
              id="fremdkapitalquote"
              type="number"
              value={fields.fremdkapitalquote ?? ''}
              onChange={e => setFields(f => ({ ...f, fremdkapitalquote: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="verschuldungsgrad">3. Verschuldungsgrad</Label>
            <Input
              id="verschuldungsgrad"
              type="number"
              value={fields.verschuldungsgrad ?? ''}
              onChange={e => setFields(f => ({ ...f, verschuldungsgrad: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kreditorenumschlag">4. Kreditorenumschlag</Label>
            <Input
              id="kreditorenumschlag"
              type="number"
              value={fields.kreditorenumschlag ?? ''}
              onChange={e => setFields(f => ({ ...f, kreditorenumschlag: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lieferantenziel">5. Lieferantenziel (Tage)</Label>
            <Input
              id="lieferantenziel"
              type="number"
              value={fields.lieferantenziel ?? ''}
              onChange={e => setFields(f => ({ ...f, lieferantenziel: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="goldene_bilanzregel_ies">1. Goldene Bilanzregel i.e.S.</Label>
            <Input
              id="goldene_bilanzregel_ies"
              type="number"
              value={fields.goldene_bilanzregel_ies ?? ''}
              onChange={e => setFields(f => ({ ...f, goldene_bilanzregel_ies: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="goldene_bilanzregel_iws">2. Goldene Bilanzregel i.w.S.</Label>
            <Input
              id="goldene_bilanzregel_iws"
              type="number"
              value={fields.goldene_bilanzregel_iws ?? ''}
              onChange={e => setFields(f => ({ ...f, goldene_bilanzregel_iws: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="anlagedeckungsgrad_3">3. Anlagedeckungsgrad 3</Label>
            <Input
              id="anlagedeckungsgrad_3"
              type="number"
              value={fields.anlagedeckungsgrad_3 ?? ''}
              onChange={e => setFields(f => ({ ...f, anlagedeckungsgrad_3: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="deckungsgrad_geb_vermoegen">4. Deckungsgrad des gebundenen Vermögens</Label>
            <Input
              id="deckungsgrad_geb_vermoegen"
              type="number"
              value={fields.deckungsgrad_geb_vermoegen ?? ''}
              onChange={e => setFields(f => ({ ...f, deckungsgrad_geb_vermoegen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="liquiditaet_1_grad">5. Liquidität 1. Grades</Label>
            <Input
              id="liquiditaet_1_grad"
              type="number"
              value={fields.liquiditaet_1_grad ?? ''}
              onChange={e => setFields(f => ({ ...f, liquiditaet_1_grad: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="liquiditaet_2_grad">6. Liquidität 2. Grades</Label>
            <Input
              id="liquiditaet_2_grad"
              type="number"
              value={fields.liquiditaet_2_grad ?? ''}
              onChange={e => setFields(f => ({ ...f, liquiditaet_2_grad: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="liquiditaet_3_grad">7. Liquidität 3. Grades</Label>
            <Input
              id="liquiditaet_3_grad"
              type="number"
              value={fields.liquiditaet_3_grad ?? ''}
              onChange={e => setFields(f => ({ ...f, liquiditaet_3_grad: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="working_capital">8. Working Capital</Label>
            <Input
              id="working_capital"
              type="number"
              value={fields.working_capital ?? ''}
              onChange={e => setFields(f => ({ ...f, working_capital: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="jahresueberschuss_cf">1. Jahresüberschuss / -fehlbetrag</Label>
            <Input
              id="jahresueberschuss_cf"
              type="number"
              value={fields.jahresueberschuss_cf ?? ''}
              onChange={e => setFields(f => ({ ...f, jahresueberschuss_cf: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="abschreibungen_cf">2. Abschreibungen</Label>
            <Input
              id="abschreibungen_cf"
              type="number"
              value={fields.abschreibungen_cf ?? ''}
              onChange={e => setFields(f => ({ ...f, abschreibungen_cf: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="zuschreibungen_cf">3. Zuschreibungen</Label>
            <Input
              id="zuschreibungen_cf"
              type="number"
              value={fields.zuschreibungen_cf ?? ''}
              onChange={e => setFields(f => ({ ...f, zuschreibungen_cf: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="veraenderung_pensionsrueckst">4. Veränderung der Rückstellungen für Pensionen</Label>
            <Input
              id="veraenderung_pensionsrueckst"
              type="number"
              value={fields.veraenderung_pensionsrueckst ?? ''}
              onChange={e => setFields(f => ({ ...f, veraenderung_pensionsrueckst: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="veraenderung_langfr_rueckst">5. Veränderung anderer langfristiger Rückstellungen</Label>
            <Input
              id="veraenderung_langfr_rueckst"
              type="number"
              value={fields.veraenderung_langfr_rueckst ?? ''}
              onChange={e => setFields(f => ({ ...f, veraenderung_langfr_rueckst: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="veraenderung_sonderposten">6. Veränderung der Sonderposten mit Rücklageanteil</Label>
            <Input
              id="veraenderung_sonderposten"
              type="number"
              value={fields.veraenderung_sonderposten ?? ''}
              onChange={e => setFields(f => ({ ...f, veraenderung_sonderposten: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="nicht_zahlungswirksame_ertraege">7. Andere nicht zahlungswirksame Erträge</Label>
            <Input
              id="nicht_zahlungswirksame_ertraege"
              type="number"
              value={fields.nicht_zahlungswirksame_ertraege ?? ''}
              onChange={e => setFields(f => ({ ...f, nicht_zahlungswirksame_ertraege: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="nicht_zahlungswirksame_aufwend">8. Andere nicht zahlungswirksame Aufwendungen</Label>
            <Input
              id="nicht_zahlungswirksame_aufwend"
              type="number"
              value={fields.nicht_zahlungswirksame_aufwend ?? ''}
              onChange={e => setFields(f => ({ ...f, nicht_zahlungswirksame_aufwend: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cashflow">Cash-Flow</Label>
            <Input
              id="cashflow"
              type="number"
              value={fields.cashflow ?? ''}
              onChange={e => setFields(f => ({ ...f, cashflow: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cashflow_umsatzrate">Cash-Flow-Umsatzrate</Label>
            <Input
              id="cashflow_umsatzrate"
              type="number"
              value={fields.cashflow_umsatzrate ?? ''}
              onChange={e => setFields(f => ({ ...f, cashflow_umsatzrate: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dynamischer_verschuldungsgrad">Dynamischer Verschuldungsgrad</Label>
            <Input
              id="dynamischer_verschuldungsgrad"
              type="number"
              value={fields.dynamischer_verschuldungsgrad ?? ''}
              onChange={e => setFields(f => ({ ...f, dynamischer_verschuldungsgrad: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="eigenkapitalrentabilitaet">1. Eigenkapitalrentabilität</Label>
            <Input
              id="eigenkapitalrentabilitaet"
              type="number"
              value={fields.eigenkapitalrentabilitaet ?? ''}
              onChange={e => setFields(f => ({ ...f, eigenkapitalrentabilitaet: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="gesamtkapitalrentabilitaet">2. Gesamtkapitalrentabilität</Label>
            <Input
              id="gesamtkapitalrentabilitaet"
              type="number"
              value={fields.gesamtkapitalrentabilitaet ?? ''}
              onChange={e => setFields(f => ({ ...f, gesamtkapitalrentabilitaet: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="umsatzrentabilitaet">3. Umsatzrentabilität</Label>
            <Input
              id="umsatzrentabilitaet"
              type="number"
              value={fields.umsatzrentabilitaet ?? ''}
              onChange={e => setFields(f => ({ ...f, umsatzrentabilitaet: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cashflow_ek_rentabilitaet">4. Cash-Flow Eigenkapitalrentabilität</Label>
            <Input
              id="cashflow_ek_rentabilitaet"
              type="number"
              value={fields.cashflow_ek_rentabilitaet ?? ''}
              onChange={e => setFields(f => ({ ...f, cashflow_ek_rentabilitaet: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cashflow_umsatzrentabilitaet">5. Cash-Flow Umsatzrentabilität</Label>
            <Input
              id="cashflow_umsatzrentabilitaet"
              type="number"
              value={fields.cashflow_umsatzrentabilitaet ?? ''}
              onChange={e => setFields(f => ({ ...f, cashflow_umsatzrentabilitaet: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="personalintensitaet">1. Personalintensität</Label>
            <Input
              id="personalintensitaet"
              type="number"
              value={fields.personalintensitaet ?? ''}
              onChange={e => setFields(f => ({ ...f, personalintensitaet: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="materialintensitaet">2. Materialintensität</Label>
            <Input
              id="materialintensitaet"
              type="number"
              value={fields.materialintensitaet ?? ''}
              onChange={e => setFields(f => ({ ...f, materialintensitaet: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Abbrechen</Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Speichern...' : defaultValues ? 'Speichern' : 'Erstellen'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
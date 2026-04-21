import { useState, useEffect, useRef, useCallback } from 'react';
import type { Strukturbilanz, Bilanzperiode } from '@/types/app';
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

interface StrukturbilanzDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (fields: Strukturbilanz['fields']) => Promise<void>;
  defaultValues?: Strukturbilanz['fields'];
  bilanzperiodeList: Bilanzperiode[];
  enablePhotoScan?: boolean;
  enablePhotoLocation?: boolean;
}

export function StrukturbilanzDialog({ open, onClose, onSubmit, defaultValues, bilanzperiodeList, enablePhotoScan = true, enablePhotoLocation = true }: StrukturbilanzDialogProps) {
  const [fields, setFields] = useState<Partial<Strukturbilanz['fields']>>({});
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
      const clean = cleanFieldsForApi({ ...fields }, 'strukturbilanz');
      await onSubmit(clean as Strukturbilanz['fields']);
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
      contextParts.push(`<available-records field="periode_struktur" entity="Bilanzperiode">\n${JSON.stringify(bilanzperiodeList.map(r => ({ record_id: r.record_id, ...r.fields })), null, 2)}\n</available-records>`);
      if (usePersonalInfo) {
        try {
          const profile = await getUserProfile();
          contextParts.push(`<user-profile>\nThe following is the logged-in user\'s personal information. Use this to pre-fill relevant fields like name, email, address, company etc. when appropriate:\n${JSON.stringify(profile, null, 2)}\n</user-profile>`);
        } catch (err) {
          console.warn('Failed to fetch user profile:', err);
        }
      }
      const photoContext = contextParts.length ? contextParts.join('\n') : undefined;
      const schema = `{\n  "sachanlagen_struktur": number | null, // 2. Sachanlagen\n  "finanzanlagevermoegen": number | null, // 3. Finanzanlagevermögen\n  "forderungen_langfristig": number | null, // 4. Forderungen (Restlaufzeit > 1 Jahr)\n  "stille_reserven_av": number | null, // 5. Überbewertung / Stille Reserven Anlagevermögen\n  "vorraete_struktur": number | null, // 1. Vorräte\n  "forderungen_kurzfristig": number | null, // 2. Forderungen (Restlaufzeit < 1 Jahr)\n  "wertpapiere_uv_struktur": number | null, // 3. Wertpapiere des Umlaufvermögens\n  "liquide_mittel_struktur": number | null, // 4. Liquide Mittel\n  "aktive_rap_struktur": number | null, // 5. Aktive Rechnungsabgrenzungsposten\n  "stille_reserven_uv": number | null, // 6. Überbewertung / Stille Reserven Umlaufvermögen\n  "summe_aktiva_struktur": number | null, // Summe Aktiva (Strukturbilanz)\n  "bilanziertes_ek": number | null, // 1. Bilanziertes Eigenkapital\n  "kuerzung_ausstehende_einlagen": number | null, // Kürzung: Ausstehende Einlagen\n  "kuerzung_ueberbewertung": number | null, // Kürzung: Überbewertung von Aktiva\n  "kuerzung_ingangsetzung": number | null, // Kürzung: Ingangsetzungsaufwand\n  "kuerzung_firmenwert": number | null, // Kürzung: Geschäfts- oder Firmenwert\n  "kuerzung_latente_steuern": number | null, // Kürzung: Aktive latente Steuern\n  "kuerzung_disagio": number | null, // Kürzung: Disagio\n  "kuerzung_pensionsrueckst": number | null, // Kürzung: Unterlassene Pensionsrückstellungen\n  "kuerzung_ausschuettung": number | null, // Kürzung: Zur Ausschüttung vorgesehene Beträge\n  "kuerzung_eigene_anteile": number | null, // Kürzung: Eigene Anteile\n  "erhoehung_stille_reserven_av": number | null, // Erhöhung: Stille Reserven im Anlagevermögen\n  "erhoehung_stille_reserven_uv": number | null, // Erhöhung: Stille Reserven im Umlaufvermögen\n  "erhoehung_sonderposten_50": number | null, // Erhöhung: Sonderposten mit Rücklagenanteil zu 50%\n  "bereinigtes_ek": number | null, // Bereinigtes Eigenkapital\n  "pensionsrueckstellungen_lfk": number | null, // 1. Pensionsrückstellungen\n  "verbindl_ueber_5_jahre": number | null, // 2. Verbindlichkeiten (Restlaufzeit > 5 Jahre)\n  "unterlassene_pensionsrueckst": number | null, // 3. Unterlassene Pensionsrückstellungen\n  "summe_lfk": number | null, // Summe Langfristiges Fremdkapital\n  "sonderposten_50_mfk": number | null, // 1. 50% Sonderposten mit Rücklagenanteil\n  "verbindl_1_5_jahre": number | null, // 2. Verbindlichkeiten (Restlaufzeit 1–5 Jahre)\n  "summe_mfk": number | null, // Summe Mittelfristiges Fremdkapital\n  "steuern_sonstige_rueckst_kfk": number | null, // 1. Steuern und sonstige Rückstellungen\n  "verbindl_unter_1_jahr": number | null, // 2. Verbindlichkeiten (Restlaufzeit < 1 Jahr)\n  "ausschuettung_jahresueberschuss": number | null, // 3. Ausschüttung des Jahresüberschusses\n  "passive_rap_struktur": number | null, // 4. Passive Rechnungsabgrenzungsposten\n  "summe_kfk": number | null, // Summe Kurzfristiges Fremdkapital\n  "summe_passiva_struktur": number | null, // Summe Passiva (Strukturbilanz)\n  "periode_struktur": string | null, // Display name from Bilanzperiode (see <available-records>)\n  "immat_anlagevermoegen": number | null, // 1. Immaterielles Anlagevermögen\n}`;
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
        const applookupKeys = new Set<string>(["periode_struktur"]);
        for (const [k, v] of Object.entries(raw)) {
          if (applookupKeys.has(k)) continue;
          if (v != null) merged[k] = v;
        }
        const periode_strukturName = raw['periode_struktur'] as string | null;
        if (periode_strukturName) {
          const periode_strukturMatch = bilanzperiodeList.find(r => matchName(periode_strukturName!, [String(r.fields.unternehmen ?? '')]));
          if (periode_strukturMatch) merged['periode_struktur'] = createRecordUrl(APP_IDS.BILANZPERIODE, periode_strukturMatch.record_id);
        }
        return merged as Partial<Strukturbilanz['fields']>;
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

  const DIALOG_INTENT = defaultValues ? 'Strukturbilanz bearbeiten' : 'Strukturbilanz hinzufügen';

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
            <Label htmlFor="sachanlagen_struktur">2. Sachanlagen</Label>
            <Input
              id="sachanlagen_struktur"
              type="number"
              value={fields.sachanlagen_struktur ?? ''}
              onChange={e => setFields(f => ({ ...f, sachanlagen_struktur: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="finanzanlagevermoegen">3. Finanzanlagevermögen</Label>
            <Input
              id="finanzanlagevermoegen"
              type="number"
              value={fields.finanzanlagevermoegen ?? ''}
              onChange={e => setFields(f => ({ ...f, finanzanlagevermoegen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="forderungen_langfristig">4. Forderungen (Restlaufzeit &gt; 1 Jahr)</Label>
            <Input
              id="forderungen_langfristig"
              type="number"
              value={fields.forderungen_langfristig ?? ''}
              onChange={e => setFields(f => ({ ...f, forderungen_langfristig: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="stille_reserven_av">5. Überbewertung / Stille Reserven Anlagevermögen</Label>
            <Input
              id="stille_reserven_av"
              type="number"
              value={fields.stille_reserven_av ?? ''}
              onChange={e => setFields(f => ({ ...f, stille_reserven_av: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="vorraete_struktur">1. Vorräte</Label>
            <Input
              id="vorraete_struktur"
              type="number"
              value={fields.vorraete_struktur ?? ''}
              onChange={e => setFields(f => ({ ...f, vorraete_struktur: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="forderungen_kurzfristig">2. Forderungen (Restlaufzeit &lt; 1 Jahr)</Label>
            <Input
              id="forderungen_kurzfristig"
              type="number"
              value={fields.forderungen_kurzfristig ?? ''}
              onChange={e => setFields(f => ({ ...f, forderungen_kurzfristig: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="wertpapiere_uv_struktur">3. Wertpapiere des Umlaufvermögens</Label>
            <Input
              id="wertpapiere_uv_struktur"
              type="number"
              value={fields.wertpapiere_uv_struktur ?? ''}
              onChange={e => setFields(f => ({ ...f, wertpapiere_uv_struktur: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="liquide_mittel_struktur">4. Liquide Mittel</Label>
            <Input
              id="liquide_mittel_struktur"
              type="number"
              value={fields.liquide_mittel_struktur ?? ''}
              onChange={e => setFields(f => ({ ...f, liquide_mittel_struktur: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="aktive_rap_struktur">5. Aktive Rechnungsabgrenzungsposten</Label>
            <Input
              id="aktive_rap_struktur"
              type="number"
              value={fields.aktive_rap_struktur ?? ''}
              onChange={e => setFields(f => ({ ...f, aktive_rap_struktur: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="stille_reserven_uv">6. Überbewertung / Stille Reserven Umlaufvermögen</Label>
            <Input
              id="stille_reserven_uv"
              type="number"
              value={fields.stille_reserven_uv ?? ''}
              onChange={e => setFields(f => ({ ...f, stille_reserven_uv: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="summe_aktiva_struktur">Summe Aktiva (Strukturbilanz)</Label>
            <Input
              id="summe_aktiva_struktur"
              type="number"
              value={fields.summe_aktiva_struktur ?? ''}
              onChange={e => setFields(f => ({ ...f, summe_aktiva_struktur: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bilanziertes_ek">1. Bilanziertes Eigenkapital</Label>
            <Input
              id="bilanziertes_ek"
              type="number"
              value={fields.bilanziertes_ek ?? ''}
              onChange={e => setFields(f => ({ ...f, bilanziertes_ek: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kuerzung_ausstehende_einlagen">Kürzung: Ausstehende Einlagen</Label>
            <Input
              id="kuerzung_ausstehende_einlagen"
              type="number"
              value={fields.kuerzung_ausstehende_einlagen ?? ''}
              onChange={e => setFields(f => ({ ...f, kuerzung_ausstehende_einlagen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kuerzung_ueberbewertung">Kürzung: Überbewertung von Aktiva</Label>
            <Input
              id="kuerzung_ueberbewertung"
              type="number"
              value={fields.kuerzung_ueberbewertung ?? ''}
              onChange={e => setFields(f => ({ ...f, kuerzung_ueberbewertung: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kuerzung_ingangsetzung">Kürzung: Ingangsetzungsaufwand</Label>
            <Input
              id="kuerzung_ingangsetzung"
              type="number"
              value={fields.kuerzung_ingangsetzung ?? ''}
              onChange={e => setFields(f => ({ ...f, kuerzung_ingangsetzung: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kuerzung_firmenwert">Kürzung: Geschäfts- oder Firmenwert</Label>
            <Input
              id="kuerzung_firmenwert"
              type="number"
              value={fields.kuerzung_firmenwert ?? ''}
              onChange={e => setFields(f => ({ ...f, kuerzung_firmenwert: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kuerzung_latente_steuern">Kürzung: Aktive latente Steuern</Label>
            <Input
              id="kuerzung_latente_steuern"
              type="number"
              value={fields.kuerzung_latente_steuern ?? ''}
              onChange={e => setFields(f => ({ ...f, kuerzung_latente_steuern: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kuerzung_disagio">Kürzung: Disagio</Label>
            <Input
              id="kuerzung_disagio"
              type="number"
              value={fields.kuerzung_disagio ?? ''}
              onChange={e => setFields(f => ({ ...f, kuerzung_disagio: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kuerzung_pensionsrueckst">Kürzung: Unterlassene Pensionsrückstellungen</Label>
            <Input
              id="kuerzung_pensionsrueckst"
              type="number"
              value={fields.kuerzung_pensionsrueckst ?? ''}
              onChange={e => setFields(f => ({ ...f, kuerzung_pensionsrueckst: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kuerzung_ausschuettung">Kürzung: Zur Ausschüttung vorgesehene Beträge</Label>
            <Input
              id="kuerzung_ausschuettung"
              type="number"
              value={fields.kuerzung_ausschuettung ?? ''}
              onChange={e => setFields(f => ({ ...f, kuerzung_ausschuettung: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kuerzung_eigene_anteile">Kürzung: Eigene Anteile</Label>
            <Input
              id="kuerzung_eigene_anteile"
              type="number"
              value={fields.kuerzung_eigene_anteile ?? ''}
              onChange={e => setFields(f => ({ ...f, kuerzung_eigene_anteile: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="erhoehung_stille_reserven_av">Erhöhung: Stille Reserven im Anlagevermögen</Label>
            <Input
              id="erhoehung_stille_reserven_av"
              type="number"
              value={fields.erhoehung_stille_reserven_av ?? ''}
              onChange={e => setFields(f => ({ ...f, erhoehung_stille_reserven_av: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="erhoehung_stille_reserven_uv">Erhöhung: Stille Reserven im Umlaufvermögen</Label>
            <Input
              id="erhoehung_stille_reserven_uv"
              type="number"
              value={fields.erhoehung_stille_reserven_uv ?? ''}
              onChange={e => setFields(f => ({ ...f, erhoehung_stille_reserven_uv: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="erhoehung_sonderposten_50">Erhöhung: Sonderposten mit Rücklagenanteil zu 50%</Label>
            <Input
              id="erhoehung_sonderposten_50"
              type="number"
              value={fields.erhoehung_sonderposten_50 ?? ''}
              onChange={e => setFields(f => ({ ...f, erhoehung_sonderposten_50: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bereinigtes_ek">Bereinigtes Eigenkapital</Label>
            <Input
              id="bereinigtes_ek"
              type="number"
              value={fields.bereinigtes_ek ?? ''}
              onChange={e => setFields(f => ({ ...f, bereinigtes_ek: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pensionsrueckstellungen_lfk">1. Pensionsrückstellungen</Label>
            <Input
              id="pensionsrueckstellungen_lfk"
              type="number"
              value={fields.pensionsrueckstellungen_lfk ?? ''}
              onChange={e => setFields(f => ({ ...f, pensionsrueckstellungen_lfk: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="verbindl_ueber_5_jahre">2. Verbindlichkeiten (Restlaufzeit &gt; 5 Jahre)</Label>
            <Input
              id="verbindl_ueber_5_jahre"
              type="number"
              value={fields.verbindl_ueber_5_jahre ?? ''}
              onChange={e => setFields(f => ({ ...f, verbindl_ueber_5_jahre: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="unterlassene_pensionsrueckst">3. Unterlassene Pensionsrückstellungen</Label>
            <Input
              id="unterlassene_pensionsrueckst"
              type="number"
              value={fields.unterlassene_pensionsrueckst ?? ''}
              onChange={e => setFields(f => ({ ...f, unterlassene_pensionsrueckst: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="summe_lfk">Summe Langfristiges Fremdkapital</Label>
            <Input
              id="summe_lfk"
              type="number"
              value={fields.summe_lfk ?? ''}
              onChange={e => setFields(f => ({ ...f, summe_lfk: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sonderposten_50_mfk">1. 50% Sonderposten mit Rücklagenanteil</Label>
            <Input
              id="sonderposten_50_mfk"
              type="number"
              value={fields.sonderposten_50_mfk ?? ''}
              onChange={e => setFields(f => ({ ...f, sonderposten_50_mfk: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="verbindl_1_5_jahre">2. Verbindlichkeiten (Restlaufzeit 1–5 Jahre)</Label>
            <Input
              id="verbindl_1_5_jahre"
              type="number"
              value={fields.verbindl_1_5_jahre ?? ''}
              onChange={e => setFields(f => ({ ...f, verbindl_1_5_jahre: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="summe_mfk">Summe Mittelfristiges Fremdkapital</Label>
            <Input
              id="summe_mfk"
              type="number"
              value={fields.summe_mfk ?? ''}
              onChange={e => setFields(f => ({ ...f, summe_mfk: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="steuern_sonstige_rueckst_kfk">1. Steuern und sonstige Rückstellungen</Label>
            <Input
              id="steuern_sonstige_rueckst_kfk"
              type="number"
              value={fields.steuern_sonstige_rueckst_kfk ?? ''}
              onChange={e => setFields(f => ({ ...f, steuern_sonstige_rueckst_kfk: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="verbindl_unter_1_jahr">2. Verbindlichkeiten (Restlaufzeit &lt; 1 Jahr)</Label>
            <Input
              id="verbindl_unter_1_jahr"
              type="number"
              value={fields.verbindl_unter_1_jahr ?? ''}
              onChange={e => setFields(f => ({ ...f, verbindl_unter_1_jahr: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ausschuettung_jahresueberschuss">3. Ausschüttung des Jahresüberschusses</Label>
            <Input
              id="ausschuettung_jahresueberschuss"
              type="number"
              value={fields.ausschuettung_jahresueberschuss ?? ''}
              onChange={e => setFields(f => ({ ...f, ausschuettung_jahresueberschuss: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="passive_rap_struktur">4. Passive Rechnungsabgrenzungsposten</Label>
            <Input
              id="passive_rap_struktur"
              type="number"
              value={fields.passive_rap_struktur ?? ''}
              onChange={e => setFields(f => ({ ...f, passive_rap_struktur: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="summe_kfk">Summe Kurzfristiges Fremdkapital</Label>
            <Input
              id="summe_kfk"
              type="number"
              value={fields.summe_kfk ?? ''}
              onChange={e => setFields(f => ({ ...f, summe_kfk: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="summe_passiva_struktur">Summe Passiva (Strukturbilanz)</Label>
            <Input
              id="summe_passiva_struktur"
              type="number"
              value={fields.summe_passiva_struktur ?? ''}
              onChange={e => setFields(f => ({ ...f, summe_passiva_struktur: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="periode_struktur">Bilanzperiode</Label>
            <Select
              value={extractRecordId(fields.periode_struktur) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, periode_struktur: v === 'none' ? undefined : createRecordUrl(APP_IDS.BILANZPERIODE, v) }))}
            >
              <SelectTrigger id="periode_struktur"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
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
            <Label htmlFor="immat_anlagevermoegen">1. Immaterielles Anlagevermögen</Label>
            <Input
              id="immat_anlagevermoegen"
              type="number"
              value={fields.immat_anlagevermoegen ?? ''}
              onChange={e => setFields(f => ({ ...f, immat_anlagevermoegen: e.target.value ? Number(e.target.value) : undefined }))}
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
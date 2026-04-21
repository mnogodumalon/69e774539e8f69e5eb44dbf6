import { useState, useEffect, useRef, useCallback } from 'react';
import type { PassivaErfassung, Bilanzperiode } from '@/types/app';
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

interface PassivaErfassungDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (fields: PassivaErfassung['fields']) => Promise<void>;
  defaultValues?: PassivaErfassung['fields'];
  bilanzperiodeList: Bilanzperiode[];
  enablePhotoScan?: boolean;
  enablePhotoLocation?: boolean;
}

export function PassivaErfassungDialog({ open, onClose, onSubmit, defaultValues, bilanzperiodeList, enablePhotoScan = true, enablePhotoLocation = true }: PassivaErfassungDialogProps) {
  const [fields, setFields] = useState<Partial<PassivaErfassung['fields']>>({});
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
      const clean = cleanFieldsForApi({ ...fields }, 'passiva_erfassung');
      await onSubmit(clean as PassivaErfassung['fields']);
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
      contextParts.push(`<available-records field="periode_passiva" entity="Bilanzperiode">\n${JSON.stringify(bilanzperiodeList.map(r => ({ record_id: r.record_id, ...r.fields })), null, 2)}\n</available-records>`);
      if (usePersonalInfo) {
        try {
          const profile = await getUserProfile();
          contextParts.push(`<user-profile>\nThe following is the logged-in user\'s personal information. Use this to pre-fill relevant fields like name, email, address, company etc. when appropriate:\n${JSON.stringify(profile, null, 2)}\n</user-profile>`);
        } catch (err) {
          console.warn('Failed to fetch user profile:', err);
        }
      }
      const photoContext = contextParts.length ? contextParts.join('\n') : undefined;
      const schema = `{\n  "periode_passiva": string | null, // Display name from Bilanzperiode (see <available-records>)\n  "gezeichnetes_kapital": number | null, // Gezeichnetes Kapital\n  "kapitalruecklage": number | null, // Kapitalrücklage\n  "gesetzliche_ruecklage": number | null, // Gesetzliche Rücklage\n  "ruecklage_eigene_anteile": number | null, // Rücklage für eigene Anteile\n  "satzungsmaessige_ruecklagen": number | null, // Satzungsmäßige Rücklagen\n  "andere_gewinnruecklagen": number | null, // Andere Gewinnrücklagen\n  "summe_gewinnruecklagen": number | null, // Summe Gewinnrücklagen\n  "ausgleichsposten_waehrung": number | null, // Ausgleichsposten für Währungsumrechnungen\n  "anteile_anderer_gesellschafter": number | null, // Anteile anderer Gesellschafter\n  "bilanzgewinn_verlust": number | null, // Bilanzgewinn / -verlust\n  "summe_eigenkapital": number | null, // Summe Eigenkapital\n  "sonderposten_ruecklageanteil": number | null, // Sonderposten mit Rücklageanteil\n  "rueckst_pensionen": number | null, // Rückstellungen für Pensionen und ähnliche Verpflichtungen\n  "steuerrueckstellungen": number | null, // Steuerrückstellungen\n  "rueckst_latente_steuern": number | null, // Rückstellungen für latente Steuern\n  "sonstige_rueckstellungen": number | null, // Sonstige Rückstellungen\n  "summe_rueckstellungen": number | null, // Summe Rückstellungen\n  "anleihen": number | null, // Anleihen\n  "verbindl_kreditinstitute": number | null, // Verbindlichkeiten gegenüber Kreditinstituten\n  "erhaltene_anzahlungen": number | null, // Erhaltene Anzahlungen auf Bestellungen\n  "verbindl_ll": number | null, // Verbindlichkeiten aus Lieferungen und Leistungen\n  "verbindl_wechsel": number | null, // Verbindlichkeiten aus Wechseln\n  "verbindl_verbundene": number | null, // Verbindlichkeiten gegenüber verbundenen Unternehmen\n  "verbindl_beteiligungsverh": number | null, // Verbindlichkeiten gegenüber Unternehmen mit Beteiligungsverhältnis\n  "sonstige_verbindlichkeiten": number | null, // Sonstige Verbindlichkeiten\n  "verbindl_steuern": number | null, // Verbindlichkeiten aus Steuern\n  "verbindl_soziale_sicherheit": number | null, // Verbindlichkeiten im Rahmen der sozialen Sicherheit\n  "summe_verbindlichkeiten": number | null, // Summe Verbindlichkeiten\n  "rap_passiva": number | null, // Rechnungsabgrenzungsposten (Passiva)\n  "summe_passiva": number | null, // Summe Passiva\n}`;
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
        const applookupKeys = new Set<string>(["periode_passiva"]);
        for (const [k, v] of Object.entries(raw)) {
          if (applookupKeys.has(k)) continue;
          if (v != null) merged[k] = v;
        }
        const periode_passivaName = raw['periode_passiva'] as string | null;
        if (periode_passivaName) {
          const periode_passivaMatch = bilanzperiodeList.find(r => matchName(periode_passivaName!, [String(r.fields.unternehmen ?? '')]));
          if (periode_passivaMatch) merged['periode_passiva'] = createRecordUrl(APP_IDS.BILANZPERIODE, periode_passivaMatch.record_id);
        }
        return merged as Partial<PassivaErfassung['fields']>;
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

  const DIALOG_INTENT = defaultValues ? 'Passiva-Erfassung bearbeiten' : 'Passiva-Erfassung hinzufügen';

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
            <Label htmlFor="periode_passiva">Bilanzperiode</Label>
            <Select
              value={extractRecordId(fields.periode_passiva) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, periode_passiva: v === 'none' ? undefined : createRecordUrl(APP_IDS.BILANZPERIODE, v) }))}
            >
              <SelectTrigger id="periode_passiva"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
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
            <Label htmlFor="gezeichnetes_kapital">Gezeichnetes Kapital</Label>
            <Input
              id="gezeichnetes_kapital"
              type="number"
              value={fields.gezeichnetes_kapital ?? ''}
              onChange={e => setFields(f => ({ ...f, gezeichnetes_kapital: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kapitalruecklage">Kapitalrücklage</Label>
            <Input
              id="kapitalruecklage"
              type="number"
              value={fields.kapitalruecklage ?? ''}
              onChange={e => setFields(f => ({ ...f, kapitalruecklage: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="gesetzliche_ruecklage">Gesetzliche Rücklage</Label>
            <Input
              id="gesetzliche_ruecklage"
              type="number"
              value={fields.gesetzliche_ruecklage ?? ''}
              onChange={e => setFields(f => ({ ...f, gesetzliche_ruecklage: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ruecklage_eigene_anteile">Rücklage für eigene Anteile</Label>
            <Input
              id="ruecklage_eigene_anteile"
              type="number"
              value={fields.ruecklage_eigene_anteile ?? ''}
              onChange={e => setFields(f => ({ ...f, ruecklage_eigene_anteile: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="satzungsmaessige_ruecklagen">Satzungsmäßige Rücklagen</Label>
            <Input
              id="satzungsmaessige_ruecklagen"
              type="number"
              value={fields.satzungsmaessige_ruecklagen ?? ''}
              onChange={e => setFields(f => ({ ...f, satzungsmaessige_ruecklagen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="andere_gewinnruecklagen">Andere Gewinnrücklagen</Label>
            <Input
              id="andere_gewinnruecklagen"
              type="number"
              value={fields.andere_gewinnruecklagen ?? ''}
              onChange={e => setFields(f => ({ ...f, andere_gewinnruecklagen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="summe_gewinnruecklagen">Summe Gewinnrücklagen</Label>
            <Input
              id="summe_gewinnruecklagen"
              type="number"
              value={fields.summe_gewinnruecklagen ?? ''}
              onChange={e => setFields(f => ({ ...f, summe_gewinnruecklagen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ausgleichsposten_waehrung">Ausgleichsposten für Währungsumrechnungen</Label>
            <Input
              id="ausgleichsposten_waehrung"
              type="number"
              value={fields.ausgleichsposten_waehrung ?? ''}
              onChange={e => setFields(f => ({ ...f, ausgleichsposten_waehrung: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="anteile_anderer_gesellschafter">Anteile anderer Gesellschafter</Label>
            <Input
              id="anteile_anderer_gesellschafter"
              type="number"
              value={fields.anteile_anderer_gesellschafter ?? ''}
              onChange={e => setFields(f => ({ ...f, anteile_anderer_gesellschafter: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bilanzgewinn_verlust">Bilanzgewinn / -verlust</Label>
            <Input
              id="bilanzgewinn_verlust"
              type="number"
              value={fields.bilanzgewinn_verlust ?? ''}
              onChange={e => setFields(f => ({ ...f, bilanzgewinn_verlust: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="summe_eigenkapital">Summe Eigenkapital</Label>
            <Input
              id="summe_eigenkapital"
              type="number"
              value={fields.summe_eigenkapital ?? ''}
              onChange={e => setFields(f => ({ ...f, summe_eigenkapital: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sonderposten_ruecklageanteil">Sonderposten mit Rücklageanteil</Label>
            <Input
              id="sonderposten_ruecklageanteil"
              type="number"
              value={fields.sonderposten_ruecklageanteil ?? ''}
              onChange={e => setFields(f => ({ ...f, sonderposten_ruecklageanteil: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rueckst_pensionen">Rückstellungen für Pensionen und ähnliche Verpflichtungen</Label>
            <Input
              id="rueckst_pensionen"
              type="number"
              value={fields.rueckst_pensionen ?? ''}
              onChange={e => setFields(f => ({ ...f, rueckst_pensionen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="steuerrueckstellungen">Steuerrückstellungen</Label>
            <Input
              id="steuerrueckstellungen"
              type="number"
              value={fields.steuerrueckstellungen ?? ''}
              onChange={e => setFields(f => ({ ...f, steuerrueckstellungen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rueckst_latente_steuern">Rückstellungen für latente Steuern</Label>
            <Input
              id="rueckst_latente_steuern"
              type="number"
              value={fields.rueckst_latente_steuern ?? ''}
              onChange={e => setFields(f => ({ ...f, rueckst_latente_steuern: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sonstige_rueckstellungen">Sonstige Rückstellungen</Label>
            <Input
              id="sonstige_rueckstellungen"
              type="number"
              value={fields.sonstige_rueckstellungen ?? ''}
              onChange={e => setFields(f => ({ ...f, sonstige_rueckstellungen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="summe_rueckstellungen">Summe Rückstellungen</Label>
            <Input
              id="summe_rueckstellungen"
              type="number"
              value={fields.summe_rueckstellungen ?? ''}
              onChange={e => setFields(f => ({ ...f, summe_rueckstellungen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="anleihen">Anleihen</Label>
            <Input
              id="anleihen"
              type="number"
              value={fields.anleihen ?? ''}
              onChange={e => setFields(f => ({ ...f, anleihen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="verbindl_kreditinstitute">Verbindlichkeiten gegenüber Kreditinstituten</Label>
            <Input
              id="verbindl_kreditinstitute"
              type="number"
              value={fields.verbindl_kreditinstitute ?? ''}
              onChange={e => setFields(f => ({ ...f, verbindl_kreditinstitute: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="erhaltene_anzahlungen">Erhaltene Anzahlungen auf Bestellungen</Label>
            <Input
              id="erhaltene_anzahlungen"
              type="number"
              value={fields.erhaltene_anzahlungen ?? ''}
              onChange={e => setFields(f => ({ ...f, erhaltene_anzahlungen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="verbindl_ll">Verbindlichkeiten aus Lieferungen und Leistungen</Label>
            <Input
              id="verbindl_ll"
              type="number"
              value={fields.verbindl_ll ?? ''}
              onChange={e => setFields(f => ({ ...f, verbindl_ll: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="verbindl_wechsel">Verbindlichkeiten aus Wechseln</Label>
            <Input
              id="verbindl_wechsel"
              type="number"
              value={fields.verbindl_wechsel ?? ''}
              onChange={e => setFields(f => ({ ...f, verbindl_wechsel: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="verbindl_verbundene">Verbindlichkeiten gegenüber verbundenen Unternehmen</Label>
            <Input
              id="verbindl_verbundene"
              type="number"
              value={fields.verbindl_verbundene ?? ''}
              onChange={e => setFields(f => ({ ...f, verbindl_verbundene: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="verbindl_beteiligungsverh">Verbindlichkeiten gegenüber Unternehmen mit Beteiligungsverhältnis</Label>
            <Input
              id="verbindl_beteiligungsverh"
              type="number"
              value={fields.verbindl_beteiligungsverh ?? ''}
              onChange={e => setFields(f => ({ ...f, verbindl_beteiligungsverh: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sonstige_verbindlichkeiten">Sonstige Verbindlichkeiten</Label>
            <Input
              id="sonstige_verbindlichkeiten"
              type="number"
              value={fields.sonstige_verbindlichkeiten ?? ''}
              onChange={e => setFields(f => ({ ...f, sonstige_verbindlichkeiten: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="verbindl_steuern">Verbindlichkeiten aus Steuern</Label>
            <Input
              id="verbindl_steuern"
              type="number"
              value={fields.verbindl_steuern ?? ''}
              onChange={e => setFields(f => ({ ...f, verbindl_steuern: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="verbindl_soziale_sicherheit">Verbindlichkeiten im Rahmen der sozialen Sicherheit</Label>
            <Input
              id="verbindl_soziale_sicherheit"
              type="number"
              value={fields.verbindl_soziale_sicherheit ?? ''}
              onChange={e => setFields(f => ({ ...f, verbindl_soziale_sicherheit: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="summe_verbindlichkeiten">Summe Verbindlichkeiten</Label>
            <Input
              id="summe_verbindlichkeiten"
              type="number"
              value={fields.summe_verbindlichkeiten ?? ''}
              onChange={e => setFields(f => ({ ...f, summe_verbindlichkeiten: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rap_passiva">Rechnungsabgrenzungsposten (Passiva)</Label>
            <Input
              id="rap_passiva"
              type="number"
              value={fields.rap_passiva ?? ''}
              onChange={e => setFields(f => ({ ...f, rap_passiva: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="summe_passiva">Summe Passiva</Label>
            <Input
              id="summe_passiva"
              type="number"
              value={fields.summe_passiva ?? ''}
              onChange={e => setFields(f => ({ ...f, summe_passiva: e.target.value ? Number(e.target.value) : undefined }))}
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
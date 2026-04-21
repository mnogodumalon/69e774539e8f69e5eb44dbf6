import { useState, useEffect, useRef, useCallback } from 'react';
import type { AktivaErfassung, Bilanzperiode } from '@/types/app';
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

interface AktivaErfassungDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (fields: AktivaErfassung['fields']) => Promise<void>;
  defaultValues?: AktivaErfassung['fields'];
  bilanzperiodeList: Bilanzperiode[];
  enablePhotoScan?: boolean;
  enablePhotoLocation?: boolean;
}

export function AktivaErfassungDialog({ open, onClose, onSubmit, defaultValues, bilanzperiodeList, enablePhotoScan = true, enablePhotoLocation = true }: AktivaErfassungDialogProps) {
  const [fields, setFields] = useState<Partial<AktivaErfassung['fields']>>({});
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
      const clean = cleanFieldsForApi({ ...fields }, 'aktiva_erfassung');
      await onSubmit(clean as AktivaErfassung['fields']);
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
      contextParts.push(`<available-records field="periode_aktiva" entity="Bilanzperiode">\n${JSON.stringify(bilanzperiodeList.map(r => ({ record_id: r.record_id, ...r.fields })), null, 2)}\n</available-records>`);
      if (usePersonalInfo) {
        try {
          const profile = await getUserProfile();
          contextParts.push(`<user-profile>\nThe following is the logged-in user\'s personal information. Use this to pre-fill relevant fields like name, email, address, company etc. when appropriate:\n${JSON.stringify(profile, null, 2)}\n</user-profile>`);
        } catch (err) {
          console.warn('Failed to fetch user profile:', err);
        }
      }
      const photoContext = contextParts.length ? contextParts.join('\n') : undefined;
      const schema = `{\n  "periode_aktiva": string | null, // Display name from Bilanzperiode (see <available-records>)\n  "ausstehende_einlagen": number | null, // Ausstehende Einlagen auf das gezeichnete Kapital\n  "ingangsetzungsaufwand": number | null, // Aufwendungen für die Ingangsetzung und Erweiterung des Geschäftsbetriebs\n  "konzessionen_schutzrechte": number | null, // Konzessionen, gewerbliche Schutzrechte und ähnliche Rechte sowie Lizenzen\n  "geschaefts_firmenwert": number | null, // Geschäfts- oder Firmenwert\n  "aktivierte_entwicklungskosten": number | null, // Aktivierte Entwicklungskosten\n  "summe_immat_av": number | null, // Summe Immaterielle Vermögensgegenstände\n  "grundstuecke_bauten": number | null, // Grundstücke, grundstücksgleiche Rechte und Bauten\n  "technische_anlagen": number | null, // Technische Anlagen und Maschinen\n  "betriebs_geschaeftsausstattung": number | null, // Andere Anlagen, Betriebs- und Geschäftsausstattung\n  "geleistete_anzahlungen_av": number | null, // Geleistete Anzahlungen und Anlagen im Bau\n  "summe_sachanlagen": number | null, // Summe Sachanlagen\n  "anteile_verbundene_unternehmen_av": number | null, // Anteile an verbundenen Unternehmen\n  "ausleihungen_verbundene_av": number | null, // Ausleihungen an verbundene Unternehmen\n  "beteiligungen": number | null, // Beteiligungen\n  "ausleihungen_beteiligungsverh": number | null, // Ausleihungen an Unternehmen mit Beteiligungsverhältnis\n  "wertpapiere_av": number | null, // Wertpapiere des Anlagevermögens\n  "sonstige_ausleihungen": number | null, // Sonstige Ausleihungen\n  "summe_finanzanlagen": number | null, // Summe Finanzanlagen\n  "summe_anlagevermoegen": number | null, // Summe Anlagevermögen\n  "roh_hilfs_betriebsstoffe": number | null, // Roh-, Hilfs- und Betriebsstoffe\n  "unfertige_erzeugnisse": number | null, // Unfertige Erzeugnisse, unfertige Leistungen\n  "fertige_erzeugnisse": number | null, // Fertige Erzeugnisse und Waren\n  "geleistete_anzahlungen_uv": number | null, // Geleistete Anzahlungen (Vorräte)\n  "summe_vorraete": number | null, // Summe Vorräte\n  "forderungen_ll": number | null, // Forderungen aus Lieferungen und Leistungen\n  "forderungen_verbundene": number | null, // Forderungen gegen verbundene Unternehmen\n  "forderungen_beteiligungsverh": number | null, // Forderungen gegen Unternehmen mit Beteiligungsverhältnis\n  "eingeforderte_einlagen": number | null, // Eingeforderte Einlagen auf das gezeichnete Kapital\n  "sonstige_vermoegensgegenstaende": number | null, // Sonstige Vermögensgegenstände\n  "summe_forderungen": number | null, // Summe Forderungen und sonstige Vermögensgegenstände\n  "anteile_verbundene_uv": number | null, // Anteile an verbundenen Unternehmen (UV)\n  "eigene_anteile": number | null, // Eigene Anteile\n  "sonstige_wertpapiere_uv": number | null, // Sonstige Wertpapiere\n  "summe_wertpapiere_uv": number | null, // Summe Wertpapiere (UV)\n  "kassenbestand": number | null, // Kassenbestand\n  "bundesbankguthaben": number | null, // Bundesbankguthaben\n  "guthaben_kreditinstitute": number | null, // Guthaben bei Kreditinstituten\n  "schecks": number | null, // Schecks\n  "summe_liquide_mittel": number | null, // Summe Liquide Mittel\n  "aktive_latente_steuern": number | null, // Aktive latente Steuern\n  "summe_umlaufvermoegen": number | null, // Summe Umlaufvermögen\n  "disagio": number | null, // Disagio\n  "andere_rap_aktiva": number | null, // Andere Rechnungsabgrenzungsposten (Aktiva)\n  "nicht_gedeckter_fehlbetrag": number | null, // Nicht durch Eigenkapital gedeckter Fehlbetrag\n  "summe_aktiva": number | null, // Summe Aktiva\n}`;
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
        const applookupKeys = new Set<string>(["periode_aktiva"]);
        for (const [k, v] of Object.entries(raw)) {
          if (applookupKeys.has(k)) continue;
          if (v != null) merged[k] = v;
        }
        const periode_aktivaName = raw['periode_aktiva'] as string | null;
        if (periode_aktivaName) {
          const periode_aktivaMatch = bilanzperiodeList.find(r => matchName(periode_aktivaName!, [String(r.fields.unternehmen ?? '')]));
          if (periode_aktivaMatch) merged['periode_aktiva'] = createRecordUrl(APP_IDS.BILANZPERIODE, periode_aktivaMatch.record_id);
        }
        return merged as Partial<AktivaErfassung['fields']>;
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

  const DIALOG_INTENT = defaultValues ? 'Aktiva-Erfassung bearbeiten' : 'Aktiva-Erfassung hinzufügen';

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
            <Label htmlFor="periode_aktiva">Bilanzperiode</Label>
            <Select
              value={extractRecordId(fields.periode_aktiva) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, periode_aktiva: v === 'none' ? undefined : createRecordUrl(APP_IDS.BILANZPERIODE, v) }))}
            >
              <SelectTrigger id="periode_aktiva"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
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
            <Label htmlFor="ausstehende_einlagen">Ausstehende Einlagen auf das gezeichnete Kapital</Label>
            <Input
              id="ausstehende_einlagen"
              type="number"
              value={fields.ausstehende_einlagen ?? ''}
              onChange={e => setFields(f => ({ ...f, ausstehende_einlagen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ingangsetzungsaufwand">Aufwendungen für die Ingangsetzung und Erweiterung des Geschäftsbetriebs</Label>
            <Input
              id="ingangsetzungsaufwand"
              type="number"
              value={fields.ingangsetzungsaufwand ?? ''}
              onChange={e => setFields(f => ({ ...f, ingangsetzungsaufwand: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="konzessionen_schutzrechte">Konzessionen, gewerbliche Schutzrechte und ähnliche Rechte sowie Lizenzen</Label>
            <Input
              id="konzessionen_schutzrechte"
              type="number"
              value={fields.konzessionen_schutzrechte ?? ''}
              onChange={e => setFields(f => ({ ...f, konzessionen_schutzrechte: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="geschaefts_firmenwert">Geschäfts- oder Firmenwert</Label>
            <Input
              id="geschaefts_firmenwert"
              type="number"
              value={fields.geschaefts_firmenwert ?? ''}
              onChange={e => setFields(f => ({ ...f, geschaefts_firmenwert: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="aktivierte_entwicklungskosten">Aktivierte Entwicklungskosten</Label>
            <Input
              id="aktivierte_entwicklungskosten"
              type="number"
              value={fields.aktivierte_entwicklungskosten ?? ''}
              onChange={e => setFields(f => ({ ...f, aktivierte_entwicklungskosten: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="summe_immat_av">Summe Immaterielle Vermögensgegenstände</Label>
            <Input
              id="summe_immat_av"
              type="number"
              value={fields.summe_immat_av ?? ''}
              onChange={e => setFields(f => ({ ...f, summe_immat_av: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="grundstuecke_bauten">Grundstücke, grundstücksgleiche Rechte und Bauten</Label>
            <Input
              id="grundstuecke_bauten"
              type="number"
              value={fields.grundstuecke_bauten ?? ''}
              onChange={e => setFields(f => ({ ...f, grundstuecke_bauten: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="technische_anlagen">Technische Anlagen und Maschinen</Label>
            <Input
              id="technische_anlagen"
              type="number"
              value={fields.technische_anlagen ?? ''}
              onChange={e => setFields(f => ({ ...f, technische_anlagen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="betriebs_geschaeftsausstattung">Andere Anlagen, Betriebs- und Geschäftsausstattung</Label>
            <Input
              id="betriebs_geschaeftsausstattung"
              type="number"
              value={fields.betriebs_geschaeftsausstattung ?? ''}
              onChange={e => setFields(f => ({ ...f, betriebs_geschaeftsausstattung: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="geleistete_anzahlungen_av">Geleistete Anzahlungen und Anlagen im Bau</Label>
            <Input
              id="geleistete_anzahlungen_av"
              type="number"
              value={fields.geleistete_anzahlungen_av ?? ''}
              onChange={e => setFields(f => ({ ...f, geleistete_anzahlungen_av: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="summe_sachanlagen">Summe Sachanlagen</Label>
            <Input
              id="summe_sachanlagen"
              type="number"
              value={fields.summe_sachanlagen ?? ''}
              onChange={e => setFields(f => ({ ...f, summe_sachanlagen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="anteile_verbundene_unternehmen_av">Anteile an verbundenen Unternehmen</Label>
            <Input
              id="anteile_verbundene_unternehmen_av"
              type="number"
              value={fields.anteile_verbundene_unternehmen_av ?? ''}
              onChange={e => setFields(f => ({ ...f, anteile_verbundene_unternehmen_av: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ausleihungen_verbundene_av">Ausleihungen an verbundene Unternehmen</Label>
            <Input
              id="ausleihungen_verbundene_av"
              type="number"
              value={fields.ausleihungen_verbundene_av ?? ''}
              onChange={e => setFields(f => ({ ...f, ausleihungen_verbundene_av: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="beteiligungen">Beteiligungen</Label>
            <Input
              id="beteiligungen"
              type="number"
              value={fields.beteiligungen ?? ''}
              onChange={e => setFields(f => ({ ...f, beteiligungen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ausleihungen_beteiligungsverh">Ausleihungen an Unternehmen mit Beteiligungsverhältnis</Label>
            <Input
              id="ausleihungen_beteiligungsverh"
              type="number"
              value={fields.ausleihungen_beteiligungsverh ?? ''}
              onChange={e => setFields(f => ({ ...f, ausleihungen_beteiligungsverh: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="wertpapiere_av">Wertpapiere des Anlagevermögens</Label>
            <Input
              id="wertpapiere_av"
              type="number"
              value={fields.wertpapiere_av ?? ''}
              onChange={e => setFields(f => ({ ...f, wertpapiere_av: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sonstige_ausleihungen">Sonstige Ausleihungen</Label>
            <Input
              id="sonstige_ausleihungen"
              type="number"
              value={fields.sonstige_ausleihungen ?? ''}
              onChange={e => setFields(f => ({ ...f, sonstige_ausleihungen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="summe_finanzanlagen">Summe Finanzanlagen</Label>
            <Input
              id="summe_finanzanlagen"
              type="number"
              value={fields.summe_finanzanlagen ?? ''}
              onChange={e => setFields(f => ({ ...f, summe_finanzanlagen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="summe_anlagevermoegen">Summe Anlagevermögen</Label>
            <Input
              id="summe_anlagevermoegen"
              type="number"
              value={fields.summe_anlagevermoegen ?? ''}
              onChange={e => setFields(f => ({ ...f, summe_anlagevermoegen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="roh_hilfs_betriebsstoffe">Roh-, Hilfs- und Betriebsstoffe</Label>
            <Input
              id="roh_hilfs_betriebsstoffe"
              type="number"
              value={fields.roh_hilfs_betriebsstoffe ?? ''}
              onChange={e => setFields(f => ({ ...f, roh_hilfs_betriebsstoffe: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="unfertige_erzeugnisse">Unfertige Erzeugnisse, unfertige Leistungen</Label>
            <Input
              id="unfertige_erzeugnisse"
              type="number"
              value={fields.unfertige_erzeugnisse ?? ''}
              onChange={e => setFields(f => ({ ...f, unfertige_erzeugnisse: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fertige_erzeugnisse">Fertige Erzeugnisse und Waren</Label>
            <Input
              id="fertige_erzeugnisse"
              type="number"
              value={fields.fertige_erzeugnisse ?? ''}
              onChange={e => setFields(f => ({ ...f, fertige_erzeugnisse: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="geleistete_anzahlungen_uv">Geleistete Anzahlungen (Vorräte)</Label>
            <Input
              id="geleistete_anzahlungen_uv"
              type="number"
              value={fields.geleistete_anzahlungen_uv ?? ''}
              onChange={e => setFields(f => ({ ...f, geleistete_anzahlungen_uv: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="summe_vorraete">Summe Vorräte</Label>
            <Input
              id="summe_vorraete"
              type="number"
              value={fields.summe_vorraete ?? ''}
              onChange={e => setFields(f => ({ ...f, summe_vorraete: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="forderungen_ll">Forderungen aus Lieferungen und Leistungen</Label>
            <Input
              id="forderungen_ll"
              type="number"
              value={fields.forderungen_ll ?? ''}
              onChange={e => setFields(f => ({ ...f, forderungen_ll: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="forderungen_verbundene">Forderungen gegen verbundene Unternehmen</Label>
            <Input
              id="forderungen_verbundene"
              type="number"
              value={fields.forderungen_verbundene ?? ''}
              onChange={e => setFields(f => ({ ...f, forderungen_verbundene: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="forderungen_beteiligungsverh">Forderungen gegen Unternehmen mit Beteiligungsverhältnis</Label>
            <Input
              id="forderungen_beteiligungsverh"
              type="number"
              value={fields.forderungen_beteiligungsverh ?? ''}
              onChange={e => setFields(f => ({ ...f, forderungen_beteiligungsverh: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="eingeforderte_einlagen">Eingeforderte Einlagen auf das gezeichnete Kapital</Label>
            <Input
              id="eingeforderte_einlagen"
              type="number"
              value={fields.eingeforderte_einlagen ?? ''}
              onChange={e => setFields(f => ({ ...f, eingeforderte_einlagen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sonstige_vermoegensgegenstaende">Sonstige Vermögensgegenstände</Label>
            <Input
              id="sonstige_vermoegensgegenstaende"
              type="number"
              value={fields.sonstige_vermoegensgegenstaende ?? ''}
              onChange={e => setFields(f => ({ ...f, sonstige_vermoegensgegenstaende: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="summe_forderungen">Summe Forderungen und sonstige Vermögensgegenstände</Label>
            <Input
              id="summe_forderungen"
              type="number"
              value={fields.summe_forderungen ?? ''}
              onChange={e => setFields(f => ({ ...f, summe_forderungen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="anteile_verbundene_uv">Anteile an verbundenen Unternehmen (UV)</Label>
            <Input
              id="anteile_verbundene_uv"
              type="number"
              value={fields.anteile_verbundene_uv ?? ''}
              onChange={e => setFields(f => ({ ...f, anteile_verbundene_uv: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="eigene_anteile">Eigene Anteile</Label>
            <Input
              id="eigene_anteile"
              type="number"
              value={fields.eigene_anteile ?? ''}
              onChange={e => setFields(f => ({ ...f, eigene_anteile: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sonstige_wertpapiere_uv">Sonstige Wertpapiere</Label>
            <Input
              id="sonstige_wertpapiere_uv"
              type="number"
              value={fields.sonstige_wertpapiere_uv ?? ''}
              onChange={e => setFields(f => ({ ...f, sonstige_wertpapiere_uv: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="summe_wertpapiere_uv">Summe Wertpapiere (UV)</Label>
            <Input
              id="summe_wertpapiere_uv"
              type="number"
              value={fields.summe_wertpapiere_uv ?? ''}
              onChange={e => setFields(f => ({ ...f, summe_wertpapiere_uv: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kassenbestand">Kassenbestand</Label>
            <Input
              id="kassenbestand"
              type="number"
              value={fields.kassenbestand ?? ''}
              onChange={e => setFields(f => ({ ...f, kassenbestand: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bundesbankguthaben">Bundesbankguthaben</Label>
            <Input
              id="bundesbankguthaben"
              type="number"
              value={fields.bundesbankguthaben ?? ''}
              onChange={e => setFields(f => ({ ...f, bundesbankguthaben: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="guthaben_kreditinstitute">Guthaben bei Kreditinstituten</Label>
            <Input
              id="guthaben_kreditinstitute"
              type="number"
              value={fields.guthaben_kreditinstitute ?? ''}
              onChange={e => setFields(f => ({ ...f, guthaben_kreditinstitute: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="schecks">Schecks</Label>
            <Input
              id="schecks"
              type="number"
              value={fields.schecks ?? ''}
              onChange={e => setFields(f => ({ ...f, schecks: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="summe_liquide_mittel">Summe Liquide Mittel</Label>
            <Input
              id="summe_liquide_mittel"
              type="number"
              value={fields.summe_liquide_mittel ?? ''}
              onChange={e => setFields(f => ({ ...f, summe_liquide_mittel: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="aktive_latente_steuern">Aktive latente Steuern</Label>
            <Input
              id="aktive_latente_steuern"
              type="number"
              value={fields.aktive_latente_steuern ?? ''}
              onChange={e => setFields(f => ({ ...f, aktive_latente_steuern: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="summe_umlaufvermoegen">Summe Umlaufvermögen</Label>
            <Input
              id="summe_umlaufvermoegen"
              type="number"
              value={fields.summe_umlaufvermoegen ?? ''}
              onChange={e => setFields(f => ({ ...f, summe_umlaufvermoegen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="disagio">Disagio</Label>
            <Input
              id="disagio"
              type="number"
              value={fields.disagio ?? ''}
              onChange={e => setFields(f => ({ ...f, disagio: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="andere_rap_aktiva">Andere Rechnungsabgrenzungsposten (Aktiva)</Label>
            <Input
              id="andere_rap_aktiva"
              type="number"
              value={fields.andere_rap_aktiva ?? ''}
              onChange={e => setFields(f => ({ ...f, andere_rap_aktiva: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="nicht_gedeckter_fehlbetrag">Nicht durch Eigenkapital gedeckter Fehlbetrag</Label>
            <Input
              id="nicht_gedeckter_fehlbetrag"
              type="number"
              value={fields.nicht_gedeckter_fehlbetrag ?? ''}
              onChange={e => setFields(f => ({ ...f, nicht_gedeckter_fehlbetrag: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="summe_aktiva">Summe Aktiva</Label>
            <Input
              id="summe_aktiva"
              type="number"
              value={fields.summe_aktiva ?? ''}
              onChange={e => setFields(f => ({ ...f, summe_aktiva: e.target.value ? Number(e.target.value) : undefined }))}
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
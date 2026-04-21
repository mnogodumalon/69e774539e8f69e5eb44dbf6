import type { Strukturbilanz, Bilanzperiode } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { IconPencil } from '@tabler/icons-react';

interface StrukturbilanzViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: Strukturbilanz | null;
  onEdit: (record: Strukturbilanz) => void;
  bilanzperiodeList: Bilanzperiode[];
}

export function StrukturbilanzViewDialog({ open, onClose, record, onEdit, bilanzperiodeList }: StrukturbilanzViewDialogProps) {
  function getBilanzperiodeDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return bilanzperiodeList.find(r => r.record_id === id)?.fields.unternehmen ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Strukturbilanz anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">2. Sachanlagen</Label>
            <p className="text-sm">{record.fields.sachanlagen_struktur ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">3. Finanzanlagevermögen</Label>
            <p className="text-sm">{record.fields.finanzanlagevermoegen ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">4. Forderungen (Restlaufzeit &gt; 1 Jahr)</Label>
            <p className="text-sm">{record.fields.forderungen_langfristig ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">5. Überbewertung / Stille Reserven Anlagevermögen</Label>
            <p className="text-sm">{record.fields.stille_reserven_av ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">1. Vorräte</Label>
            <p className="text-sm">{record.fields.vorraete_struktur ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">2. Forderungen (Restlaufzeit &lt; 1 Jahr)</Label>
            <p className="text-sm">{record.fields.forderungen_kurzfristig ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">3. Wertpapiere des Umlaufvermögens</Label>
            <p className="text-sm">{record.fields.wertpapiere_uv_struktur ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">4. Liquide Mittel</Label>
            <p className="text-sm">{record.fields.liquide_mittel_struktur ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">5. Aktive Rechnungsabgrenzungsposten</Label>
            <p className="text-sm">{record.fields.aktive_rap_struktur ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">6. Überbewertung / Stille Reserven Umlaufvermögen</Label>
            <p className="text-sm">{record.fields.stille_reserven_uv ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Summe Aktiva (Strukturbilanz)</Label>
            <p className="text-sm">{record.fields.summe_aktiva_struktur ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">1. Bilanziertes Eigenkapital</Label>
            <p className="text-sm">{record.fields.bilanziertes_ek ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kürzung: Ausstehende Einlagen</Label>
            <p className="text-sm">{record.fields.kuerzung_ausstehende_einlagen ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kürzung: Überbewertung von Aktiva</Label>
            <p className="text-sm">{record.fields.kuerzung_ueberbewertung ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kürzung: Ingangsetzungsaufwand</Label>
            <p className="text-sm">{record.fields.kuerzung_ingangsetzung ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kürzung: Geschäfts- oder Firmenwert</Label>
            <p className="text-sm">{record.fields.kuerzung_firmenwert ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kürzung: Aktive latente Steuern</Label>
            <p className="text-sm">{record.fields.kuerzung_latente_steuern ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kürzung: Disagio</Label>
            <p className="text-sm">{record.fields.kuerzung_disagio ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kürzung: Unterlassene Pensionsrückstellungen</Label>
            <p className="text-sm">{record.fields.kuerzung_pensionsrueckst ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kürzung: Zur Ausschüttung vorgesehene Beträge</Label>
            <p className="text-sm">{record.fields.kuerzung_ausschuettung ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kürzung: Eigene Anteile</Label>
            <p className="text-sm">{record.fields.kuerzung_eigene_anteile ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Erhöhung: Stille Reserven im Anlagevermögen</Label>
            <p className="text-sm">{record.fields.erhoehung_stille_reserven_av ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Erhöhung: Stille Reserven im Umlaufvermögen</Label>
            <p className="text-sm">{record.fields.erhoehung_stille_reserven_uv ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Erhöhung: Sonderposten mit Rücklagenanteil zu 50%</Label>
            <p className="text-sm">{record.fields.erhoehung_sonderposten_50 ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Bereinigtes Eigenkapital</Label>
            <p className="text-sm">{record.fields.bereinigtes_ek ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">1. Pensionsrückstellungen</Label>
            <p className="text-sm">{record.fields.pensionsrueckstellungen_lfk ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">2. Verbindlichkeiten (Restlaufzeit &gt; 5 Jahre)</Label>
            <p className="text-sm">{record.fields.verbindl_ueber_5_jahre ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">3. Unterlassene Pensionsrückstellungen</Label>
            <p className="text-sm">{record.fields.unterlassene_pensionsrueckst ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Summe Langfristiges Fremdkapital</Label>
            <p className="text-sm">{record.fields.summe_lfk ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">1. 50% Sonderposten mit Rücklagenanteil</Label>
            <p className="text-sm">{record.fields.sonderposten_50_mfk ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">2. Verbindlichkeiten (Restlaufzeit 1–5 Jahre)</Label>
            <p className="text-sm">{record.fields.verbindl_1_5_jahre ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Summe Mittelfristiges Fremdkapital</Label>
            <p className="text-sm">{record.fields.summe_mfk ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">1. Steuern und sonstige Rückstellungen</Label>
            <p className="text-sm">{record.fields.steuern_sonstige_rueckst_kfk ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">2. Verbindlichkeiten (Restlaufzeit &lt; 1 Jahr)</Label>
            <p className="text-sm">{record.fields.verbindl_unter_1_jahr ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">3. Ausschüttung des Jahresüberschusses</Label>
            <p className="text-sm">{record.fields.ausschuettung_jahresueberschuss ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">4. Passive Rechnungsabgrenzungsposten</Label>
            <p className="text-sm">{record.fields.passive_rap_struktur ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Summe Kurzfristiges Fremdkapital</Label>
            <p className="text-sm">{record.fields.summe_kfk ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Summe Passiva (Strukturbilanz)</Label>
            <p className="text-sm">{record.fields.summe_passiva_struktur ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Bilanzperiode</Label>
            <p className="text-sm">{getBilanzperiodeDisplayName(record.fields.periode_struktur)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">1. Immaterielles Anlagevermögen</Label>
            <p className="text-sm">{record.fields.immat_anlagevermoegen ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
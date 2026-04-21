import type { GuvErfassung, Bilanzperiode } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { IconPencil } from '@tabler/icons-react';

interface GuvErfassungViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: GuvErfassung | null;
  onEdit: (record: GuvErfassung) => void;
  bilanzperiodeList: Bilanzperiode[];
}

export function GuvErfassungViewDialog({ open, onClose, record, onEdit, bilanzperiodeList }: GuvErfassungViewDialogProps) {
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
          <DialogTitle>GuV-Erfassung anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Bilanzperiode</Label>
            <p className="text-sm">{getBilanzperiodeDisplayName(record.fields.periode_guv)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">1. Umsatzerlöse</Label>
            <p className="text-sm">{record.fields.umsatzerloese ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">2. Erhöhung / Verminderung des Bestands an fertigen und unfertigen Erzeugnissen</Label>
            <p className="text-sm">{record.fields.bestandsveraenderung ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">3. Andere aktivierte Eigenleistungen</Label>
            <p className="text-sm">{record.fields.aktivierte_eigenleistung ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">4. Sonstige betriebliche Erträge</Label>
            <p className="text-sm">{record.fields.sonstige_betriebl_ertraege ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gesamtleistung</Label>
            <p className="text-sm">{record.fields.gesamtleistung ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">5. Materialaufwand (gesamt)</Label>
            <p className="text-sm">{record.fields.materialaufwand_gesamt ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">5a. Aufwendungen für Roh-, Hilfs- und Betriebsstoffe sowie bezogene Waren</Label>
            <p className="text-sm">{record.fields.materialaufwand_roh ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">5b. Aufwendungen für bezogene Leistungen</Label>
            <p className="text-sm">{record.fields.materialaufwand_leistungen ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Rohertrag</Label>
            <p className="text-sm">{record.fields.rohertrag ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">6. Personalaufwand (gesamt)</Label>
            <p className="text-sm">{record.fields.personalaufwand_gesamt ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">6a. Löhne und Gehälter</Label>
            <p className="text-sm">{record.fields.loehne_gehaelter ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">6b. Soziale Abgaben und Aufwendungen für Altersversorgung</Label>
            <p className="text-sm">{record.fields.soziale_abgaben ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">7. Abschreibungen (gesamt)</Label>
            <p className="text-sm">{record.fields.abschreibungen_gesamt ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">7a. Abschreibungen auf immaterielle Vermögensgegenstände und Sachanlagen</Label>
            <p className="text-sm">{record.fields.abschreibungen_av ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">7b. Abschreibungen auf Umlaufvermögen (außergewöhnlich)</Label>
            <p className="text-sm">{record.fields.abschreibungen_uv ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">8. Sonstige betriebliche Aufwendungen</Label>
            <p className="text-sm">{record.fields.sonstige_betriebl_aufwendungen ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Bereinigtes Betriebsergebnis</Label>
            <p className="text-sm">{record.fields.bereinigtes_betriebsergebnis ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">9. Erträge aus Beteiligungen</Label>
            <p className="text-sm">{record.fields.ertraege_beteiligungen ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">10. Erträge aus anderen Wertpapieren und Ausleihungen des Finanz-AV</Label>
            <p className="text-sm">{record.fields.ertraege_wertpapiere_av ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">11. Sonstige Zinsen und ähnliche Erträge</Label>
            <p className="text-sm">{record.fields.sonstige_zinsen_ertraege ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">12. Zinsen und ähnliche Aufwendungen</Label>
            <p className="text-sm">{record.fields.zinsen_aufwendungen ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">13. Abschreibungen auf Finanzanlagen und Wertpapiere des UV</Label>
            <p className="text-sm">{record.fields.abschreibungen_finanzanlagen ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">14. Ergebnis der gewöhnlichen Geschäftstätigkeit</Label>
            <p className="text-sm">{record.fields.ergebnis_gewoehnl_geschaeft ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">15. Außerordentliche Erträge</Label>
            <p className="text-sm">{record.fields.ausserordentl_ertraege ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">16. Außerordentliche Aufwendungen</Label>
            <p className="text-sm">{record.fields.ausserordentl_aufwendungen ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">17. Außerordentliches Ergebnis</Label>
            <p className="text-sm">{record.fields.ausserordentl_ergebnis ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">18. Steuern vom Einkommen und Ertrag</Label>
            <p className="text-sm">{record.fields.steuern_einkommen_ertrag ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">19. Sonstige Steuern</Label>
            <p className="text-sm">{record.fields.sonstige_steuern ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">20. Jahresüberschuss / Jahresfehlbetrag</Label>
            <p className="text-sm">{record.fields.jahresueberschuss ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
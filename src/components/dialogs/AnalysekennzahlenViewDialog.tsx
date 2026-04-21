import type { Analysekennzahlen, Bilanzperiode } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { IconPencil } from '@tabler/icons-react';

interface AnalysekennzahlenViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: Analysekennzahlen | null;
  onEdit: (record: Analysekennzahlen) => void;
  bilanzperiodeList: Bilanzperiode[];
}

export function AnalysekennzahlenViewDialog({ open, onClose, record, onEdit, bilanzperiodeList }: AnalysekennzahlenViewDialogProps) {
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
          <DialogTitle>Analysekennzahlen anzeigen</DialogTitle>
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
            <p className="text-sm">{getBilanzperiodeDisplayName(record.fields.periode_kennzahlen)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">1. Anlagevermögensintensität</Label>
            <p className="text-sm">{record.fields.anlagevermoegensintensitaet ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">2. Umlaufvermögensintensität</Label>
            <p className="text-sm">{record.fields.umlaufvermoegensintensitaet ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">3. Vermögensstruktur</Label>
            <p className="text-sm">{record.fields.vermoegensstruktur ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">4. Intensität von AV und Vorräten</Label>
            <p className="text-sm">{record.fields.intensitaet_av_vorraete ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">5. Vorratsquote für Roh-, Hilfs- und Betriebsstoffe</Label>
            <p className="text-sm">{record.fields.vorratsquote_rhb ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">6. Vorratsquote für fertige und unfertige Erzeugnisse</Label>
            <p className="text-sm">{record.fields.vorratsquote_erzeugnisse ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">7. Umschlaghäufigkeit des Gesamtkapitals</Label>
            <p className="text-sm">{record.fields.umschlaghaeufigkeit_gesamtkapital ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">8. Bindungsdauer des Gesamtkapitals (Tage)</Label>
            <p className="text-sm">{record.fields.bindungsdauer_gesamtkapital ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">9. Reichweite der Erzeugnisse</Label>
            <p className="text-sm">{record.fields.reichweite_erzeugnisse ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">10. Umschlagshäufigkeit der RHB</Label>
            <p className="text-sm">{record.fields.umschlagshaeufigkeit_rhb ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">11. Lagerdauer der RHB (Tage)</Label>
            <p className="text-sm">{record.fields.lagerdauer_rhb ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">12. Umschlagshäufigkeit der Erzeugnisse</Label>
            <p className="text-sm">{record.fields.umschlagshaeufigkeit_erzeugnisse ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">13. Debitorenumschlag</Label>
            <p className="text-sm">{record.fields.debitorenumschlag ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">14. Kundenziel (Tage)</Label>
            <p className="text-sm">{record.fields.kundenziel ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">1. Eigenkapitalquote</Label>
            <p className="text-sm">{record.fields.eigenkapitalquote ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">2. Fremdkapitalquote</Label>
            <p className="text-sm">{record.fields.fremdkapitalquote ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">3. Verschuldungsgrad</Label>
            <p className="text-sm">{record.fields.verschuldungsgrad ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">4. Kreditorenumschlag</Label>
            <p className="text-sm">{record.fields.kreditorenumschlag ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">5. Lieferantenziel (Tage)</Label>
            <p className="text-sm">{record.fields.lieferantenziel ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">1. Goldene Bilanzregel i.e.S.</Label>
            <p className="text-sm">{record.fields.goldene_bilanzregel_ies ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">2. Goldene Bilanzregel i.w.S.</Label>
            <p className="text-sm">{record.fields.goldene_bilanzregel_iws ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">3. Anlagedeckungsgrad 3</Label>
            <p className="text-sm">{record.fields.anlagedeckungsgrad_3 ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">4. Deckungsgrad des gebundenen Vermögens</Label>
            <p className="text-sm">{record.fields.deckungsgrad_geb_vermoegen ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">5. Liquidität 1. Grades</Label>
            <p className="text-sm">{record.fields.liquiditaet_1_grad ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">6. Liquidität 2. Grades</Label>
            <p className="text-sm">{record.fields.liquiditaet_2_grad ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">7. Liquidität 3. Grades</Label>
            <p className="text-sm">{record.fields.liquiditaet_3_grad ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">8. Working Capital</Label>
            <p className="text-sm">{record.fields.working_capital ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">1. Jahresüberschuss / -fehlbetrag</Label>
            <p className="text-sm">{record.fields.jahresueberschuss_cf ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">2. Abschreibungen</Label>
            <p className="text-sm">{record.fields.abschreibungen_cf ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">3. Zuschreibungen</Label>
            <p className="text-sm">{record.fields.zuschreibungen_cf ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">4. Veränderung der Rückstellungen für Pensionen</Label>
            <p className="text-sm">{record.fields.veraenderung_pensionsrueckst ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">5. Veränderung anderer langfristiger Rückstellungen</Label>
            <p className="text-sm">{record.fields.veraenderung_langfr_rueckst ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">6. Veränderung der Sonderposten mit Rücklageanteil</Label>
            <p className="text-sm">{record.fields.veraenderung_sonderposten ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">7. Andere nicht zahlungswirksame Erträge</Label>
            <p className="text-sm">{record.fields.nicht_zahlungswirksame_ertraege ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">8. Andere nicht zahlungswirksame Aufwendungen</Label>
            <p className="text-sm">{record.fields.nicht_zahlungswirksame_aufwend ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Cash-Flow</Label>
            <p className="text-sm">{record.fields.cashflow ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Cash-Flow-Umsatzrate</Label>
            <p className="text-sm">{record.fields.cashflow_umsatzrate ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Dynamischer Verschuldungsgrad</Label>
            <p className="text-sm">{record.fields.dynamischer_verschuldungsgrad ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">1. Eigenkapitalrentabilität</Label>
            <p className="text-sm">{record.fields.eigenkapitalrentabilitaet ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">2. Gesamtkapitalrentabilität</Label>
            <p className="text-sm">{record.fields.gesamtkapitalrentabilitaet ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">3. Umsatzrentabilität</Label>
            <p className="text-sm">{record.fields.umsatzrentabilitaet ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">4. Cash-Flow Eigenkapitalrentabilität</Label>
            <p className="text-sm">{record.fields.cashflow_ek_rentabilitaet ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">5. Cash-Flow Umsatzrentabilität</Label>
            <p className="text-sm">{record.fields.cashflow_umsatzrentabilitaet ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">1. Personalintensität</Label>
            <p className="text-sm">{record.fields.personalintensitaet ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">2. Materialintensität</Label>
            <p className="text-sm">{record.fields.materialintensitaet ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
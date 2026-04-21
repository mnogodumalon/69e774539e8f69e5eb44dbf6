import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

declare global {
  namespace JSX {
    interface IntrinsicElements {
      'altcha-widget': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement> & {
        challengeurl?: string;
        auto?: string;
        hidelogo?: boolean;
        hidefooter?: boolean;
      }, HTMLElement>;
    }
  }
}

// Empty PROXY_BASE → relative URLs (dashboard and form-proxy share the domain).
const PROXY_BASE = '';
const APP_ID = '69e7742195fa2bf906cd98ff';
const SUBMIT_PATH = `/rest/apps/${APP_ID}/records`;
const ALTCHA_SCRIPT_SRC = 'https://cdn.jsdelivr.net/npm/altcha/dist/altcha.min.js';

async function submitPublicForm(fields: Record<string, unknown>, captchaToken: string) {
  const res = await fetch(`${PROXY_BASE}/api${SUBMIT_PATH}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Captcha-Token': captchaToken,
    },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(err || 'Submission failed');
  }
  return res.json();
}


function cleanFields(fields: Record<string, unknown>): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (value == null) continue;
    if (typeof value === 'object' && !Array.isArray(value) && 'key' in (value as any)) {
      cleaned[key] = (value as any).key;
    } else if (Array.isArray(value)) {
      cleaned[key] = value.map(item =>
        typeof item === 'object' && item !== null && 'key' in item ? item.key : item
      );
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

export default function PublicFormAktivaErfassung() {
  const [fields, setFields] = useState<Record<string, any>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const captchaRef = useRef<HTMLElement | null>(null);

  // Load the ALTCHA web component script once per page.
  useEffect(() => {
    if (document.querySelector(`script[src="${ALTCHA_SCRIPT_SRC}"]`)) return;
    const s = document.createElement('script');
    s.src = ALTCHA_SCRIPT_SRC;
    s.defer = true;
    document.head.appendChild(s);
  }, []);

  useEffect(() => {
    const hash = window.location.hash;
    const qIdx = hash.indexOf('?');
    if (qIdx === -1) return;
    const params = new URLSearchParams(hash.slice(qIdx + 1));
    const prefill: Record<string, any> = {};
    params.forEach((value, key) => { prefill[key] = value; });
    if (Object.keys(prefill).length) setFields(prev => ({ ...prefill, ...prev }));
  }, []);

  function readCaptchaToken(): string | null {
    const el = captchaRef.current as any;
    if (!el) return null;
    return el.value || el.getAttribute('value') || null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const token = readCaptchaToken();
    if (!token) {
      setError('Bitte warte auf die Spam-Prüfung und versuche es erneut.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await submitPublicForm(cleanFields(fields), token);
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || 'Etwas ist schiefgelaufen. Bitte versuche es erneut.');
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center space-y-4 max-w-md">
          <div className="h-16 w-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
            <svg className="h-8 w-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-xl font-bold">Vielen Dank!</h2>
          <p className="text-muted-foreground">Deine Eingabe wurde erfolgreich übermittelt.</p>
          <Button variant="outline" className="mt-4" onClick={() => { setSubmitted(false); setFields({}); }}>
            Weitere Eingabe
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-foreground">Aktiva-Erfassung — Formular</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 bg-card rounded-xl border border-border p-6 shadow-md">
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

          <altcha-widget
            ref={captchaRef as any}
            challengeurl={`${PROXY_BASE}/api/_challenge?path=${encodeURIComponent(SUBMIT_PATH)}`}
            auto="onsubmit"
            hidefooter
          />

          {error && (
            <div className="text-sm text-destructive bg-destructive/10 rounded-lg p-3">
              {error}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? 'Wird gesendet...' : 'Absenden'}
          </Button>
        </form>

        <p className="text-xs text-muted-foreground text-center mt-4">
          Powered by Klar
        </p>
      </div>
    </div>
  );
}

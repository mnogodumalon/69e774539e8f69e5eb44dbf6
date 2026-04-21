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
const APP_ID = '69e7742781081252bbac205e';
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

export default function PublicFormAnalysekennzahlen() {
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
          <h1 className="text-2xl font-bold text-foreground">Analysekennzahlen — Formular</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 bg-card rounded-xl border border-border p-6 shadow-md">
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

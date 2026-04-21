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
const APP_ID = '69e77423c06e73b413bcceac';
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

export default function PublicFormPassivaErfassung() {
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
          <h1 className="text-2xl font-bold text-foreground">Passiva-Erfassung — Formular</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 bg-card rounded-xl border border-border p-6 shadow-md">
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

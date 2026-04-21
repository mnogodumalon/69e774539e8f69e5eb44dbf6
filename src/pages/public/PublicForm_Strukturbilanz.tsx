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
const APP_ID = '69e7742503fdf6b370f134b6';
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

export default function PublicFormStrukturbilanz() {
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
          <h1 className="text-2xl font-bold text-foreground">Strukturbilanz — Formular</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 bg-card rounded-xl border border-border p-6 shadow-md">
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
            <Label htmlFor="immat_anlagevermoegen">1. Immaterielles Anlagevermögen</Label>
            <Input
              id="immat_anlagevermoegen"
              type="number"
              value={fields.immat_anlagevermoegen ?? ''}
              onChange={e => setFields(f => ({ ...f, immat_anlagevermoegen: e.target.value ? Number(e.target.value) : undefined }))}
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

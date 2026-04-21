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
const APP_ID = '69e77424b57c66901cc34883';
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

export default function PublicFormGuvErfassung() {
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
          <h1 className="text-2xl font-bold text-foreground">GuV-Erfassung — Formular</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 bg-card rounded-xl border border-border p-6 shadow-md">
          <div className="space-y-2">
            <Label htmlFor="umsatzerloese">1. Umsatzerlöse</Label>
            <Input
              id="umsatzerloese"
              type="number"
              value={fields.umsatzerloese ?? ''}
              onChange={e => setFields(f => ({ ...f, umsatzerloese: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bestandsveraenderung">2. Erhöhung / Verminderung des Bestands an fertigen und unfertigen Erzeugnissen</Label>
            <Input
              id="bestandsveraenderung"
              type="number"
              value={fields.bestandsveraenderung ?? ''}
              onChange={e => setFields(f => ({ ...f, bestandsveraenderung: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="aktivierte_eigenleistung">3. Andere aktivierte Eigenleistungen</Label>
            <Input
              id="aktivierte_eigenleistung"
              type="number"
              value={fields.aktivierte_eigenleistung ?? ''}
              onChange={e => setFields(f => ({ ...f, aktivierte_eigenleistung: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sonstige_betriebl_ertraege">4. Sonstige betriebliche Erträge</Label>
            <Input
              id="sonstige_betriebl_ertraege"
              type="number"
              value={fields.sonstige_betriebl_ertraege ?? ''}
              onChange={e => setFields(f => ({ ...f, sonstige_betriebl_ertraege: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="gesamtleistung">Gesamtleistung</Label>
            <Input
              id="gesamtleistung"
              type="number"
              value={fields.gesamtleistung ?? ''}
              onChange={e => setFields(f => ({ ...f, gesamtleistung: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="materialaufwand_gesamt">5. Materialaufwand (gesamt)</Label>
            <Input
              id="materialaufwand_gesamt"
              type="number"
              value={fields.materialaufwand_gesamt ?? ''}
              onChange={e => setFields(f => ({ ...f, materialaufwand_gesamt: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="materialaufwand_roh">5a. Aufwendungen für Roh-, Hilfs- und Betriebsstoffe sowie bezogene Waren</Label>
            <Input
              id="materialaufwand_roh"
              type="number"
              value={fields.materialaufwand_roh ?? ''}
              onChange={e => setFields(f => ({ ...f, materialaufwand_roh: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="materialaufwand_leistungen">5b. Aufwendungen für bezogene Leistungen</Label>
            <Input
              id="materialaufwand_leistungen"
              type="number"
              value={fields.materialaufwand_leistungen ?? ''}
              onChange={e => setFields(f => ({ ...f, materialaufwand_leistungen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rohertrag">Rohertrag</Label>
            <Input
              id="rohertrag"
              type="number"
              value={fields.rohertrag ?? ''}
              onChange={e => setFields(f => ({ ...f, rohertrag: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="personalaufwand_gesamt">6. Personalaufwand (gesamt)</Label>
            <Input
              id="personalaufwand_gesamt"
              type="number"
              value={fields.personalaufwand_gesamt ?? ''}
              onChange={e => setFields(f => ({ ...f, personalaufwand_gesamt: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="loehne_gehaelter">6a. Löhne und Gehälter</Label>
            <Input
              id="loehne_gehaelter"
              type="number"
              value={fields.loehne_gehaelter ?? ''}
              onChange={e => setFields(f => ({ ...f, loehne_gehaelter: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="soziale_abgaben">6b. Soziale Abgaben und Aufwendungen für Altersversorgung</Label>
            <Input
              id="soziale_abgaben"
              type="number"
              value={fields.soziale_abgaben ?? ''}
              onChange={e => setFields(f => ({ ...f, soziale_abgaben: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="abschreibungen_gesamt">7. Abschreibungen (gesamt)</Label>
            <Input
              id="abschreibungen_gesamt"
              type="number"
              value={fields.abschreibungen_gesamt ?? ''}
              onChange={e => setFields(f => ({ ...f, abschreibungen_gesamt: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="abschreibungen_av">7a. Abschreibungen auf immaterielle Vermögensgegenstände und Sachanlagen</Label>
            <Input
              id="abschreibungen_av"
              type="number"
              value={fields.abschreibungen_av ?? ''}
              onChange={e => setFields(f => ({ ...f, abschreibungen_av: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="abschreibungen_uv">7b. Abschreibungen auf Umlaufvermögen (außergewöhnlich)</Label>
            <Input
              id="abschreibungen_uv"
              type="number"
              value={fields.abschreibungen_uv ?? ''}
              onChange={e => setFields(f => ({ ...f, abschreibungen_uv: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sonstige_betriebl_aufwendungen">8. Sonstige betriebliche Aufwendungen</Label>
            <Input
              id="sonstige_betriebl_aufwendungen"
              type="number"
              value={fields.sonstige_betriebl_aufwendungen ?? ''}
              onChange={e => setFields(f => ({ ...f, sonstige_betriebl_aufwendungen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bereinigtes_betriebsergebnis">Bereinigtes Betriebsergebnis</Label>
            <Input
              id="bereinigtes_betriebsergebnis"
              type="number"
              value={fields.bereinigtes_betriebsergebnis ?? ''}
              onChange={e => setFields(f => ({ ...f, bereinigtes_betriebsergebnis: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ertraege_beteiligungen">9. Erträge aus Beteiligungen</Label>
            <Input
              id="ertraege_beteiligungen"
              type="number"
              value={fields.ertraege_beteiligungen ?? ''}
              onChange={e => setFields(f => ({ ...f, ertraege_beteiligungen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ertraege_wertpapiere_av">10. Erträge aus anderen Wertpapieren und Ausleihungen des Finanz-AV</Label>
            <Input
              id="ertraege_wertpapiere_av"
              type="number"
              value={fields.ertraege_wertpapiere_av ?? ''}
              onChange={e => setFields(f => ({ ...f, ertraege_wertpapiere_av: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sonstige_zinsen_ertraege">11. Sonstige Zinsen und ähnliche Erträge</Label>
            <Input
              id="sonstige_zinsen_ertraege"
              type="number"
              value={fields.sonstige_zinsen_ertraege ?? ''}
              onChange={e => setFields(f => ({ ...f, sonstige_zinsen_ertraege: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="zinsen_aufwendungen">12. Zinsen und ähnliche Aufwendungen</Label>
            <Input
              id="zinsen_aufwendungen"
              type="number"
              value={fields.zinsen_aufwendungen ?? ''}
              onChange={e => setFields(f => ({ ...f, zinsen_aufwendungen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="abschreibungen_finanzanlagen">13. Abschreibungen auf Finanzanlagen und Wertpapiere des UV</Label>
            <Input
              id="abschreibungen_finanzanlagen"
              type="number"
              value={fields.abschreibungen_finanzanlagen ?? ''}
              onChange={e => setFields(f => ({ ...f, abschreibungen_finanzanlagen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ergebnis_gewoehnl_geschaeft">14. Ergebnis der gewöhnlichen Geschäftstätigkeit</Label>
            <Input
              id="ergebnis_gewoehnl_geschaeft"
              type="number"
              value={fields.ergebnis_gewoehnl_geschaeft ?? ''}
              onChange={e => setFields(f => ({ ...f, ergebnis_gewoehnl_geschaeft: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ausserordentl_ertraege">15. Außerordentliche Erträge</Label>
            <Input
              id="ausserordentl_ertraege"
              type="number"
              value={fields.ausserordentl_ertraege ?? ''}
              onChange={e => setFields(f => ({ ...f, ausserordentl_ertraege: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ausserordentl_aufwendungen">16. Außerordentliche Aufwendungen</Label>
            <Input
              id="ausserordentl_aufwendungen"
              type="number"
              value={fields.ausserordentl_aufwendungen ?? ''}
              onChange={e => setFields(f => ({ ...f, ausserordentl_aufwendungen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ausserordentl_ergebnis">17. Außerordentliches Ergebnis</Label>
            <Input
              id="ausserordentl_ergebnis"
              type="number"
              value={fields.ausserordentl_ergebnis ?? ''}
              onChange={e => setFields(f => ({ ...f, ausserordentl_ergebnis: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="steuern_einkommen_ertrag">18. Steuern vom Einkommen und Ertrag</Label>
            <Input
              id="steuern_einkommen_ertrag"
              type="number"
              value={fields.steuern_einkommen_ertrag ?? ''}
              onChange={e => setFields(f => ({ ...f, steuern_einkommen_ertrag: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sonstige_steuern">19. Sonstige Steuern</Label>
            <Input
              id="sonstige_steuern"
              type="number"
              value={fields.sonstige_steuern ?? ''}
              onChange={e => setFields(f => ({ ...f, sonstige_steuern: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="jahresueberschuss">20. Jahresüberschuss / Jahresfehlbetrag</Label>
            <Input
              id="jahresueberschuss"
              type="number"
              value={fields.jahresueberschuss ?? ''}
              onChange={e => setFields(f => ({ ...f, jahresueberschuss: e.target.value ? Number(e.target.value) : undefined }))}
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

import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Bilanzperiode, AktivaErfassung, PassivaErfassung, GuvErfassung, Strukturbilanz, Analysekennzahlen } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [bilanzperiode, setBilanzperiode] = useState<Bilanzperiode[]>([]);
  const [aktivaErfassung, setAktivaErfassung] = useState<AktivaErfassung[]>([]);
  const [passivaErfassung, setPassivaErfassung] = useState<PassivaErfassung[]>([]);
  const [guvErfassung, setGuvErfassung] = useState<GuvErfassung[]>([]);
  const [strukturbilanz, setStrukturbilanz] = useState<Strukturbilanz[]>([]);
  const [analysekennzahlen, setAnalysekennzahlen] = useState<Analysekennzahlen[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [bilanzperiodeData, aktivaErfassungData, passivaErfassungData, guvErfassungData, strukturbilanzData, analysekennzahlenData] = await Promise.all([
        LivingAppsService.getBilanzperiode(),
        LivingAppsService.getAktivaErfassung(),
        LivingAppsService.getPassivaErfassung(),
        LivingAppsService.getGuvErfassung(),
        LivingAppsService.getStrukturbilanz(),
        LivingAppsService.getAnalysekennzahlen(),
      ]);
      setBilanzperiode(bilanzperiodeData);
      setAktivaErfassung(aktivaErfassungData);
      setPassivaErfassung(passivaErfassungData);
      setGuvErfassung(guvErfassungData);
      setStrukturbilanz(strukturbilanzData);
      setAnalysekennzahlen(analysekennzahlenData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    async function silentRefresh() {
      try {
        const [bilanzperiodeData, aktivaErfassungData, passivaErfassungData, guvErfassungData, strukturbilanzData, analysekennzahlenData] = await Promise.all([
          LivingAppsService.getBilanzperiode(),
          LivingAppsService.getAktivaErfassung(),
          LivingAppsService.getPassivaErfassung(),
          LivingAppsService.getGuvErfassung(),
          LivingAppsService.getStrukturbilanz(),
          LivingAppsService.getAnalysekennzahlen(),
        ]);
        setBilanzperiode(bilanzperiodeData);
        setAktivaErfassung(aktivaErfassungData);
        setPassivaErfassung(passivaErfassungData);
        setGuvErfassung(guvErfassungData);
        setStrukturbilanz(strukturbilanzData);
        setAnalysekennzahlen(analysekennzahlenData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  const bilanzperiodeMap = useMemo(() => {
    const m = new Map<string, Bilanzperiode>();
    bilanzperiode.forEach(r => m.set(r.record_id, r));
    return m;
  }, [bilanzperiode]);

  return { bilanzperiode, setBilanzperiode, aktivaErfassung, setAktivaErfassung, passivaErfassung, setPassivaErfassung, guvErfassung, setGuvErfassung, strukturbilanz, setStrukturbilanz, analysekennzahlen, setAnalysekennzahlen, loading, error, fetchAll, bilanzperiodeMap };
}
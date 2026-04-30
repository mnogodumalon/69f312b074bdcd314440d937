import { useState, useEffect, useMemo, useCallback } from 'react';
import type { AppArchiv, Loeschverwaltung } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [appArchiv, setAppArchiv] = useState<AppArchiv[]>([]);
  const [loeschverwaltung, setLoeschverwaltung] = useState<Loeschverwaltung[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [appArchivData, loeschverwaltungData] = await Promise.all([
        LivingAppsService.getAppArchiv(),
        LivingAppsService.getLoeschverwaltung(),
      ]);
      setAppArchiv(appArchivData);
      setLoeschverwaltung(loeschverwaltungData);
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
        const [appArchivData, loeschverwaltungData] = await Promise.all([
          LivingAppsService.getAppArchiv(),
          LivingAppsService.getLoeschverwaltung(),
        ]);
        setAppArchiv(appArchivData);
        setLoeschverwaltung(loeschverwaltungData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  const appArchivMap = useMemo(() => {
    const m = new Map<string, AppArchiv>();
    appArchiv.forEach(r => m.set(r.record_id, r));
    return m;
  }, [appArchiv]);

  return { appArchiv, setAppArchiv, loeschverwaltung, setLoeschverwaltung, loading, error, fetchAll, appArchivMap };
}
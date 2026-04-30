import type { EnrichedLoeschverwaltung } from '@/types/enriched';
import type { AppArchiv, Loeschverwaltung } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface LoeschverwaltungMaps {
  appArchivMap: Map<string, AppArchiv>;
}

export function enrichLoeschverwaltung(
  loeschverwaltung: Loeschverwaltung[],
  maps: LoeschverwaltungMaps
): EnrichedLoeschverwaltung[] {
  return loeschverwaltung.map(r => ({
    ...r,
    archivierte_appName: resolveDisplay(r.fields.archivierte_app, maps.appArchivMap, 'app_name'),
  }));
}

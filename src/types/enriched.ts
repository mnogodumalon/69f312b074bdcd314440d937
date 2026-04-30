import type { Loeschverwaltung } from './app';

export type EnrichedLoeschverwaltung = Loeschverwaltung & {
  archivierte_appName: string;
};

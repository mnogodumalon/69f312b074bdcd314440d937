// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface AppArchiv {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    app_name?: string;
    app_identifier?: string;
    app_beschreibung?: string;
    bereich?: string;
    eigentuemer_vorname?: string;
    eigentuemer_nachname?: string;
    eigentuemer_email?: string;
    erstellungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    letzte_nutzung?: string; // Format: YYYY-MM-DD oder ISO String
    archivierungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    archivierungsgrund?: LookupValue;
    abloesung?: string;
    anzahl_datensaetze?: number;
    archiv_status?: LookupValue;
    bemerkungen?: string;
  };
}

export interface Loeschverwaltung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    archivierte_app?: string; // applookup -> URL zu 'AppArchiv' Record
    antragsteller_vorname?: string;
    antragsteller_nachname?: string;
    antragsteller_email?: string;
    antragsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    antrag_begruendung?: string;
    genehmigt_vorname?: string;
    genehmigt_nachname?: string;
    genehmigungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    geplantes_loeschdatum?: string; // Format: YYYY-MM-DD oder ISO String
    tatsaechliches_loeschdatum?: string; // Format: YYYY-MM-DD oder ISO String
    loeschstatus?: LookupValue;
    bemerkungen_loeschung?: string;
  };
}

export const APP_IDS = {
  APP_ARCHIV: '69f312940862650f3393b895',
  LOESCHVERWALTUNG: '69f312979002b98a5a761c3e',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'app_archiv': {
    archivierungsgrund: [{ key: "veraltet", label: "Veraltet" }, { key: "abgeloest", label: "Abgelöst durch neue LivingApp" }, { key: "nicht_benoetigt", label: "Nicht mehr benötigt" }, { key: "projekt_beendet", label: "Projekt beendet" }, { key: "sonstiges", label: "Sonstiges" }],
    archiv_status: [{ key: "archiviert", label: "Archiviert" }, { key: "zur_loeschung", label: "Zur Löschung vorgesehen" }, { key: "geloescht", label: "Gelöscht" }],
  },
  'loeschverwaltung': {
    loeschstatus: [{ key: "beantragt", label: "Beantragt" }, { key: "genehmigt", label: "Genehmigt" }, { key: "abgelehnt", label: "Abgelehnt" }, { key: "durchgefuehrt", label: "Durchgeführt" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'app_archiv': {
    'app_name': 'string/text',
    'app_identifier': 'string/text',
    'app_beschreibung': 'string/textarea',
    'bereich': 'string/text',
    'eigentuemer_vorname': 'string/text',
    'eigentuemer_nachname': 'string/text',
    'eigentuemer_email': 'string/email',
    'erstellungsdatum': 'date/date',
    'letzte_nutzung': 'date/date',
    'archivierungsdatum': 'date/date',
    'archivierungsgrund': 'lookup/select',
    'abloesung': 'string/text',
    'anzahl_datensaetze': 'number',
    'archiv_status': 'lookup/select',
    'bemerkungen': 'string/textarea',
  },
  'loeschverwaltung': {
    'archivierte_app': 'applookup/select',
    'antragsteller_vorname': 'string/text',
    'antragsteller_nachname': 'string/text',
    'antragsteller_email': 'string/email',
    'antragsdatum': 'date/date',
    'antrag_begruendung': 'string/textarea',
    'genehmigt_vorname': 'string/text',
    'genehmigt_nachname': 'string/text',
    'genehmigungsdatum': 'date/date',
    'geplantes_loeschdatum': 'date/date',
    'tatsaechliches_loeschdatum': 'date/date',
    'loeschstatus': 'lookup/select',
    'bemerkungen_loeschung': 'string/textarea',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateAppArchiv = StripLookup<AppArchiv['fields']>;
export type CreateLoeschverwaltung = StripLookup<Loeschverwaltung['fields']>;
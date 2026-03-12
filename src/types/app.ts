// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Notizen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    titel?: string;
    inhalt?: string;
    erstellt_am?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export interface NotizErstellen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    notiz_titel?: string;
    notiz_inhalt?: string;
  };
}

export const APP_IDS = {
  NOTIZEN: '69b293381f5820adffa3b057',
  NOTIZ_ERSTELLEN: '69b2933b0f924b945433987a',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'notizen': {
    'titel': 'string/text',
    'inhalt': 'string/textarea',
    'erstellt_am': 'date/datetimeminute',
  },
  'notiz_erstellen': {
    'notiz_titel': 'string/text',
    'notiz_inhalt': 'string/textarea',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateNotizen = StripLookup<Notizen['fields']>;
export type CreateNotizErstellen = StripLookup<NotizErstellen['fields']>;
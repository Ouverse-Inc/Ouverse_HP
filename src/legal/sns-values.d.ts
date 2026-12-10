/* sns-values.js の型（sns-values.js は Node のスクリプトからも読むので、型を付けない JS で書いている） */

type Key = 'providerName' | 'providerAddress' | 'providerPrivacyOfficer' | 'effectiveDate';

export declare const SNS_LEGAL_VALUES: Record<Key, string | null>;
export declare const SNS_LEGAL_MISSING: string[];
export declare const SNS_LEGAL: Record<Key, string>;

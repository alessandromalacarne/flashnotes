export interface LocaleOption {
  code: string;
  label: string;
}

// Adding a locale here switches the language selector on automatically; the
// matching dictionary goes into ./index.ts.
export const supportedLocales: readonly LocaleOption[] = [
  { code: 'en', label: 'English' },
  { code: 'pt-BR', label: 'Português (Brasil)' },
];

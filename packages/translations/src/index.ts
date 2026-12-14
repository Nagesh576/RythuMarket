import type { SupportedLanguage } from '@rythumarket/types';
import { en, type TranslationDictionary } from './en';
import { te } from './te';

export { en, te, type TranslationDictionary };

export const dictionaries: Record<SupportedLanguage, TranslationDictionary> = {
  en,
  te,
};

export function getDictionary(lang: SupportedLanguage = 'en'): TranslationDictionary {
  return dictionaries[lang] ?? en;
}

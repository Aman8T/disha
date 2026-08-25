import { describe, expect, it } from 'vitest';
import { dictionaries } from '../lib/i18n';

describe('interface localization', () => {
  it('provides four working prompts and all visible labels in every locale', () => {
    for (const dictionary of Object.values(dictionaries)) {
      expect(dictionary.examples).toHaveLength(4);
      for (const [key, value] of Object.entries(dictionary)) {
        if (key === 'examples') continue;
        expect(String(value).trim().length).toBeGreaterThan(0);
      }
    }
  });
});

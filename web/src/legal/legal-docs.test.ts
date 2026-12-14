/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { privacyEn } from './privacy.en';
import { privacyPtBr } from './privacy.pt-br';
import { renderPrivacyFile, renderTermsFile } from './render-markdown';
import { termsEn } from './terms.en';
import { termsPtBr } from './terms.pt-br';

function readRootFile(name: string): string {
  // Vitest runs with the web package as cwd; the root documents live one
  // level above it in the repository checkout.
  return readFileSync(resolve(process.cwd(), '..', name), 'utf8');
}

describe('root legal documents', () => {
  it('keeps PRIVACY.md generated from the web legal source', () => {
    expect(readRootFile('PRIVACY.md')).toBe(
      renderPrivacyFile(privacyPtBr, privacyEn),
    );
  });

  it('keeps TERMS.md generated from the web legal source', () => {
    expect(readRootFile('TERMS.md')).toBe(renderTermsFile(termsPtBr, termsEn));
  });
});

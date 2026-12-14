// Generates the root PRIVACY.md and TERMS.md from the web legal source in
// web/src/legal/*.ts (the text the hosted pages serve). Node >= 24 is
// required: it strips types when importing the .ts data and renderer.
// Run from the repository root: node scripts/gen-legal-docs.mjs
// A web test (src/legal/legal-docs.test.ts) fails when the generated files
// drift from the source, so regenerate after editing web/src/legal/*.ts.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderPrivacyFile, renderTermsFile } from '../web/src/legal/render-markdown.ts';
import { privacyEn } from '../web/src/legal/privacy.en.ts';
import { privacyPtBr } from '../web/src/legal/privacy.pt-br.ts';
import { termsEn } from '../web/src/legal/terms.en.ts';
import { termsPtBr } from '../web/src/legal/terms.pt-br.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

writeFileSync(
  join(root, 'PRIVACY.md'),
  renderPrivacyFile(privacyPtBr, privacyEn),
);
writeFileSync(join(root, 'TERMS.md'), renderTermsFile(termsPtBr, termsEn));
console.log('wrote PRIVACY.md and TERMS.md');

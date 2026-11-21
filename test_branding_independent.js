const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const productionFiles = [
  'admin.html',
  'server.js',
  'approval_cycle.js',
  'brand-spec.md',
  ...fs.readdirSync(path.join(root, 'public'))
    .filter((name) => /\.(html|css|js|json|webmanifest)$/i.test(name))
    .map((name) => `public/${name}`),
];

const forbidden = /وصلني|wasselni|wasselny|waslni|شركة رحلاتي|WASLNI NOW|Waslni Now|فرسان التيربو|support@trips\.com|الرياض، المملكة العربية السعودية|onrender\.com|manus\.computer/i;
for (const file of productionFiles) {
  const text = fs.readFileSync(path.join(root, file), 'utf8');
  assert.doesNotMatch(text, forbidden, `${file} exposes inherited branding or host`);
}

const server = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
assert.match(server, /const COMPANY_BRAND_NAME = "♛『الاتحاد 𝒜𝐿𝐼𝒯𝒯𝐼𝐻𝒜𝒟"/);
assert.match(server, /const COMPANY_BRAND_ENGLISH = "♛『الاتحاد 𝒜𝐿𝐼𝒯𝒯𝐼𝐻𝒜𝒟"/);
assert.match(server, /const GROUP_BRAND_IMAGE_URL = process\.env\.GROUP_BRAND_IMAGE_URL\?\.trim\(\) \|\| ""/);
assert.match(server, /if \(GROUP_BRAND_IMAGE_URL && !media\)/);

const setup = fs.readFileSync(path.join(root, 'public/whatsapp-setup.html'), 'utf8');
assert.match(setup, /id="groupName" value=""/);
assert.doesNotMatch(setup, /readonly value=/);

console.log('independent ♛『الاتحاد 𝒜𝐿𝐼𝒯𝒯𝐼𝐻𝒜𝒟 branding guardrails: PASS');

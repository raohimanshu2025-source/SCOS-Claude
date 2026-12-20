// Handing the software to a city's IT team: they must be able to install it on their own network with their own
// certificate (or none, for a trial), know which code they checked, and find one page that says how to check it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const file = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const sh = file('deploy/setup-public-demo.sh');

test('the setup script offers three certificate choices and refuses anything else', () => {
  assert.match(sh, /DX_TLS=\$\{DX_TLS:-letsencrypt\}/, "Let's Encrypt stays the default, so the live demo updates as before");
  assert.match(sh, /letsencrypt\|own\|internal\) ;; \*\) echo "DX_TLS must be/);
  assert.match(sh, /if \[ "\$DX_TLS" = letsencrypt \]; then\n[\s\S]*certbot certonly[\s\S]*elif \[ "\$DX_TLS" = own \]; then\n  cp -L "\$DX_TLS_CERT_FILE" "\$DIR\/tls\/fullchain\.pem"/);
  assert.match(sh, /With DX_TLS=own, set DX_TLS_CERT_FILE/, 'own certificate without files stops with a clear message');
  assert.match(sh, /hostname -I/, 'internal mode uses the address on the office network, not the internet address');
  execFileSync('bash', ['-n', fileURLToPathSafe('deploy/setup-public-demo.sh')]);
});

test('the certificate choice is kept in .env, so later compose commands start the server the same way', () => {
  const m = sh.match(/^setenv\(\) \{.*\}$/m);
  assert.ok(m, 'setenv helper');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dx-env-'));
  fs.writeFileSync(path.join(dir, '.env'), 'DX_DOMAIN=old\nDX_SEED_PASSWORD=x\nDX_PUBLIC_TLS_CERT=/tls/fullchain.pem\n');
  execFileSync('bash', ['-c', `DIR=${dir}; ${m[0]}; setenv DX_DOMAIN 10.1.2.3; setenv DX_PUBLIC_TLS_CERT ""; setenv DX_PUBLIC_TLS_CERT ""`]);
  const env = fs.readFileSync(path.join(dir, '.env'), 'utf8');
  assert.equal(env, 'DX_SEED_PASSWORD=x\nDX_DOMAIN=10.1.2.3\nDX_PUBLIC_TLS_CERT=\n', 'replaced, not repeated; other lines kept');
  fs.rmSync(dir, { recursive: true });
  assert.match(sh, /if \[ "\$DX_TLS" = internal \]; then setenv DX_PUBLIC_TLS_CERT ""; setenv DX_PUBLIC_TLS_KEY ""; else setenv DX_PUBLIC_TLS_CERT \/tls\/fullchain\.pem/);
  const y = file('deploy/docker-compose.public.yml');
  assert.match(y, /DX_PUBLIC_TLS_CERT: \$\{DX_PUBLIC_TLS_CERT-\/tls\/fullchain\.pem\}/, 'an empty value (internal) stays empty; unset keeps the old default');
  assert.match(y, /DX_PUBLIC_TLS_KEY: \$\{DX_PUBLIC_TLS_KEY-\/tls\/privkey\.pem\}/);
});

test('the script prints the address and the exact software version at the end', () => {
  assert.match(sh, /echo "Site address now: https:\/\/\$DX_DOMAIN"/);
  assert.match(sh, /Software version: \$\(git -C "\$DIR\/src" rev-parse --short HEAD\)/);
});

test('one handover page tells city IT how to install, check and what is missing, honestly', () => {
  const h = file('docs/HANDOVER_FOR_CITY_IT.md');
  for (const s of ['DX_TLS=internal', 'DX_TLS=own', 'npm test', 'synthetic demo data', 'not a live, certified or approved', 'CERT-In', 'Digital Personal Data Protection Act', 'MoU', 'Apache-2.0', 'visitor login'])
    assert.ok(h.includes(s), 'handover page mentions ' + s);
  assert.doesNotMatch(h, /\bcertified by\b|\bapproved by the\b|\bproven\b/i);
  for (const [, link] of h.matchAll(/\]\(([A-Z_]+\.md)\)/g)) assert.ok(fs.existsSync(new URL('../docs/' + link, import.meta.url)), link + ' exists');
  assert.match(file('README.md'), /\[docs\/HANDOVER_FOR_CITY_IT\.md\]\(docs\/HANDOVER_FOR_CITY_IT\.md\)/);
});

function fileURLToPathSafe(f) { return new URL('../' + f, import.meta.url).pathname; }

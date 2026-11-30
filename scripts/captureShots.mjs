import { chromium } from 'playwright-core';
import { copyFileSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'shots');
mkdirSync(out, { recursive: true });
const BASE = process.env.BASE ?? 'http://127.0.0.1:5190/';
const errors = [];

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });

async function fresh(w, h, extras = {}) {
  const ctx = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: 1,
    hasTouch: w <= 400,
    isMobile: w <= 400,
    ...extras,
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 240)); });
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    localStorage.removeItem('mpbPrototype.v1');
    localStorage.removeItem('mpbPrototype.v2');
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  return { ctx, page };
}

const go = async (page, hash) => {
  await page.evaluate((h) => { window.location.hash = h; }, hash);
  await page.waitForTimeout(350);
};

const shot = (page, name) => page.screenshot({ path: join(out, `${name}.png`) });

const { ctx: desk, page: d } = await fresh(1440, 900);
await d.waitForSelector('h1');
await shot(d, 'journal_desktop');
await shot(d, 'journalVisibility_desktop');

await d.getByRole('button', { name: 'Filters' }).click();
await d.waitForTimeout(200);
await shot(d, 'journalFilters_desktop');
await d.getByRole('button', { name: 'Filters' }).click();

await go(d, '#/new');
await d.waitForSelector('.titleInput');
await d.waitForSelector('.visHint');
await d.waitForTimeout(200);
await shot(d, 'editorVisibility_desktop');

await go(d, '#/new?focus=impact');
await d.waitForSelector('.titleInput');
await d.waitForTimeout(200);
await shot(d, 'editorImpact_desktop');

await go(d, '#/entries/e-014');
await d.waitForSelector('h1');
await d.waitForTimeout(200);
await shot(d, 'detailAddImpact_desktop');

// Cycle and brief first, so a later delete toast cannot leak into them
await go(d, '#/cycle');
await d.waitForSelector('h1');
await d.waitForTimeout(200);
await shot(d, 'cycle_desktop');

await d.getByRole('radio', { name: 'Index' }).click();
await d.waitForTimeout(250);
await shot(d, 'cycleIndex_desktop');

await d.getByRole('button', { name: 'Expand Implemented the first version of MPB' }).click();
await d.waitForSelector('.indexItem.is-open .indexDetail');
await d.locator('.indexItem.is-open').evaluate((el) => el.scrollIntoView({ block: 'start', inline: 'nearest' }));
await d.waitForTimeout(280);
await shot(d, 'cycleIndexExpanded_desktop');

await go(d, '#/export');
await d.waitForSelector('.briefPreview');
await d.waitForTimeout(200);
await shot(d, 'briefExport_desktop');

await go(d, '#/u/arthur');
await d.waitForSelector('.profileHead h1');
await d.evaluate(() => window.scrollTo(0, 0));
await d.waitForTimeout(250);
await shot(d, 'profileOwner_desktop');

await go(d, '#/entries/e-015');
await d.waitForSelector('h1');
await d.getByRole('button', { name: 'Delete' }).click();
await d.waitForSelector('[role="dialog"]');
await d.waitForTimeout(280);
await shot(d, 'deleteModal_desktop');
await d.getByRole('button', { name: 'Delete entry' }).click();
await d.waitForSelector('.toastWrap.is-on');
await d.waitForTimeout(280);
await shot(d, 'deleteToast_desktop');

await desk.close();

const { ctx: auth, page: a } = await fresh(1440, 900);
await a.evaluate(() => {
  const raw = localStorage.getItem('mpbPrototype.v2');
  const data = raw ? JSON.parse(raw) : {};
  data.sessionUserId = null;
  localStorage.setItem('mpbPrototype.v2', JSON.stringify(data));
});
await a.reload({ waitUntil: 'networkidle' });
await go(a, '#/u/arthur');
await a.waitForSelector('.profileHead h1');
await a.waitForTimeout(250);
await shot(a, 'profileVisitor_desktop');

await go(a, '#/signin');
await a.waitForSelector('.authCard h1');
await a.waitForTimeout(200);
await shot(a, 'signIn_desktop');

await a.evaluate(() => {
  const raw = localStorage.getItem('mpbPrototype.v2');
  const data = raw ? JSON.parse(raw) : { accounts: [], journals: {} };
  const id = 'u-pending';
  data.accounts = (data.accounts ?? []).filter((acc) => acc.id !== id);
  data.accounts.push({ id, email: 'new@mpb.app', password: 'demo', provider: 'email', profile: null });
  data.journals = data.journals ?? {};
  data.journals[id] = { entries: [], projects: [], settings: { cycles: [], nudgeMode: 'auto', cycleView: 'list', cycleGroupBy: 'project', defaultVisibility: 'public', visibilityHintDismissed: false, defaultOkrPublic: false } };
  data.sessionUserId = id;
  localStorage.setItem('mpbPrototype.v2', JSON.stringify(data));
});
await a.reload({ waitUntil: 'networkidle' });
await a.waitForSelector('.authCard h1');
await a.waitForTimeout(250);
await shot(a, 'onboarding_desktop');
await auth.close();

const { ctx: mob, page: m } = await fresh(390, 844);
await m.waitForSelector('h1');
await m.waitForTimeout(200);
await shot(m, 'journal_mobile');

await m.locator('.fab').click();
await m.waitForSelector('.titleInput');
await m.waitForTimeout(250);
await shot(m, 'editor_mobile');
await shot(m, 'editorVisibility_mobile');
await m.locator('.bodyInput').focus();
await m.waitForTimeout(200);
await shot(m, 'editorToolbar_mobile');

await go(m, '#/cycle');
await m.waitForSelector('h1');
await m.getByRole('radio', { name: 'Index' }).click();
await m.waitForTimeout(250);
await shot(m, 'cycleIndex_mobile');

await go(m, '#/u/arthur');
await m.waitForSelector('.profileHead h1');
await m.waitForTimeout(250);
await shot(m, 'profile_mobile');

await mob.close();

try {
  copyFileSync('/workspace/mpbReview/entradaExcluir.png', join(out, 'deleteModal_before.png'));
  copyFileSync(join(out, 'deleteModal_desktop.png'), join(out, 'deleteModal_after.png'));
  copyFileSync('/workspace/mpbReview/mobileJournal.png', join(out, 'mobileJournal_before.png'));
  copyFileSync(join(out, 'journal_mobile.png'), join(out, 'mobileJournal_after.png'));
} catch (e) {
  errors.push(`before/after copy: ${e.message}`);
}

// Drop the old three-pair comparison shots
for (const f of readdirSync(out)) {
  if (f.startsWith('fontPair')) unlinkSync(join(out, f));
}

await browser.close();
if (errors.length) {
  console.error('Shot errors:\n' + errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('shots ok →', out);
}

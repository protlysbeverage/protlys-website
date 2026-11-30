import { chromium } from 'playwright';
import fs from 'node:fs';

const base = (process.env.BASE_URL || 'https://www.protlys.com').replace(/\/$/, '');
const routes = ['/', '/steps', '/blog', '/support', '/privacy', '/terms', '/delete-account'];
const widths = [320, 360, 768, 1280, 1536];
const themes = ['light', 'dark'];
const rows = [];
const failures = [];
const record = (element, destination, status, pass, detail='') => {
  rows.push({ element, destination, status, result: pass ? 'PASS' : 'FAIL', detail });
  if (!pass) failures.push({ element, destination, status, detail });
};
const internal = (href) => href.startsWith('/') && !href.startsWith('//');
const browser = await chromium.launch({ headless: true });
try {
  for (const width of widths) {
    for (const theme of themes) {
      const context = await browser.newContext({
        viewport: { width, height: width < 900 ? 844 : 1000 },
        colorScheme: theme,
        reducedMotion: 'reduce',
      });
      for (const route of routes) {
        const page = await context.newPage();
        const consoleErrors = [];
        const badRequests = [];
        page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
        page.on('pageerror', err => consoleErrors.push(err.message));
        page.on('requestfailed', req => { if (new URL(req.url()).origin === base) badRequests.push(req.url()); });
        let response;
        try {
          response = await page.goto(base + route, { waitUntil: 'domcontentloaded', timeout: 30000 });
          const status = response?.status() ?? 0;
          record('page response', route, status, status === 200, width + 'px ' + theme);
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
          record('horizontal overflow', route, overflow ? 'overflow' : 'none', !overflow, width + 'px ' + theme);
          const touchTargets = await page.locator('button, a.btn, .feature-tile, .duration, .support-types button, .footer-links a, .desktop-nav a, .mobile-menu a, .text-link, summary, input[type="range"]').evaluateAll(els => els.map(el => {
            const r = el.getBoundingClientRect();
            return { label: (el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0,45), width: Math.round(r.width), height: Math.round(r.height), visible: r.width > 0 && r.height > 0 };
          }).filter(x => x.visible));
          const undersized = touchTargets.filter(x => x.width < 44 || x.height < 44);
          record('touch targets >=44px', route, undersized.length, undersized.length === 0, width + 'px ' + theme + (undersized.length ? ' ' + JSON.stringify(undersized.slice(0,6)) : ''));
          const logo = page.locator('header .brand-image').first();
          if (await logo.count()) {
            const box = await logo.boundingBox();
            const href = await logo.locator('xpath=..').getAttribute('href');
            const alt = await logo.getAttribute('alt');
            const minimum = width < 900 ? 40 : 48;
            record('header logo', href, box?.height ?? 0, Boolean(box && box.height >= minimum && alt === 'Protlys' && href === '/'), width + 'px ' + theme);
          } else {
            record('header logo', route, 'missing', false, width + 'px ' + theme);
          }
          const toggle = page.locator('button.theme-toggle').first();
          const before = await page.locator('html').getAttribute('data-theme');
          await toggle.click();
          const after = await page.locator('html').getAttribute('data-theme');
          record('theme toggle', 'light/dark preference', after, before !== after && await toggle.getAttribute('aria-label') === 'Toggle dark mode', width + 'px ' + theme);
          const desktopNav = page.locator('.desktop-nav');
          const menuButton = page.locator('.menu-toggle');
          if (width >= 900) {
            record('desktop navigation', 'four menu links', await desktopNav.locator('a').count(), await desktopNav.isVisible() && await desktopNav.locator('a').count() === 4, width + 'px ' + theme);
          } else {
            await menuButton.click();
            const links = await page.locator('.mobile-menu a').allTextContents();
            record('hamburger and menu', 'four menu links', links.length, await menuButton.getAttribute('aria-expanded') === 'true' && !await page.locator('.mobile-menu').isHidden() && links.length === 4, width + 'px ' + theme);
          }
          const anchors = await page.locator('a[href]').evaluateAll(els => els.map(a => ({ text: (a.textContent || '').trim(), href: a.getAttribute('href') || '' })));
          for (const a of anchors) {
            if (a.href.startsWith('#')) {
              const id = a.href.slice(1);
              const exists = await page.locator('#' + id).count().catch(() => 0);
              record('anchor: ' + (a.text || id), a.href, exists ? 'target exists' : 'missing target', Boolean(exists), width + 'px ' + theme);
            } else if (internal(a.href)) {
              const u = new URL(a.href, base);
              const r = await context.request.get(u.href, { maxRedirects: 0, timeout: 20000 }).catch(() => null);
              const code = r?.status() ?? 0;
              const expectedRedirect = ['/hub', '/hub/', '/tools', '/tools/'].includes(u.pathname);
              record('internal link: ' + (a.text || a.href), a.href, code, expectedRedirect ? code >= 300 && code < 400 : code === 200, width + 'px ' + theme);
            }
          }
          if (route === '/') {
            const menuLabels = ['Explore Hub', 'Get the app', 'Blog', 'Support & feedback'];
            for (const label of menuLabels) record('menu item', label, anchors.some(a => a.text === label), anchors.some(a => a.text === label), width + 'px ' + theme);
            const heroProduct = page.locator('.hero a[href="#products"]');
            record('hero: Explore our products', '#products', await heroProduct.count(), await heroProduct.count() === 1 && await page.locator('#products').count() === 1);
            record('hero: Get the app', '/steps', await page.locator('.hero a[href="/steps"]').count(), await page.locator('.hero a[href="/steps"]').count() === 1);
            record('Open Protlys Hub on the web', 'https://hub.protlys.com', await page.getByRole('link', { name: /Open Protlys Hub on the web/ }).count(), await page.getByRole('link', { name: /Open Protlys Hub on the web/ }).count() === 1);
            const footerExpected = [['Explore Hub','https://hub.protlys.com'],['Steps app','/steps'],['Blog','/blog'],['Support','/support'],['Privacy','/privacy'],['Terms','/terms'],['Delete account','/delete-account']];
            for (const [label, href] of footerExpected) {
              const link = page.locator('footer .footer-links a').filter({ hasText: label }).first();
              record('footer link: ' + label, href, await link.getAttribute('href'), await link.count() === 1 && await link.getAttribute('href') === href);
            }
            record('no bottom tab bar', 'homepage', await page.locator('.bottom-nav, .bottom-tabs').count(), await page.locator('.bottom-nav, .bottom-tabs').count() === 0);
            const tiles = page.locator('.feature-tile');
            record('feature tiles', 'section anchors', await tiles.count(), await tiles.count() === 4);
            const stocking = page.locator('a[href^="/support?type=Stock"]');
            record('Ask about stocking x2', '/support?type=Stock%20Protlys', await stocking.count(), await stocking.count() === 2);
            const slider = page.locator('#weight-slider');
            await slider.evaluate(el => { el.value = '80'; el.dispatchEvent(new Event('input', { bubbles: true })); });
            record('calculator slider', '80 kg → 66.4 g', await page.locator('#protein-value').evaluate(el => el.value), await page.locator('#protein-value').evaluate(el => el.value) === '66.4');
            record('calculator Hub link', 'https://hub.protlys.com/calculator', await page.locator('a[href="https://hub.protlys.com/calculator"]').count(), await page.locator('a[href="https://hub.protlys.com/calculator"]').count() === 1);
            record('Google Play badge', 'Google Play listing', await page.locator('a.play-badge[href="https://play.google.com/store/apps/details?id=com.protlys.hub"]').count(), await page.locator('a.play-badge[href="https://play.google.com/store/apps/details?id=com.protlys.hub"]').count() === 1);
            const iphone = page.locator('.coming-soon-button');
            record('iPhone button disabled', 'no navigation', await iphone.getAttribute('disabled'), await iphone.isDisabled() && !(await iphone.evaluate(el => el.closest('a'))));
            for (const mins of [1,2,5,10]) {
              const b = page.locator('[data-minutes="' + mins + '"]');
              await b.click();
              record('breathing option ' + mins + ' min', 'aria-pressed=true', await b.getAttribute('aria-pressed'), await b.getAttribute('aria-pressed') === 'true');
            }
            await page.locator('[data-minutes="1"]').click();
            await page.locator('#breath-start').click();
            record('breathing Start', 'timer running', await page.locator('#breath-pause').isVisible(), await page.locator('#breath-pause').isVisible());
            await page.locator('#breath-pause').click();
            record('breathing Pause', 'paused', await page.locator('#breath-resume').isVisible(), await page.locator('#breath-resume').isVisible());
            await page.locator('#breath-resume').click();
            record('breathing Resume', 'running', await page.locator('#breath-pause').isVisible(), await page.locator('#breath-pause').isVisible());
            await page.locator('#breath-reset').click();
            record('breathing Reset', 'ready', await page.locator('#breath-start').isVisible(), await page.locator('#breath-start').isVisible());
            record('breathing Again control', 'present', await page.locator('#breath-again').count(), await page.locator('#breath-again').count() === 1);
            record('Challenge a friend', 'https://hub.protlys.com', await page.locator('.empty-board a[href="https://hub.protlys.com"]').count(), await page.locator('.empty-board a[href="https://hub.protlys.com"]').count() === 1);
            record('Get in touch', '/support', await page.locator('.contact-banner a[href="/support"]').count(), await page.locator('.contact-banner a[href="/support"]').count() === 1);
            record('Movement screenshot reference', '/images/hub-movement.webp', await page.locator('[data-movement-image="/images/hub-movement.webp"]').count(), await page.locator('[data-movement-image="/images/hub-movement.webp"]').count() === 1);
            if (width === 320 && theme === 'light') await page.screenshot({ path: 'audit-home-mobile.png', fullPage: true });
            if (width === 1280 && theme === 'light') await page.screenshot({ path: 'audit-home-desktop.png', fullPage: true });
          }
          if (route === '/steps') {
            const play = page.locator('a.play-badge[href="https://play.google.com/store/apps/details?id=com.protlys.hub"]');
            record('Steps page Google Play badge', 'Google Play listing', await play.count(), await play.count() === 1);
            const iphone = page.locator('.coming-soon-button');
            record('Steps page iPhone button disabled', 'no App Store link', await iphone.getAttribute('disabled'), await iphone.isDisabled() && await page.locator('a[href*="apps.apple.com"]').count() === 0);
            const features = ['Step tracking','Challenges and groups','Weekly Hall of Fame','Protein calculator','Relax and breathe'];
            for (const feature of features) record('Steps feature', feature, await page.getByText(feature, { exact: true }).count(), await page.getByText(feature, { exact: true }).count() >= 1);
            record('Steps page web app link', 'https://hub.protlys.com', await page.locator('a[href="https://hub.protlys.com"]').count(), await page.locator('a[href="https://hub.protlys.com"]').count() >= 1);
          }
          if (route === '/steps' || route === '/blog') {
            const notify = page.locator('a[href^="/support?type=Notify"]');
            record('Notify me link', await notify.getAttribute('href'), await notify.count(), await notify.count() >= 1);
          }
          if (route === '/delete-account') {
            const crossLink = page.locator('a[href="https://hub.protlys.com/delete-account"]');
            record('Delete-account cross-link to Hub', 'https://hub.protlys.com/delete-account', await crossLink.count(), await crossLink.count() === 1);
          }
          if (route === '/support') {
            const topics = ['Help','Feedback','Stock Protlys','Other'];
            for (const topic of topics) {
              const button = page.locator('[data-type="' + topic + '"]');
              await button.click();
              await page.locator('#support-message').fill('QA message for ' + topic);
              const mailto = await page.locator('#email-care').getAttribute('href');
              const parsed = new URL(mailto);
              const subject = parsed.searchParams.get('subject');
              const body = parsed.searchParams.get('body');
              record('support chip ' + topic, 'mailto subject/body', subject + ' | ' + body, parsed.protocol === 'mailto:' && parsed.pathname === 'protlysbeverage@gmail.com' && subject === 'Protlys · ' + topic && body === 'QA message for ' + topic);
            }
            for (const q of ['Is the app free?','Is there an iPhone version?','Is the protein calculator medical advice?']) {
              const summary = page.locator('summary').filter({ hasText: q }).first();
              await summary.focus(); await page.keyboard.press('Enter');
              record('FAQ accordion', q, await summary.locator('xpath=..').getAttribute('open'), await summary.locator('xpath=..').evaluate(el => el.open));
            }
            record('customer care address', 'mailto:protlysbeverage@gmail.com', await page.locator('a[href="mailto:protlysbeverage@gmail.com"]').count(), await page.locator('a[href="mailto:protlysbeverage@gmail.com"]').count() >= 1);
          }
          if (route !== '/') {
            record('Back button', '/', await page.locator('a[href="/"]').count(), await page.locator('a[href="/"]').count() >= 1);
          }
          record('console errors', route, consoleErrors.length, consoleErrors.length === 0, consoleErrors.slice(0,3).join(' | '));
          record('failed same-origin requests', route, badRequests.length, badRequests.length === 0, badRequests.join(' | '));
        } catch (error) {
          record('page audit exception', route, 'exception', false, error.message);
        } finally {
          await page.close();
        }
      }
      await context.close();
    }
  }
  // Verify the complete breathing cycle and Again action with a deterministic clock.
  const timerContext = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light', reducedMotion: 'reduce' });
  const timerPage = await timerContext.newPage();
  await timerPage.clock.install({ time: new Date('2026-11-30T12:00:00Z') });
  await timerPage.goto(base + '/', { waitUntil: 'domcontentloaded' });
  await timerPage.locator('[data-minutes="1"]').click();
  await timerPage.locator('#breath-start').click();
  await timerPage.clock.runFor(61000);
  const doneVisible = await timerPage.locator('#breath-again').isVisible();
  record('breathing completion', 'Done message and Again', doneVisible, doneVisible && (await timerPage.locator('#breath-status').textContent()).includes('Done. Nice work.'));
  if (doneVisible) {
    await timerPage.locator('#breath-again').click();
    record('breathing Again action', 'new session running', await timerPage.locator('#breath-pause').isVisible(), await timerPage.locator('#breath-pause').isVisible() && !await timerPage.locator('#breath-again').isVisible());
  } else {
    record('breathing Again action', 'reset to ready', 'not reached', false);
  }
  await timerContext.close();
  // Check query-string preselection and notification prefill.
  const queryContext = await browser.newContext();
  const queryPage = await queryContext.newPage();
  await queryPage.goto(base + '/support?type=Feedback', { waitUntil: 'domcontentloaded' });
  record('support query preselection', 'Feedback', await queryPage.locator('[data-type="Feedback"]').getAttribute('aria-pressed'), await queryPage.locator('[data-type="Feedback"]').getAttribute('aria-pressed') === 'true');
  await queryPage.goto(base + '/support?type=Notify%20me%20about%20iPhone', { waitUntil: 'domcontentloaded' });
  record('iPhone Notify me prefill', '/support?type=Notify%20me%20about%20iPhone', await queryPage.locator('#support-message').inputValue(), (await queryPage.locator('#support-message').inputValue()).includes('notify me when the iPhone version is available'));
  await queryPage.goto(base + '/support?type=Notify%20me%20about%20the%20blog', { waitUntil: 'domcontentloaded' });
  record('Blog Notify me prefill', '/support?type=Notify%20me%20about%20the%20blog', await queryPage.locator('#support-message').inputValue(), (await queryPage.locator('#support-message').inputValue()).includes('notify me when the Protlys blog is live'));
  await queryContext.close();
  // Unknown route must be a real 404 and render the friendly page.
  const unknown = await browser.newPage();
  const notFound = await unknown.goto(base + '/qa-not-found-' + Date.now(), { waitUntil: 'domcontentloaded' });
  record('custom 404', '/qa-not-found-*', notFound?.status() ?? 0, notFound?.status() === 404 && await unknown.getByText("This page doesn't exist").count() === 1);
  record('404 homepage link', '/', await unknown.locator('a[href="/"]').count(), await unknown.locator('a[href="/"]').count() >= 1);
  await unknown.close();
  // If the user-provided screenshot is not present, the existing rendering remains the fallback.
  const fallbackContext = await browser.newContext();
  const fallbackPage = await fallbackContext.newPage();
  await fallbackPage.goto(base + '/', { waitUntil: 'domcontentloaded' });
  const fallback = fallbackPage.locator('[data-movement-image="/images/hub-movement.webp"]');
  record('Movement screenshot fallback', '/images/hub-movement.webp', await fallback.count(), await fallback.count() === 1 && await fallbackPage.locator('[data-movement-image] .phone-screen').count() >= 1);
  await fallbackContext.close();
} finally {
  await browser.close();
}
fs.writeFileSync('production-audit-results.json', JSON.stringify({ rows, failures }, null, 2));
const grouped = new Map();
for (const row of rows) {
  const key = [row.element, row.destination, row.status, row.result].join(' | ');
  grouped.set(key, (grouped.get(key) || 0) + 1);
}
console.log('AUDIT_TABLE_START');
console.log('| Element | Destination | Status | Result | Runs |');
console.log('|---|---|---|---|---:|');
for (const [key, count] of grouped) {
  const [element, destination, status, result] = key.split(' | ');
  console.log('| ' + element + ' | ' + destination + ' | ' + status + ' | ' + result + ' | ' + count + ' |');
}
console.log('AUDIT_TABLE_END');
console.log(JSON.stringify({ total: rows.length, passed: rows.length - failures.length, failed: failures.length, failures: failures.slice(0, 50) }, null, 2));
if (failures.length) process.exit(1);

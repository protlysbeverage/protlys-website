import fs from 'node:fs';
import assert from 'node:assert/strict';

const html=fs.readFileSync('index.html','utf8');
const js=fs.readFileSync('script.js','utf8');
const css=fs.readFileSync('styles.css','utf8');
const routes=JSON.parse(fs.readFileSync('vercel.json','utf8')).rewrites.map(x=>x.source);
const sitemap=fs.readFileSync('sitemap.xml','utf8');

assert.match(html,/<meta name="viewport"/);
assert.match(html,/protlys-logo-exact\.png/);
assert.match(html,/application\/ld\+json/);
assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
assert.match(css,/\.hub-link-grid/);
assert.match(js,/function hubPage\(/);
assert.match(js,/function toolsPage\(/);
assert.match(js,/navigator\.share/);
assert.match(js,/toBlob/);
assert.match(js,/mailto:/);
assert.match(js,/prefers-reduced-motion/);

const ids=new Set([...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]));
for(const match of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(match[1]),'Missing in-page target: '+match[1]);
for(const route of ['/steps','/blog','/support','/privacy','/terms','/hub','/tools']) {
  assert.ok(routes.includes(route),'Missing Vercel rewrite: '+route);
  assert.ok(sitemap.includes('https://protlys.com'+route),'Missing sitemap route: '+route);
}
for(const feature of ['/feed','/movement','/challenges','/calculator','/account','/relaxation','/leaderboard','/invite']) {
  assert.ok(html.includes('https://hub.protlys.com'+feature),'Missing Hub feature link: '+feature);
  assert.ok(js.includes('https://hub.protlys.com'+feature),'Missing Hub feature link in portal: '+feature);
}
assert.match(js,/Be one of the first to join the Hall of Fame/);
assert.doesNotMatch(html+js,/Member 1|Sample User|John Doe/);
assert.match(js,/Enter your own movement figure/);
console.log('Protlys website checks passed.');

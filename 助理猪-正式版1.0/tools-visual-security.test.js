const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, 'tools-visual-security.js'), 'utf8');

test('standalone script parses and exports only implemented catalog entries', () => {
  const context = { window: {}, document: {} };
  vm.runInNewContext(source, context, { filename: 'tools-visual-security.js' });
  const catalog = context.window.newVisualSecurityCatalog;
  assert.equal(catalog.length, 22);
  assert.equal(new Set(catalog.map(t => t.id)).size, catalog.length);
  assert.ok(catalog.every(t => t.implemented === true));
  assert.equal(typeof context.window.newVisualSecurityTool, 'function');
  assert.deepEqual(Object.values(context.window.newVisualSecurityComparison.implementedByCategory).reduce((a,b) => a+b, 0), 22);
});

test('generated CSS selectors remain within the tool panel', () => {
  const stylesheet = source.match(/const style = `(<style>[^`]+<\/style>)`/)[1];
  const selectors = [...stylesheet.matchAll(/(?:^|\})([^{}]+)\{/g)].map(m => m[1].replace(/^<style>/, '').trim());
  assert.ok(selectors.length >= 10);
  assert.ok(selectors.every(s => s.startsWith('.vsec')));
});

test('image and pixel input limits are applied before allocation', () => {
  assert.match(source, /bounded\(panel\.querySelector\('\[data-w\]'\)\.value,1,2048,0\)/);
  assert.match(source, /bounded\(panel\.querySelector\('\[data-h\]'\)\.value,1,2048,0\)/);
  assert.match(source, /bounded\(panel\.querySelector\('\[data-s\]'\)\.value,16,2048,0\)/);
  assert.match(source, /bounded\(panel\.querySelector\('\[data-n\]'\)\.value,2,32,0\)/);
  assert.match(source, /if\(!w\|\|!h\).*?return;\}c\.width=w;c\.height=h/);
  assert.match(source, /if\(!next\).*?return;\}n=next/);
});

test('game timers have explicit cleanup and snake handles a full board', () => {
  assert.match(source, /panel\._cleanup=\(\)=>clearTimeout\(flipTimer\)/);
  assert.match(source, /if\(snake\.length===400\)\{clearInterval\(timer\)/);
  assert.match(source, /panel\._cleanup=\(\)=>\{clearInterval\(timer\);window\.removeEventListener/);
});

// Run with: node --test tools-locale-code.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const code = fs.readFileSync(require('node:path').join(__dirname,'tools-locale-code.js'),'utf8');
const context = {window:{}, Intl, Date, Number, Object, Map, Error};
vm.runInNewContext(code,context,{filename:'tools-locale-code.js'});
const api=context.window.newLocaleCodeInternals;

test('six-field catalog and unsupported id',()=>{
  const catalog=context.window.newLocaleCodeCatalog;
  assert.equal(catalog.length,4);
  for(const row of catalog) assert.equal(row.length,6);
  assert.equal(typeof context.window.newLocaleCodeTool('unknown',{}),'function');
});
test('curated Han characters, phrases, ambiguous reverse',()=>{
  assert.equal(api.convertHan('汉语书车头发面条皇后','s2t'),'漢語書車頭髮麵條皇后');
  assert.equal(api.convertHan('漢語書車頭髮麵條皇后','t2s'),'汉语书车头发面条皇后');
  assert.equal(api.convertHan('未知後發','t2s'),'未知後發');
});
test('single-character pinyin and ASCII braille',()=>{
  assert.equal(api.toPinyin('你好，中国🙂'),'nǐ hǎo， zhōng guó 🙂');
  assert.equal(api.braille('Ab 12a!'),'⠠⠁⠃ ⠼⠁⠃⠰⠁⠖');
  assert.equal(api.braille('你好'),'你好');
});
test('lunar calendar leap month and both directions',()=>{
  const cases=[['1900-01-31',1900,1,1,false],['2024-02-10',2024,1,1,false],['2023-03-22',2023,2,1,true],['2100-12-31',2100,12,1,false]];
  for(const [date,year,month,day,leap] of cases){
    const got=api.solarToLunar(date);
    assert.deepEqual([got.year,got.month,got.day,got.leap],[year,month,day,leap]);
    assert.equal(api.lunarToSolar(year,month,day,leap),date);
  }
  assert.equal(api.lunarToSolar(2023,2,1,false),'2023-02-20');
});
test('invalid dates and nonexistent lunar days fail without false results',()=>{
  for(const date of ['2024-02-30','1899-12-31','2101-01-01','2024-2-10']) assert.throws(()=>api.solarToLunar(date));
  for(const args of [[2024,13,1,false],[2024,2,31,false],[2024,2,1,true],[1899,1,1,false]]) assert.throws(()=>api.lunarToSolar(...args));
});

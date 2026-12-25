const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(__dirname + '/pdf-tools.js', 'utf8')
  .replace('window.pdfTool =', 'window.extractText = extractText; window.pdfTool =');
const ctx = {window: {}, document: {baseURI: 'file:///tool/'}, URL, Blob};
vm.runInNewContext(source, ctx);
function documentWithPages(texts) {
  return {
    numPages: texts.length,
    async getPage(page) {
      return {
        async getTextContent() { return {items: [{str: texts[page - 1]}]}; },
        cleanup() {}
      };
    }
  };
}
test('text export flags individual pages without extracted text', async () => {
  const result = await ctx.window.extractText(documentWithPages(['首页', '', ' ', '末页']), '样本', () => {});
  assert.equal(result.name, '样本.txt');
  assert.match(result.message, /2\/4 页.*第 2、3 页.*OCR/);
  assert.equal((await result.blob.text()).replace(/^\uFEFF/, ''), '首页\n\n\n\n\n\n末页');
});
test('all blank PDFs require OCR and complete PDFs have no warning', async () => {
  await assert.rejects(ctx.window.extractText(documentWithPages(['', ' ']), '空白', () => {}), /需要 OCR/);
  const result = await ctx.window.extractText(documentWithPages(['甲', '乙']), '全文', () => {});
  assert.doesNotMatch(result.message, /OCR/);
});

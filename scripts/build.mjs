import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, copyFileSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { pages, siteOrigin } from './pages.mjs';
import { Script } from 'node:vm';
import { sitePlan, bundle } from './site.mjs';

const root = fileURLToPath(new URL('../',import.meta.url));
const out = join(root,'dist');
const read = name => readFileSync(join(root,name),'utf8');
const plan = sitePlan(read('index.html'));
const {assets, standalone} = plan;
const origin = siteOrigin(process.env.SITE_URL);
const inputs = [
  'scripts/build.mjs', 'scripts/site.mjs', 'scripts/pages.mjs', 'scripts/tool-guides.json',
  'index.html', 'robots.txt', 'sw.js', ...Object.values(assets).flat(), ...standalone
];
const hash = createHash('sha256').update(origin+'\n');
for (const name of inputs) hash.update(readFileSync(join(root,name)));
const version = '2-'+hash.digest('hex').slice(0,16);
const generated = pages(plan,JSON.parse(read('scripts/tool-guides.json')),origin,version,read('sw.js'),read('robots.txt'));
new Script(generated.get('sw.js'),{filename:'sw.js'});
for (const [name,files] of Object.entries(assets)) {
  const content = bundle(name,files,read);
  if (name.endsWith('.js')) new Script(content,{filename:name});
  generated.set(name,content);
}
for (const name of standalone) {
  const info = lstatSync(join(root,name));
  if (!info.isFile() || !info.size) throw Error('Missing static asset: ' + name);
}
// A repeat build must never publish stale or unrelated files.
const allowed = new Set([...generated.keys(), ...standalone]);
for (const dir of ['', 'vendor', 'tools']) {
  const folder = join(out,dir);
  if (!existsSync(folder)) continue;
  if (!lstatSync(folder).isDirectory()) throw Error('Invalid output directory: ' + folder);
  for (const entry of readdirSync(folder,{withFileTypes:true})) {
    if (!dir && ['vendor','tools'].includes(entry.name) && entry.isDirectory()) continue;
    const name = dir ? dir + '/' + entry.name : entry.name;
    if (!entry.isFile() || !allowed.has(name)) throw Error('Unexpected output file: ' + name + '. Use an empty dist directory.');
  }
}
for (const dir of ['vendor','tools']) mkdirSync(join(out,dir),{recursive:true});
for (const name of standalone) copyFileSync(join(root,name),join(out,name));
for (const [name, content] of generated) writeFileSync(join(out,name),content);
console.log('助理猪 2.0 · dist/ 已生成，共 ' + allowed.size + ' 个发布文件。');

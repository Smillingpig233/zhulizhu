// Pure release plan shared by the command-line build and its tests.
// Keep bundles at the root so currentScript-relative vendor URLs still resolve.
export function sitePlan(source) {
  const assets = {
    'app.css': [],
    'core.js': [], 'tools.js': [], 'more.js': [], 'office.js': [], 'app.js': []
  };
  const standalone = [
    '_headers', '404.html', 'LICENSE', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
    'vendor/lame-1.2.1.js', 'vendor/lame-LICENSE.txt',
    'vendor/pdf-3.11.174.min.js', 'vendor/pdf.worker-3.11.174.min.js',
    'vendor/pdf-lib-1.17.1.min.js', 'vendor/pdf-lib-LICENSE.txt', 'vendor/pdfjs-LICENSE.txt'
  ];
  const seen = new Set();
  const requireFile = name => {
    if (!/^[a-z0-9-]+\.(js|css|svg)$/.test(name) || name.endsWith('.test.js')) throw Error('Unexpected page asset: ' + name);
    if (seen.has(name)) throw Error('Duplicate page asset: ' + name);
    seen.add(name);
  };
  for (const match of source.matchAll(/<(?:img\b[^>]*?src|link rel="icon" href)="([^"]+)"/g)) {
    if (!seen.has(match[1])) { requireFile(match[1]); standalone.push(match[1]); }
  }
  let index = source.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, name) => {
    requireFile(name);
    assets['app.css'].push(name);
    return assets['app.css'].length === 1 ? '<link rel="stylesheet" href="app.css">' : '';
  });
  let previous = 0;
  const groups = Object.keys(assets).slice(1);
  index = index.replace(/<script src="([^"]+)" defer><\/script>/g, (_, name) => {
    requireFile(name);
    const group = /^(?:flow|personal|pwa|ui)\.js$/.test(name) ? 4 : name.startsWith('office-') ? 3 :
      name.startsWith('tools-') ? 2 : name.endsWith('-pack.js') ? 1 : 0;
    if (group < previous) throw Error('Check script order before bundling ' + name);
    previous = group;
    const bundle = groups[group];
    assets[bundle].push(name);
    return assets[bundle].length === 1 ? '<script src="' + bundle + '" defer></script>' : '';
  }).replace(/^[ \t]*\r?\n/gm,'');
  for (const name of ['personal.js','personal.css','pwa.js','finish.css','desk.js','ui.js','flow.js','mark.svg','studio-pig.svg','desk.css','crop.css','office-excel-word.js']) {
    if (!seen.has(name)) throw Error('Missing required asset: ' + name);
  }
  if (Object.values(assets).some(files => !files.length)) throw Error('Empty bundle');
  return {index, assets, standalone};
}

export function bundle(name, files, read) {
  const js = name.endsWith('.js');
  return files.map(file => {
    const contents = read(file).replace(/\r\n/g,'\n');
    if (!contents.trim()) throw Error('Empty asset: ' + file);
    return '/* ' + file + ' */\n' + contents;
  }).join(js ? '\n;\n' : '\n') + '\n';
}

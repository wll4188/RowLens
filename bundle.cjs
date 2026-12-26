// Use the exact local library from the website, including its notice.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname,file),'utf8');
if (!process.argv[2]) throw Error('Pass an output path, e.g. node bundle.cjs dist.html');
const target = path.resolve(process.argv[2]);
if (target === path.join(__dirname,'index.html')) throw Error('Choose a different output path');
const src = read('index.html').replace("script-src 'self' 'unsafe-inline'", "script-src 'unsafe-inline'");
const html = src.replace(/<script src="(vendor\/xlsx\.mini\.min\.js|workbook\.js)"><\/script>/g, (_,file) => {
  const code = read(file);
  if (/<\/script/i.test(code)) throw Error('Unexpected script end in ' + file);
  return '<script>\n' + code + '\n</script>';
});
if (html.includes('<script src=')) throw Error('External dependency left in output');
// The vendor bundle contains its own HTML templates. Match the real page end.
const end = /<\/body><\/html>\s*$/;
if (!end.test(html)) throw Error('Missing document end');
fs.writeFileSync(target, html.replace(end, () => '<!--\nSheetJS CE 0.20.3\n' + read('vendor/SheetJS-LICENSE.txt') + '\n-->\n</body></html>\n'));

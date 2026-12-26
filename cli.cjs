#!/usr/bin/env node
'use strict';
// Use the exact parsing and comparison functions shipped in the offline page.
// Only the project's own script is evaluated. File inputs are plain strings.
const fs = require('node:fs');
const html = fs.readFileSync(require('node:path').join(__dirname,'index.html'),'utf8');
const core = html.split('<script>')[1].split('</script>')[0];
const {compare,fromFile,report} = require('node:vm').runInNewContext(core+'\n;({compare,fromFile,report})');

function run(args) {
  const options = {};
  let check = false;
  const sheets = {};
  let output;
  while (args[0]?.startsWith('--')) {
    const flag = args.shift();
    if (flag === '--') break;
    if (flag === '--check') check = true;
    else if ((flag === '--sheet-a'||flag === '--sheet-b') && args[0]) sheets[flag] = args.shift();
    else if (flag === '--xlsx' && args[0]) output = args.shift();
    else if (flag === '--trim') options.trim = true;
    else if (flag === '--shared') options.schema = true;
    else if (flag === '--ignore' && args[0]) options.skip = args.shift();
    else throw Error('Unknown or incomplete flag ' + flag);
  }
  if (args.length !== 3) throw Error('Usage: node cli.cjs [--check] [--shared] [--ignore columns] [--trim] [--sheet-a name] [--sheet-b name] [--xlsx report.xlsx] keys old.xlsx new.csv');
  const [keys,...files] = args;
  const [a,b] = files.map((file,index)=>{
    const name = sheets[index ? '--sheet-b' : '--sheet-a'];
    if (/\.xlsx$/i.test(file)) {
      const reader = require('./workbook.js');
      const book = reader.open(fs.readFileSync(file));
      return reader.text(book, name ?? book.SheetNames[0]);
    }
    if (name) throw Error('Worksheet selection requires .xlsx input.');
    return fromFile(fs.readFileSync(file,'utf8'),file);
  });
  const result = compare(a,b,keys,options);
  if (output) {
    if (!/\.xlsx$/i.test(output)) throw Error('Choose an .xlsx report path.');
    // An exclusive write also protects inputs if a user supplies one as output.
    const bytes = require('./workbook.js').buildReport(report(result));
    fs.writeFileSync(output, new Uint8Array(bytes), {flag:'wx'});
  } else console.log(JSON.stringify(report(result),null,2));
  return check && (result.changes.length || result.added.length || result.removed.length) ? 1 : 0;
}
try { process.exitCode=run(process.argv.slice(2)); }
catch(error) { console.error(error.message); process.exitCode=2; }

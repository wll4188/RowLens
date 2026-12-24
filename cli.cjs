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
  while (args[0]?.startsWith('--')) {
    const flag = args.shift();
    if (flag === '--') break;
    if (flag === '--check') check = true;
    else if (flag === '--trim') options.trim = true;
    else if (flag === '--shared') options.schema = true;
    else if (flag === '--ignore' && args[0]) options.skip = args.shift();
    else throw Error('Unknown or incomplete flag ' + flag);
  }
  if (args.length !== 3) throw Error('Usage: node cli.cjs [--check] [--shared] [--ignore columns] [--trim] keys old.csv new.tsv');
  const [keys,...files] = args;
  const [a,b] = files.map(file=>fromFile(fs.readFileSync(file,'utf8'),file));
  const result = compare(a,b,keys,options);
  console.log(JSON.stringify(report(result),null,2));
  return check && (result.changes.length || result.added.length || result.removed.length) ? 1 : 0;
}
try { process.exitCode=run(process.argv.slice(2)); }
catch(error) { console.error(error.message); process.exitCode=2; }

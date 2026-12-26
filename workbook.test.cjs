const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const X = require('./vendor/xlsx.mini.min.js');
const api = require('./workbook.js');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname,'index.html'),'utf8').split('<script>')[1].split('</script>')[0];
const {compare,report,parse} = require('node:vm').runInNewContext(src+'\n;({compare,report,parse})');
const example = name => fs.readFileSync(path.join(__dirname,'samples',name+'.xlsx'));

test('read a second worksheet and preserve formatted identifiers', () => {
  const book = api.open(example('before'));
  assert.deepEqual(book.SheetNames,['Orders','订单']);
  assert.equal(api.text(book,'订单').split('\n')[1],'001\t茶\t12');
  assert.throws(()=>api.text(book,'Unknown'),/Unknown/);
});
test('workbook round trip keeps summary and all field changes', () => {
  const read = side=>api.text(api.open(example(side)),'Orders');
  const result = report(compare(read('before'),read('after'),'Order, SKU'));
  const exported = api.open(api.buildReport(result));
  assert.deepEqual(exported.SheetNames,['Summary','Changes']);
  assert.equal(exported.Sheets.Summary.B4.v,1);
  assert.equal(exported.Sheets.Changes.B2.v,'001');
  assert.equal(exported.Sheets.Changes.E2.v,'12');
  assert.equal(exported.Sheets.Changes.F2.v,'16');
  assert.equal(exported.Sheets.Changes.F4.v,'6');
});
test('do not treat a missing formula cache as zero or empty', () => {
  const book = X.utils.book_new(), sheet=X.utils.aoa_to_sheet([['ID','Qty'],['001',1]]);
  sheet.B2 = {t:'n',f:'3+4'};
  X.utils.book_append_sheet(book,sheet,'Example');
  const roundtrip = api.open(X.write(book,{type:'array',bookType:'xlsx'}));
  assert.throws(()=>api.text(roundtrip,'Example'),/B2/);
  sheet.B2 = {t:'n',f:'3-3',v:0};
  assert.equal(api.text(book,'Example'),'ID\tQty\n001\t0');
});
test('keep tabs, newlines, double quotes and formula-like strings as text', () => {
  const book = X.utils.book_new();
  const message = 'He said "OK"\n\tthen left.';
  X.utils.book_append_sheet(book, X.utils.aoa_to_sheet([['ID','Note'],['1',message]]),'Example');
  assert.equal(parse(api.text(book,'Example'))[1][1],message);
  const out=api.open(api.buildReport(report(compare('ID\tv\n1\txyz','ID\tv\n1\t=1+1','ID'))));
  assert.equal(out.Sheets.Changes.E2.v,'=1+1');
  assert.equal(out.Sheets.Changes.E2.f,undefined);
});
test('reject unsupported file bytes, huge grids and overlong cell values', () => {
  assert.throws(()=>api.open(Buffer.from('Not an Excel file')),/xlsx/);
  const book=api.open(example('before'));
  book.Sheets.Orders['!ref']='A1:XFD1048576';
  assert.throws(()=>api.text(book,'Orders'),/500,000/);
  const change=report(compare('ID\tv\n1\txyz','ID\tv\n1\t'+'a'.repeat(32768),'ID'));
  assert.throws(()=>api.buildReport(change),/JSON/);
});
test('CLI handles two sheet names and returns nonzero with --check', () => {
  const result=require('node:child_process').spawnSync(process.execPath,['cli.cjs','--sheet-a','订单','--sheet-b','订单','--check','订单号,商品','samples/before.xlsx','samples/after.xlsx'],{cwd:__dirname,encoding:'utf8'});
  assert.equal(result.status,1,result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).changes[0].key,['001','茶']);
});

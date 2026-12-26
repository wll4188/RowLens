'use strict';

// Read and write the same way in the browser and Node. Keep original cell
// display strings, including formatted IDs such as 0007. Never run formulas.
const RowBook = (() => {
  const engine = typeof module === 'undefined' ? XLSX : require('./vendor/xlsx.mini.min.js');
  const {utils} = engine;

  function open(bytes) {
    if (bytes.byteLength > 8000000) throw Error('Maximum 8 MB / 文件不能超过 8 MB');
    const view = new Uint8Array(bytes.buffer || bytes, bytes.byteOffset || 0, bytes.byteLength);
    if (view[0] !== 80 || view[1] !== 75) throw Error('Expected an unencrypted .xlsx / 请选择未加密的 .xlsx');
    // Keep stub cells. Otherwise an uncached formula can disappear entirely,
    // making a workbook look like it contains an ordinary empty value.
    const book = engine.read(view, {type:'array',cellText:true,cellFormula:true,cellHTML:false,sheetStubs:true});
    if (!book.SheetNames.length) throw Error('No worksheets / 没有工作表');
    return book;
  }

  function text(book, name) {
    if (!book.SheetNames.includes(name)) throw Error('Unknown worksheet / 工作表不存在');
    const sheet = book.Sheets[name];
    if (!sheet?.['!ref']) throw Error('Empty worksheet / 空工作表');
    const range = utils.decode_range(sheet['!ref']);
    if ((range.e.r-range.s.r+1)*(range.e.c-range.s.c+1) > 500000) {
      throw Error('Select a sheet under 500,000 cells / 请选择 50 万格以内的工作表');
    }
    const lines = [];
    let characters = 0;
    for (let r=range.s.r;r<=range.e.r;r++) {
      const fields = [];
      let present = false;
      for (let c=range.s.c;c<=range.e.c;c++) {
        const address = utils.encode_cell({r,c});
        const cell = sheet[address];
        if (cell?.f && (cell.t==='z' || cell.v == null)) {
          throw Error(address + ' · Recalculate and save in Excel first / 请先在 Excel 重算并保存');
        }
        const s = cell == null ? '' : String(cell.w ?? utils.format_cell(cell));
        if (s !== '') present = true;
        // Do not quote empty cells. TSV preserves them at the end of a row.
        fields.push(/[\t\r\n"]/.test(s) ? '"' + s.replaceAll('"','""') + '"' : s);
      }
      if (present) {
        const line = fields.join('\t');
        characters += line.length + 1;
        if (characters > 8000000) throw Error('Sheet text exceeds 8M characters / 表格文字太长');
        lines.push(line);
      }
    }
    if (!lines.length) throw Error('Empty worksheet / 空工作表');
    return lines.join('\n');
  }

  function buildReport(report, zh=false) {
    const {counts,keys,added,removed,ignored,trim,changes} = report;
    const t = (a,b) => zh ? b : a;
    const labels = {
      added:t('Added','新增'), removed:t('Removed','删除'),
      changed:t('Changed','修改'), same:t('Unchanged','未变')
    };
    const info = [
      [t('Summary','比对摘要'),t('Value','值')],
      ...Object.entries(counts).map(([k,v])=>[labels[k],v]),
      [t('Key columns','匹配列'),keys.join(', ')],
      [t('New columns','新增列'),added.join(', ')],
      [t('Removed columns','删除列'),removed.join(', ')],
      [t('Ignored columns','忽略列'),ignored.join(', ')],
      [t('Trimmed non-key values','去除非键值首尾空白'),trim],
      [t('Field changes','明细行数'),changes.length]
    ];
    const header = [t('Change','状态'),...keys.map(k=>t('Key · ','键 · ')+k),
      t('Column','字段'), t('Before','原值'), t('After','新值')];
    if (changes.length > 1048575 || header.length > 16384) throw Error(t('Export as JSON instead','超出 Excel 行列上限，请导出 JSON'));
    const rows = [header];
    for (const change of changes) {
      // Typed strings stay strings, including leading zeros and '=' signs.
      rows.push([labels[change.status], ...change.key, change.column, change.before, change.after]);
    }
    const workbook = utils.book_new();
    function append(name,data,widths) {
      if (data.some(row=>row.some(v=>typeof v==='string' && v.length>32767))) {
        throw Error(t('A value exceeds the Excel cell limit. Use JSON.','单元格过长，请导出 JSON。'));
      }
      const sheet = utils.aoa_to_sheet(data);
      sheet['!cols'] = widths.map(wch=>({wch}));
      if (data.length>1) sheet['!autofilter']={ref:utils.encode_range({r:0,c:0},{r:data.length-1,c:data[0].length-1})};
      utils.book_append_sheet(workbook,sheet,name);
    }
    append(t('Summary','摘要'),info,[30,50]);
    append(t('Changes','差异明细'),rows,[16,...keys.map(()=>22),24,36,36]);
    return engine.write(workbook,{type:'array',bookType:'xlsx',compression:true});
  }
  return {open,text,buildReport};
})();
if (typeof module!=='undefined') module.exports = RowBook;

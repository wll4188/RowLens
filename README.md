# RowLens

Compare two Excel sheets, even after somebody sorts the rows.

[Try the example](https://wll4188.github.io/RowLens/#en) · [下载离线版](https://github.com/wll4188/RowLens/releases/latest/download/index.html) · [中文示例](https://wll4188.github.io/RowLens/#zh)

Order 001 has two items. The coffee stayed at 8. The tea went from 12 to 16. If you only match on the order number, which line should count? RowLens stops on the duplicate and tells you where it is. Add the SKU to the key and the answer is clear.

[![The two worksheets show a change to tea, a removed line for milk and a new one for juice](preview.png)](https://wll4188.github.io/RowLens/#zh)

## Try your own files

1. Drop an Excel workbook on each side. For a dry run, download [before.xlsx](https://raw.githubusercontent.com/wll4188/RowLens/main/samples/before.xlsx) and [after.xlsx](https://raw.githubusercontent.com/wll4188/RowLens/main/samples/after.xlsx). Each has English and Chinese sheets.
2. Choose a tab on each side and click the column names that identify a row. For these workbooks, use **Order** and **SKU**.
3. Compare. Open **Save Excel report** for a summary and a filterable sheet with the old and new values. Both Excel and JSON include every change, even if the screen is filtered.

For offline use, [download index.html](https://github.com/wll4188/RowLens/releases/latest/download/index.html) from Releases and open it locally. It includes the Excel reader. To run from source, clone this repo and open `index.html` with the adjacent scripts in place.

## 中文用法

[打开中文示例](https://wll4188.github.io/RowLens/#zh)，试着点掉「商品」再比对。订单 001 有两行，程序会把重复位置标出来。重新选上「商品」，就能看到茶从 12 份变成 16 份，咖啡没变。

使用自己的文件时，两边各拖一份 .xlsx，选择工作表，点选匹配列，再导出 Excel 报告。报告分「摘要」和「差异明细」两张表。也可以粘贴带表头的数据，或者打开 CSV、TSV。所有计算在浏览器内完成。

含公式的表格请先在 Excel 里重算并保存。程序读取文件里保存的结果，无法判断它是否已经过时。隐藏行也会参与比较。

## Limits worth knowing

- The browser accepts unencrypted .xlsx, UTF-8 CSV, TSV and plain text up to 8 MB per file. The sheet limit is 500,000 cells in the used rectangle. Use the first nonblank row as a unique header. Avoid merged cells.
- Excel imports use SheetJS formatted text. A format such as `000` retains leading zeros. Some custom and locale-specific formats can display differently in Excel. A missing formula result stops the import when detected. Formulas are never recalculated. Hidden rows and columns count.
- A key change is a removal and an addition. Avoid commas and surrounding whitespace in key or ignored column names. Up to 24 shared columns get clickable buttons. Wider tables use the text field.
- Select **Compare shared columns only** to report new and removed columns separately. Exclude noisy columns such as timestamps or trim whitespace in non-key cells. A dash on screen is a missing value and an empty string displays as `""`.
- Reports contain your data. Check the contents before sharing.

## Command line

With Node 18+ from the project folder:

```sh
node cli.cjs --xlsx changes.xlsx "Order,SKU" samples/before.xlsx samples/after.xlsx
node cli.cjs --sheet-a 订单 --sheet-b 订单 "订单号,商品" samples/before.xlsx samples/after.xlsx
node cli.cjs --check --ignore Updated --trim --shared id old.csv new.csv
```

Default output is JSON. `--xlsx` creates a new workbook and refuses to overwrite a file. The first sheet is selected unless you supply a sheet name. With `--check`, changes to rows or columns exit 1. Invalid input exits 2.

## Development

```sh
node test.cjs
node --test workbook.test.cjs
node bundle.cjs RowLens.html
```

Excel I/O uses a [local copy of SheetJS CE 0.20.3](vendor/README.md) under [Apache 2.0](vendor/SheetJS-LICENSE.txt). The comparison logic was inspired by [csv-diff](https://github.com/simonw/csv-diff) and its [composite key discussion](https://github.com/simonw/csv-diff/issues/36).

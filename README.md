# RowLens

**Compare two spreadsheet selections in your browser.** Match on multiple columns, even if rows and columns moved. No installation, account, analytics or server.

**[Try the live demo](https://wll4188.github.io/RowLens/)** · [Download index.html](https://github.com/wll4188/RowLens/releases/latest/download/index.html) or clone this repository and open `index.html` locally.

![A sample order comparison showing one changed, one added and one removed row](preview.png)

## Try it in 30 seconds

1. Open the file. The example shows Tea increasing from 12 to 16.
2. Change the key from **Order, SKU** to **Order**. RowLens flags the two lines sharing order 001 instead of quietly discarding one.
3. Clear the example. Paste two rectangular ranges including headers, enter your key column names and click **Compare**.

## 中文用法

下载并双击打开 index.html，点击右上角切换语言。清空示例，从 Excel 复制两块带表头的区域，填写匹配列，例如「订单号, 商品编码」。行列换序不影响匹配。遇到重复键会提示记录位置，避免漏掉同一订单的第二个商品。

## Scope

- Paste tab-separated cells or open UTF-8 CSV and TSV files up to 8 MB each. CSV uses commas and double quotes. Use unique column names. Key and ignored column names cannot contain commas or surrounding spaces.
- By default column names must match. Select **Compare shared columns only** to list new and removed columns separately. **Ignore columns** removes volatile values such as timestamps from comparison. Trimming applies to non-key cells only.
- Compares exact displayed text, including leading zeros. Formatting, underlying formulas and workbook files are outside scope. A key edit counts as removal and addition.
- Counts refer to rows. Filter by status or search the details, 100 per page. Export saves **all** changes as JSON, regardless of filters. Missing values are null. Blank records are skipped.
- Processing runs in the current tab. For sensitive data use the downloaded file in a trusted offline browser.

## Terminal

```sh
node cli.cjs "Order,SKU" old.csv new.tsv
node cli.cjs --check --ignore Updated --trim --shared id old.csv new.csv
```

The CLI prints JSON. With `--check`, changes to rows or columns exit 1. Invalid input exits 2. Output includes key values and cell contents. Keep private files and reports out of public logs.

## Development

Run **node test.cjs** with Node 18+. No packages required. Reproducible bug reports with synthetic data are welcome.

Inspired by [csv-diff](https://github.com/simonw/csv-diff) and the [composite key discussion](https://github.com/simonw/csv-diff/issues/36). Independent implementation.

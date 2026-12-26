// Read only complete slicer comment lines. Printer commands are never evaluated.
const windowSize = 256 * 1024;
const binary = 'Use plain-text G-code. Archives and binary files are unsupported.';

export function parseGrams(text) {
  if (typeof text !== 'string' || text.includes('\0')) throw Error(binary);
  const rows = new Map();
  for (const line of text.split(/\r\n|\n|\r/)) {
    const match = /^\s*;\s*(total\s+)?filament\s+used\s*\[g\]\s*=(.*)$/i.exec(line);
    if (!match) continue;
    if (match[2].length > 2048) throw Error('Gram summary is too long. Check the original slicer.');
    const key = match[1] ? 'total' : 'parts';
    const items = match[2].split(',').map(v => v.trim());
    if ((key === 'total' && items.length !== 1) || items.length > 128 ||
        items.some(s => !/^\d{1,6}(?:\.\d{1,6})?$/.test(s)))
      throw Error('Unrecognized gram summary. Check the original slicer.');
    // Use integer micrograms so 41.1 g always rounds to 41.1 g.
    const values = items.map(s => Math.round(Number(s) * 1e6));
    if (rows.has(key) && rows.get(key).join() !== values.join())
      throw Error('Conflicting gram comments. Use one sliced plate per file.');
    rows.set(key, values);
  }
  const parts = rows.get('parts');
  const sum = parts?.reduce((a, b) => a + b, 0);
  const total = rows.get('total')?.[0] ?? sum;
  if (total === undefined) throw Error('No gram summary found. Enter the slicer total manually.');
  if (total <= 0 || total > 50000e6) throw Error('Check the weight. Expected more than 0 and at most 50,000 g.');
  if (sum !== undefined && (!sum || Math.abs(total - sum) > 10000))
    throw Error('The total and per-tool grams disagree. Check the slicer.');
  const multiple = parts?.filter(v => v > 0).length > 1;
  return {reported: total / 1e6, grams: multiple ? null : Math.ceil(Math.max(sum ?? 0, total) / 1e5) / 10,
    tools: parts?.map(v => v / 1e6) ?? null};
}

export async function readGrams(file) {
  if (!file || !Number.isSafeInteger(file.size) || file.size <= 0) throw Error('Choose a non-empty G-code file.');
  const short = file.size <= 2 * windowSize;
  const start = await file.slice(0, short ? file.size : windowSize).text();
  if (/^(?:GCDE|PK\x03\x04)/.test(start) || start.includes('\0')) throw Error(binary);
  if (short) return parseGrams(start);
  const end = await file.slice(file.size - windowSize).text();
  // A partial line at either cut must never turn a larger number into a smaller one.
  const left = Math.max(start.lastIndexOf('\n'), start.lastIndexOf('\r'));
  const right = end.search(/[\r\n]/);
  return parseGrams((left < 0 ? '' : start.slice(0, left)) + '\n' + (right < 0 ? '' : end.slice(right + 1)));
}

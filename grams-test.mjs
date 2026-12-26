import assert from 'node:assert/strict';
import {readGrams, parseGrams} from './grams.mjs';
import {plan} from './plan.mjs';
const total = x => '; total filament used [g] = ' + x;
const per = x => '; filament used [g] = ' + x;
const file = (...text) => readGrams(new Blob(text));
const a = parseGrams([per('0.00, 41.12'), total('41.12'), '; total filament used for wipe tower [g] = 3.25'].join('\r\n'));
assert.deepEqual(a, {reported:41.12, grams:41.2, tools:[0,41.12]});
assert.equal(plan({spools:[{gross:46.3,tare:0}],jobs:[{grams:a.grams}]}).placed,1);
assert.deepEqual(parseGrams(per('8.6, 4.2')), {reported:12.8, grams:null, tools:[8.6,4.2]});
assert.equal(parseGrams(total('41.1')).grams,41.1);
assert.equal(parseGrams(per('0.001')).grams,0.1);
assert.equal(parseGrams(total('50000')).grams,50000);
assert.equal(parseGrams(total('5.00')+'\n'+per('5.01')).grams,5.1);
assert.equal(parseGrams(total('25')+'\n'+total('25.00')).reported,25);
for (const bad of ['0','50000.01','-3','3e4','5, 6','abc','5.4 m','', '7.0000005'])
  assert.throws(() => parseGrams(total(bad)));
for (const bad of ['; filament used [mm] = 123', 'G1 E55', total('3')+'\n'+total('4'),per('1,,5'),per('8')+'\n'+total('4')])
  assert.throws(() => parseGrams(bad));
for (const bad of ['GCDE','PK\x03\x04','\0']) await assert.rejects(file(bad+'\n'+total('25')));
await assert.rejects(file(''));
const filler = 'G1 X0\n'.repeat(100000);
assert.equal((await file(total('9.15'),'\n',filler)).grams,9.2);
assert.equal((await file(filler,total('77.5'))).grams,77.5);
await assert.rejects(file(filler,total('3'),'\n',filler));
const cut = ' '.repeat(256*1024-total('12').length-1)+'\n'+total('123.456');
await assert.rejects(file(cut,'\n',filler));
await assert.rejects(file(total('90'),'\n',filler,total('91')));
console.log('G-code summaries, mixed tools, precision, bad data, cut lines and queue integration passed.');

import { plan } from './plan.mjs';
import { readFileSync } from 'node:fs';
const input=JSON.parse(readFileSync(process.argv[2] || new URL('./example.json', import.meta.url),'utf8'));
console.log(JSON.stringify(plan(input),null,2));

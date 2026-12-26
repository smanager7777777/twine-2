// Разбор «что осталось кодом» в истории: node konstruktor/tools/razbor.mjs <файл.twee> [--full] [--screens]
// Считает теми же функциями, что и программа: цифры сходятся со счётчиком «осталось кодом» на экране.
import fs from 'fs';
import {readTwee, isScreen} from '../src/model/story-file';
import {codeBits, parseParts, rawOf} from '../src/model/parts';

const [file, ...flags] = process.argv.slice(2);
const text = fs.readFileSync(file, 'utf8');
const passages = readTwee(text).passages.filter(isScreen);
const kinds = new Map<string, Array<{name: string; code: string}>>();
let dirty = 0;

for (const p of passages) {
	const parts = parseParts(p.text);

	if (parts.map(x => rawOf(p.text, x)).join('') !== p.text) {
		console.error(`НЕ СХОДИТСЯ: ${p.name}`);
		process.exitCode = 1;
	}

	const bits = codeBits(p.text, parts);

	if (bits.length) {
		dirty++;
	}
	if (bits.length && flags.includes('--screens')) {
		console.log(`# ${p.name}`);
		bits.forEach(b => console.log(`    ${b.kind}: ${b.code.replace(/\s+/g, ' ').slice(0, 260)}`));
	}
	bits.forEach(b => kinds.set(b.kind, [...(kinds.get(b.kind) ?? []), {name: p.name, code: b.code}]));
}
console.log(`экранов и событий: ${passages.length}; с кодом: ${dirty}; вставок: ${[...kinds.values()].reduce((n, x) => n + x.length, 0)}`);
[...kinds].sort((a, b) => b[1].length - a[1].length).forEach(([kind, list]) => {
	const screens = [...new Set(list.map(x => x.name))];

	console.log(`${String(list.length).padStart(4)}  ${kind} — экранов ${screens.length}`);
	if (flags.includes('--full')) {
		[...new Set(list.map(x => x.code.replace(/\s+/g, ' ').slice(0, 170)))].slice(0, 14).forEach(c => console.log(`        ${c}`));
		console.log(`        [${screens.slice(0, 12).join(' · ')}${screens.length > 12 ? ' …' : ''}]`);
	}
});

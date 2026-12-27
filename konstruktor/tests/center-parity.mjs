// Конструктор-06: центр пробы (src/net/center.ts — переведён с Java) против проверок настоящего центра: tests/net-test.mjs из signaly-app
// идёт по нему тем же путём, что по Java, — вместо `java … SgCenter` запускается tools/center-host.ts. Не проходить должны ровно пять:
// файл центра после перезапуска, страница в браузере, забитая очередь Wi-Fi — этого в пробе нет.
// После каждого обновления центра: node konstruktor/tools/center.mjs ../signaly-app && node konstruktor/tests/center-parity.mjs ../signaly-app (~1 мин)
import {spawnSync} from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {buildTs} from '../tools/run-ts.mjs';

const app = path.resolve(process.argv[2] ?? '../signaly-app');
const host = await buildTs('center-host.ts');
const bin = fs.mkdtempSync(path.join(os.tmpdir(), 'center-java-'));
const java = spawnSync('which', ['java'], {encoding: 'utf8'}).stdout.trim();

fs.writeFileSync(
	path.join(bin, 'java'),
	`#!/bin/bash\nargs=("$@")\nfor i in "\${!args[@]}"; do\n\tif [ "\${args[$i]}" = ru.signaly.net.SgCenter ]; then exec "${process.execPath}" "${host}" "\${args[@]:$((i+1))}"; fi\ndone\nexec "${java}" "$@"\n`,
	{mode: 0o755}
);

const out = spawnSync('node', ['tests/net-test.mjs'], {cwd: app, encoding: 'utf8', env: {...process.env, PATH: `${bin}:${process.env.PATH}`}, timeout: 300000}).stdout ?? '';
const failed = [...out.matchAll(/^\s*✗ (.*)$/gm)].map(m => m[1]);
const known = [/перезапуска центр помнит состояние/, /перезапуска центр помнит переписку/, /перезапуска счёт выдач/, /страница центра в браузере/, /не успевает принимать/];
const extra = failed.filter(f => !known.some(k => k.test(f)));
const total = /(\d+)\/(\d+) проверок/.exec(out);
const ok = !!total && !extra.length && failed.length <= known.length;

console.log(ok ? `OK   центр тот же: ${total[1]} из ${total[2]}, не прошли только ${failed.length} про файл, браузер и Wi-Fi` : `FAIL центр ведёт себя иначе: ${extra.join('; ') || out.slice(-600)}`);
fs.rmSync(bin, {force: true, recursive: true});
fs.rmSync(path.dirname(host), {force: true, recursive: true});
process.exit(ok ? 0 : 1);

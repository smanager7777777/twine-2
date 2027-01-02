// Конструктор СИГНАЛЫ (КН-06): центр сети приложения — в программу. Код центра тот же, что на телефоне мастера:
// android/…/net/SgCenter.java клона signaly-app переводится в konstruktor/src/net/center-java.ts (руками не править).
// Нужен JDK 17+. node konstruktor/tools/center.mjs ../signaly-app [--check]   (--check — только сверить, код 1 — центр в приложении новее)
import {execFileSync} from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const root = path.resolve(path.dirname(process.argv[1]), '..');
const app = path.resolve(process.argv[2] ?? '../signaly-app');
const net = path.join(app, 'android/app/src/main/java/ru/signaly/net');
const out = path.join(root, 'src/net/center-java.ts');
const source = fs.readFileSync(path.join(net, 'SgCenter.java'));
const sha = crypto.createHash('sha256').update(source).digest('hex').slice(0, 16);

if (process.argv.includes('--check')) {
	const same = fs.readFileSync(out, 'utf8').includes(`sha256 ${sha}`);

	console.log(same ? 'центр тот же, что в приложении' : 'ЦЕНТР В ПРИЛОЖЕНИИ НОВЕЕ — node konstruktor/tools/center.mjs <клон signaly-app>');
	process.exit(same ? 0 : 1);
}

// Файл центра в пробе не нужен: чтение, запись и запуск из командной строки — пустые.
const empty = ['main', 'writeFile', 'write', 'load', 'start', 'formerLoop'].map(name => `SgCenter.${name}`).join(',');
const open = ['tree', 'code', 'api', 'util'].flatMap(name => ['--add-exports', `jdk.compiler/com.sun.tools.javac.${name}=ALL-UNNAMED`]);
const files = fs.readdirSync(net).filter(name => name.endsWith('.java')).map(name => path.join(net, name));
const js = execFileSync(
	'java',
	['-Dfile.encoding=UTF-8', '-Dstdout.encoding=UTF-8', '-Dstderr.encoding=UTF-8', ...open, path.join(root, 'tools/center/Java2Js.java'), 'SgCenter', empty, ...files],
	{encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'inherit']}
);
const used = /\/\* lib: (.*) \*\//.exec(js)[1].split(' ');
const have = fs.readFileSync(path.join(root, 'src/net/java.ts'), 'utf8');
const missing = used.filter(name => !new RegExp(`^\\t${name}[,:]`, 'm').test(have));

if (missing.length) {
	console.error(`В src/net/java.ts нет: ${missing.join(', ')}`);
	process.exit(1);
}

let commit = '';

try {
	commit = `, коммит ${execFileSync('git', ['-C', app, 'rev-parse', '--short', 'HEAD'], {encoding: 'utf8'}).trim()}`;
} catch {
	// клон без git
}
fs.writeFileSync(
	out,
	`// Собрано из signaly-app (MIT): SgCenter.java, sha256 ${sha}${commit}. Руками не править — node konstruktor/tools/center.mjs.\n` +
		`/* eslint-disable */\n// @ts-nocheck\nimport {J, SgJson, SgLight, SgWs} from './java';\n\n${js.replace(/\/\* lib: .*\*\/\s*$/, '').trim()}\n\nexport {SgCenter};\n`
);
console.log(`ok ${path.relative(process.cwd(), out)} — ${(fs.statSync(out).size / 1024).toFixed(0)} КБ${commit}`);

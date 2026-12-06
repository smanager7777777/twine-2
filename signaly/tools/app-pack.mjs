// СИГНАЛЫ, twine-2 (Терминал-03; ответ Ф-13 б): тестовый пакет приложения — не копия в репозитории, а файл
// test-net-pack.sgpack из последнего релиза signaly-app (его собирает tests/net-pack.mjs приложения при
// каждой сборке). Скачивается в signaly/tests/.app-pack/ (в .gitignore) вместе с именем релиза (tag.txt).
//   node signaly/tools/app-pack.mjs            — скачать, если файла нет или он старше суток
//   node signaly/tools/app-pack.mjs --force    — скачать заново
//   node signaly/tools/app-pack.mjs --tag build-113 — пакет определённого релиза
// Проверка signaly-t03 вызывает этот скрипт сама, если пакета нет. Нужен curl (есть в Linux, macOS, Windows 10+).
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, renameSync, statSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const dir = join(root, 'signaly/tests/.app-pack');
const file = join(dir, 'test-net-pack.sgpack');
const repo = 'https://github.com/smanager7777777/signaly-app/releases';
const a = process.argv.slice(2);
const tagArg = a.includes('--tag') ? a[a.indexOf('--tag') + 1] : '';
const fresh = existsSync(file) && Date.now() - statSync(file).mtimeMs < 24 * 3600 * 1000;

if (fresh && !a.includes('--force') && !tagArg) {
	console.log(`app-pack: есть ${file}`);
	process.exit(0);
}
mkdirSync(dir, {recursive: true});

const curl = (...x) => execFileSync('curl', ['-sS', '--retry', '2', ...x], {encoding: 'utf8', maxBuffer: 1 << 24});
// Имя релиза: /releases/latest/download/<файл> отвечает переадресацией на /releases/download/<имя>/<файл>.
const tag =
	tagArg ||
	(/\/download\/([^\s/]+)\//.exec(curl('-o', '/dev/null', '-w', '%{redirect_url}', `${repo}/latest/download/test-net-pack.sgpack`)) ?? [])[1] ||
	'';

if (!tag) {
	console.error('app-pack: не удалось узнать последний релиз signaly-app');
	process.exit(1);
}
curl('-fL', '-o', file + '.part', `${repo}/download/${tag}/test-net-pack.sgpack`);
renameSync(file + '.part', file);
writeFileSync(join(dir, 'tag.txt'), tag + '\n');
console.log(`app-pack: ${tag} → ${file} (${statSync(file).size} Б)`);

// Экспресс Т18 (К5; 06, 176, 411, 423, 529, 874, 886), движок 48 — проверка в Chromium: отсеки из пакета приложения <<sg-rooms>> — неизвестного нет,
// закрытый с замком, открылся ключом центра, статус с начала главы, QR, каюта без QR, строка событий; <<sg-net room>>, <<sg-net ask>>,
// <<sg-roomcode>>, красный лист у находки. Перед запуском: npx tsc -p signaly/tools/tsconfig.json
// node rooms-play.mjs <история.twee (шаблон)> <папка с media> <playwright> [<папка снимков>]
import {createRequire} from 'module';
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';

const [storyPath, gameDir, playwrightPath, shots] = process.argv.slice(2);
const require = createRequire(path.resolve('package.json'));
const {chromium} = require(playwrightPath);
const here = path.dirname(new URL(import.meta.url).pathname);
const rooms = [
	{id: 'r1', name: 'Первый', code: 'QR-1', status: 'open', text: 'Описание из пакета'},
	{id: 'r2', name: 'Второй', code: 'QR-2', status: 'locked', lockedText: 'Не войти'},
	{id: 'r3', name: 'Третий', code: 'QR-3', status: 'unknown'},
	{id: 'r4', name: 'Каюта', code: 'QR-4', status: 'open', owner: 'p1', text: 'Койка'},
	{id: 'r5', name: 'Со второй', code: 'QR-5', status: 'locked', byCh: {2: 'better'}},
	{id: 'r6', name: 'Скрытый', code: 'QR-6', status: 'open'}
];
let base = fs.readFileSync(storyPath, 'utf8').replace(/\r\n/g, '\n').replace(/\s*$/, '\n');
const lines = rooms.map(r => `<<app-room>>${JSON.stringify(r)}<</app-room>>`).join('\n');

base += `
:: Приложение {"position":"900,0","size":"100,100"} [app-settings]
<<app-general>>{"title":"Проба"}<</app-general>>
<<app-chapter>>{"id":"c1","name":"1"}<</app-chapter>>
<<app-chapter>>{"id":"c2","name":"2"}<</app-chapter>>
${lines}
`.replace('{"position":"900,0","size":"100,100"} [app-settings]', '[app-settings] {"position":"900,0","size":"100,100"}');

const test =
	base +
	`
:: Борт {"position":"100,0","size":"100,100"}
<<sg-bridge>>
<<sg-heaps>>
<<sg-heap "Куча" after "Опознано" text "О" code "K" sheet "k7">>
<</sg-heaps>>
<<sg-rooms columns 3 locksound "media/audio/lock-test.wav" volume 30>>
<<sg-room "r6" hide>>
<<sg-room "r5" goto "Экран отсека">>
<<sg-room "r1" img "media/room.png">>
<</sg-rooms>>

:: Экран отсека {"position":"200,0","size":"100,100"}
<<sg-roomcode "r5" button "КОД">>

:: Команды {"position":"300,0","size":"100,100"}
<<link "отсек">><<sg-net room "Второй" open>><</link>> <<link "запрос">><<sg-net ask "Т" "Вопрос?" yes "да-1" no "нет-1" to "1">><</link>>
`;

fs.mkdirSync(path.join(gameDir, 'media/audio'), {recursive: true});
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'sine=f=200:r=8000:d=1', path.join(gameDir, 'media/audio/lock-test.wav')]);
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=gray:s=320x180', '-frames:v', '1', path.join(gameDir, 'media/room.png')]);
fs.writeFileSync(path.join(gameDir, 'rooms-test.twee'), test);
execFileSync('node', [path.join(here, 'publish-twee.mjs'), path.join(gameDir, 'rooms-test.twee'), path.join(gameDir, 'rooms-test.html')]);

const results = [];
const check = (name, ok, more = '') => {
	results.push(!!ok);
	console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${ok || !more ? '' : ' — ' + JSON.stringify(more)}`);
};
const browser = await chromium.launch({args: ['--autoplay-policy=no-user-gesture-required']});
const errors = [];
const page = await browser.newPage({viewport: {width: 1920, height: 1080}});

page.on('pageerror', e => errors.push(e.message));
page.on('console', m => m.type() === 'error' && !/Failed to load resource|ERR_FILE/.test(m.text()) && errors.push(m.text()));

// центр сети не нужен: состояние кладём в SgTermNet.state, отправленное — записываем
await page.addInitScript(() => {
	const play = HTMLMediaElement.prototype.play;

	window.locks = [];
	HTMLMediaElement.prototype.play = function () {
		/lock-test/.test(this.src) && window.locks.push(Math.round(this.volume * 100));
		return play.call(this);
	};
});
await page.goto('file://' + path.join(path.resolve(gameDir), 'rooms-test.html'));
await page.waitForSelector('#sg-start');
await page.click('#sg-start');
await page.waitForSelector('.passage');
await page.waitForTimeout(300);
await page.evaluate(() => {
	document.fullscreenElement && document.exitFullscreen();
	const N = window.SgTermNet;

	window.sent = [];
	N.set = (key, value) => { key === 'radio' || window.sent.push(['set', key, value]); N.state[key] = value; };
	N.msg = (to, kind, body) => window.sent.push(['msg', to, kind, body]);
	N.notify = (title, text, to) => window.sent.push(['notify', title, text, to]);
});
const go = async name => {
	await page.evaluate(n => SugarCube.Engine.play(n), name);
	await page.waitForTimeout(350);
};
const until = (fn, arg, ms = 6000) => page.waitForFunction(fn, arg, {timeout: ms}).then(() => true, () => false);
const tiles = () => page.evaluate(() => [...document.querySelectorAll('.sg-room')].map(e => `${e.querySelector('.sg-tile-name').textContent}:${e.dataset.st}`).join());
const put = (key, value) => page.evaluate(([k, v]) => { window.SgTermNet.state[k] = v; }, [key, value]);
const close = () => page.evaluate(() => SugarCube.Dialog.close());
const click = name => page.click(`.sg-room >> text=/^${name}$/`);

await go('Борт');
check('неизвестного и скрытого нет; сперва — со строкой в блоке, остальные — как в пакете', (await tiles()) === 'Со второй:locked,Первый:open,Второй:locked,Каюта:open', await tiles());
check('на закрытых — замок', await page.evaluate(() => [...document.querySelectorAll('.sg-room')].every(e => !!e.querySelector('.sg-room-lock') === (e.dataset.st === 'locked'))));
check('заголовок и отсеки — отдельно от файлов мостика', await page.evaluate(() => document.querySelectorAll('.sg-bridge').length === 2 && document.querySelector('.sg-bridge-rooms .sg-bridge-head').textContent === 'ОТСЕКИ'));
if (shots) await page.waitForTimeout(700).then(() => page.screenshot({path: path.join(shots, 'rooms.png')}));

await click('Второй');
check('закрытый: свой текст, звук, без QR', (await page.textContent('#ui-dialog-body')).trim() === 'Не войти' && !(await page.$('#ui-dialog-body .sg-heap-code')) && (await page.evaluate(() => window.locks.join())) === '30', [await page.textContent('#ui-dialog-body'), await page.evaluate(() => window.locks)]);
await close();
await click('Со второй');
check('закрытый со своим экраном — не открывает; надпись по умолчанию', (await page.evaluate(() => SugarCube.State.passage)) === 'Борт' && /ЗАБЛОКИРОВАНО/.test(await page.textContent('#ui-dialog-body')));
await close();
await click('Первый');
check('открытый: картинка, описание пакета, кнопка', (await page.getAttribute('#ui-dialog-body .sg-room-img', 'src')) === 'media/room.png' && /Описание из пакета/.test(await page.textContent('#ui-dialog-body')));
await page.click('#ui-dialog-body .sg-heap-code');
check('QR — тот же, что на двери', (await page.getAttribute('.sg-qr-show', 'data-code')) === 'QR-1');
await page.keyboard.press('Escape');
await close();
await click('Каюта');
check('каюта — описание без QR (529)', /Койка/.test(await page.textContent('#ui-dialog-body')) && !(await page.$('#ui-dialog-body .sg-heap-code')));
await close();

/* статусы от телефонов и по главам */
await put('room:r3', {st: 'open', at: Date.now(), ch: 1});
check('телефон открыл неизвестный — плитка появилась сама', await until(() => /Третий/.test(document.querySelector('.sg-bridge-rooms').textContent)), await tiles());
check('статус — от центра', await page.evaluate(() => SugarCube.setup.signaly.roomStatus('r3') === 'open'));
await put('chapter', {n: 2, at: Date.now()});
check('с начала главы 2 — улучшен', await until(() => document.querySelector('.sg-room[data-st="better"]')));
await put('room:r5', {st: 'truth', at: Date.now(), ch: 2});
check('решение этой главы важнее статуса главы', (await page.evaluate(() => SugarCube.setup.signaly.roomStatus('r5'))) === 'truth');
await until(() => document.querySelector('.sg-room[data-st="truth"]'));
await click('Со второй');
await page.waitForTimeout(400);
check('открытый со своим экраном — экран', (await page.evaluate(() => SugarCube.State.passage)) === 'Экран отсека');
await page.click('.passage .sg-heap-code');
check('кнопка QR на экране отсека', (await page.getAttribute('.sg-qr-show', 'data-code')) === 'QR-5' && (await page.textContent('.passage .sg-heap-code')) === 'КОД');
await page.keyboard.press('Escape');

/* команды терминала */
await go('Команды');
await page.click('.passage a >> nth=0');
let sent = await page.evaluate(() => window.sent);
check('<<sg-net room>>: статус с главой, уведомление об открытии', sent.some(x => x[0] === 'set' && x[1] === 'room:r2' && x[2].st === 'open' && x[2].ch === 2) && sent.some(x => x[0] === 'notify' && x[1] === 'ОТКРЫТ ОТСЕК' && x[2] === 'Второй'), sent);
await page.click('.passage a >> nth=0');
check('открыт ещё раз — уведомления нет', (await page.evaluate(() => window.sent.filter(x => x[0] === 'notify').length)) === 1);
await page.click('.passage a >> nth=1');
sent = await page.evaluate(() => window.sent.filter(x => x[2] === 'ask'));
check('<<sg-net ask>>: запрос персонажу с событиями ответа', sent.length === 1 && sent[0][3].title === 'Т' && sent[0][3].text === 'Вопрос?' && sent[0][3].evYes === 'да-1' && sent[0][3].evNo === 'нет-1' && !!sent[0][3].id && String(sent[0][1]) !== '', sent);

/* красный лист */
await go('Борт');
const heap = () => page.evaluate(() => { const b = [...document.querySelectorAll('.sg-bridge')].find(x => x.sgHeaps); return b ? b.sgHeaps.rows.length : 0; });

check('находка с красным листом на месте', (await heap()) === 1);
const open9 = () => page.evaluate(() => { [...document.querySelectorAll('.sg-bridge-tile:not(.sg-room)')].at(-1)?.click(); return document.querySelector('.sg-bridge').textContent; });

await put('sheet:k7', {st: 'bad', at: 1, ch: 2, acc: 'p1'});
check('лист повреждён — название прежнее', /Куча/.test(await open9()) && !/Опознано/.test(await open9()), await open9());
await put('sheet:k7', {st: 'true', at: 2, ch: 3, acc: 'p1'});
check('прочитан целиком — новое название', await until(() => /Опознано/.test(document.querySelector('.sg-bridge').textContent)), await open9());

check('ошибок в консоли нет', errors.length === 0, errors);
await browser.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);

// Экспресс Т22 (К12; 06, 418, 527, 591, 863), движок 51 — проверка в Chromium: порицание на весь экран, музыка сцены с нужного места,
// блок «Синтез» <<sg-synth>> — появляется по событию, числа, загрузка до 90 % и сбой, каждый раз короче, перезагрузка.
// Перед запуском: npx tsc -p signaly/tools/tsconfig.json
// node scenes-play.mjs <история.twee (шаблон)> <папка с media> <playwright> [<папка снимков>]
import {createRequire} from 'module';
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';

const [storyPath, gameDir, playwrightPath, shots] = process.argv.slice(2);
const require = createRequire(path.resolve('package.json'));
const {chromium} = require(playwrightPath);
const here = path.dirname(new URL(import.meta.url).pathname);
const test =
	fs.readFileSync(storyPath, 'utf8').replace(/\r\n/g, '\n').replace(/\s*$/, '\n') +
	`
:: Синтез {"position":"100,0","size":"100,100"}
<<sg-synth title "Строка синтеза" ask "Запустить?" yes "Да" box "QR-SYNTH" boxvar "$synth" stock "$stock" hand "doses" seconds 3 step 1 least 1 glitch "Сбой 90" event "synth-90" text "Извлечено {x}, нужно {need}, сейчас {now}" exit "Борт сцены">>

:: Борт сцены {"position":"200,0","size":"100,100"}
Борт
`;
const withPhones =
	test +
	`
:: Строка событий [sg-ticker] {"position":"300,0","size":"100,100"}
<<sg-ticker "Борт сцены">>
<<sg-phones shame "СЛОВО" shamesec 8 shamesound "media/audio/shame-test.wav" shamevolume 30 scenemusic "media/audio/scene-test.wav" scenevolume 50>>
`;

fs.mkdirSync(path.join(gameDir, 'media/audio'), {recursive: true});
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'sine=f=250:r=8000:d=1', path.join(gameDir, 'media/audio/shame-test.wav')]);
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'sine=f=150:r=8000:d=40', path.join(gameDir, 'media/audio/scene-test.wav')]);
fs.writeFileSync(path.join(gameDir, 'scenes-test.twee'), withPhones);
execFileSync('node', [path.join(here, 'publish-twee.mjs'), path.join(gameDir, 'scenes-test.twee'), path.join(gameDir, 'scenes-test.html')]);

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
const start = async () => {
	await page.waitForSelector('#sg-start');
	await page.click('#sg-start');
	await page.waitForSelector('.passage');
	await page.waitForTimeout(300);
	await page.evaluate(() => {
		document.fullscreenElement && document.exitFullscreen();
		const N = window.SgTermNet;

		window.sent = [];
		N.set = (key, value) => { N.state[key] = value; };
		N.msg = (to, kind, body) => window.sent.push([kind, body]);
		N.glitch = (name, to) => window.sent.push(['glitch', name, to]);
		N.event = name => window.sent.push(['event', name]);
	});
};
const go = async name => {
	await page.evaluate(n => SugarCube.Engine.play(n), name);
	await page.waitForTimeout(350);
};
const until = (fn, arg, ms = 6000) => page.waitForFunction(fn, arg, {timeout: ms}).then(() => true, () => false);
const put = (key, value) => page.evaluate(([k, v]) => { window.SgTermNet.state[k] = v; SugarCube.setup.signaly.tickerCheck(); }, [key, value]);
const scene = () => page.evaluate(() => { SugarCube.setup.signaly.tickerCheck(); return SugarCube.setup.signaly.sceneNow(); });
const now = () => page.evaluate(() => window.SgTermNet.now());
const synth = () => page.evaluate(() => ({text: document.querySelector('.sg-synth')?.textContent || '', s: {...SugarCube.State.variables.sgSynth}, stock: SugarCube.State.variables.stock}));

await page.goto('file://' + path.join(path.resolve(gameDir), 'scenes-test.html'));
await start();

/* 1. Порицание */
const dot = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

await put('shame', {acc: 'p1', name: 'Имя', role: 'Роль', photo: dot, at: await now()});
check('порицание: слово, роль, снимок, отсчёт', await page.evaluate(() => { const s = document.querySelector('.sg-shame'); return !!s && s.querySelector('.sg-shame-word').textContent === 'СЛОВО' && s.querySelector('.sg-shame-role').textContent === 'Роль' && !s.querySelector('img').hidden && Number(s.querySelector('.sg-shame-left').textContent) > 5; }));
if (shots) await page.screenshot({path: path.join(shots, 'shame.png')});
check('исчезает само', await until(() => { SugarCube.setup.signaly.tickerCheck(); return !document.querySelector('.sg-shame'); }, null, 11000));
await put('shame', {acc: 'p1', name: 'Имя', role: '', photo: '', at: await now()});
check('повторилось — снова; нет роли — имя, нет снимка — без рамки', await page.evaluate(() => { const s = document.querySelector('.sg-shame'); return !!s && s.querySelector('.sg-shame-role').textContent === 'Имя' && s.querySelector('img').hidden; }));
await put('shame', {acc: 'p1', name: 'Имя', role: 'Роль', at: (await now()) - 60000});
check('старое (терминал был выключен) — не показывается', await page.evaluate(() => !document.querySelector('.sg-shame')));

/* 2. Музыка сцены */
await put('scene', {st: 'fall', victim: 'p1', at: (await now()) - 10000});
check('сцена началась 10 с назад — музыка с этого места', await until(() => { const m = SugarCube.setup.signaly.sceneNow().music; return m && !m.paused && m.at > 9 && m.at < 14; }), await scene());
await put('scene', {st: 'gone', victim: 'p1', at: await now()});
check('тишина — музыка затихла', (await scene()).music === null);

/* 3. Синтез */
await page.evaluate(() => { SugarCube.State.variables.stock = 4; SugarCube.State.variables.synth = 0; Object.assign(window.SgTermNet.state, {scene: null, 'var:doses@p1': 3, 'var:doses@p2': 2, 'var:other@p1': 50}); });
await go('Синтез');
check('до события строки нет (527)', (await synth()).text === '');
await page.evaluate(() => { const V = SugarCube.State.variables; const n = V.sgNet || (V.sgNet = {}); (n.got || (n.got = {}))['event|scene-info|'] = 1; });
check('прочитали сведения — строка появилась сама', await until(() => /Строка синтеза/.test(document.querySelector('.sg-synth').textContent)));
await page.click('.sg-synth-line');
check('вопрос и две одинаковые кнопки', await page.evaluate(() => document.querySelectorAll('.sg-synth-yes').length === 2 && [...document.querySelectorAll('.sg-synth-yes')].every(b => b.textContent === 'Да')));
await page.click('.sg-synth-yes >> nth=1');
let s = await synth();
check('нужно: шкафчик 4 + на руках 5 + 5; из шкафчика извлечено', /Извлечено 4, нужно 14, сейчас 4/.test(s.text) && s.stock === 0 && !!(await page.$('.sg-synth-qr svg')), s);
await page.evaluate(() => { SugarCube.State.variables.synth = 5; });
check('отдали с телефонов — число на экране обновилось', await until(() => /сейчас 9/.test(document.querySelector('.sg-synth').textContent)));
if (shots) await page.screenshot({path: path.join(shots, 'synth.png')});
await page.click('.sg-synth-go');
check('загрузка: полоса', await until(() => !!document.querySelector('.sg-synth-bar') && parseFloat(document.querySelector('.sg-synth-bar div').style.width) > 5));
check('на 90 % — назад, у всех телефонов сбой и событие', (await until(() => /сейчас 9/.test(document.querySelector('.sg-synth').textContent), null, 8000)) && (await page.evaluate(() => window.sent.some(x => x[0] === 'glitch' && x[1] === 'Сбой 90' && x[2].length === 0) && window.sent.some(x => x[0] === 'event' && x[1] === 'synth-90'))), await page.evaluate(() => window.sent));
await page.click('.sg-synth-go');
check('второй раз — короче', (await synth()).s.sec === 2, (await synth()).s);
await page.waitForTimeout(400);
await page.reload();
await start();
await page.evaluate(() => { SugarCube.State.variables.synth = 5; });
await go('Синтез');
check('перезагрузили во время загрузки — сбой и экран с числами', await until(() => /нужно 14/.test(document.querySelector('.sg-synth').textContent), null, 8000), await synth());
await page.click('.sg-synth-back');
await page.waitForTimeout(400);
check('«НАЗАД» — другой экран', (await page.evaluate(() => SugarCube.State.passage)) === 'Борт сцены');
await go('Синтез');
await page.click('.sg-synth-line');
check('вернулись — сразу к числам, без вопроса', /нужно 14/.test((await synth()).text));
await put('scene', {st: 'gone', victim: 'p1', at: await now()});
check('сцена кончилась — строки нет', await until(() => document.querySelector('.sg-synth').textContent === ''));

check('ошибок в консоли нет', errors.length === 0, errors);
await browser.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);

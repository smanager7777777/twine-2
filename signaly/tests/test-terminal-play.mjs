// Проверка сессии 40 (Т30-1 А, Т31-4 А; сессия 41 — Т32-2 А: новое наверху, экран «Т11 Номер») в Chromium: тестовая история «Тест терминала» (signaly/tests/test-terminal/test-terminal.twee)
// с настоящим центром сети (Java из signaly-app): все экраны без ошибок SugarCube, личные с терминала, код «+1 у вводящего»,
// события sgPersonal / sgPersonalWin, бегущая строка, счёт кодов с телефона. Перед запуском: npx tsc -p signaly/tools/tsconfig.json
// node test-terminal-play.mjs <playwright> <клон signaly-app>
import {createRequire} from 'module';
import {execFileSync, spawn} from 'child_process';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';

const [playwrightPath, appRepo] = process.argv.slice(2);
const require = createRequire(path.resolve('package.json'));
const {chromium} = require(playwrightPath);
const here = path.dirname(new URL(import.meta.url).pathname);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sg-test-terminal-'));
const twee = path.join(here, 'test-terminal/test-terminal.twee');

execFileSync('node', [path.join(here, 'publish-twee.mjs'), twee, path.join(dir, 'test-terminal.html')]);

const cls = '/tmp/sg-tt-play-java';
fs.rmSync(cls, {recursive: true, force: true});
fs.mkdirSync(cls, {recursive: true});
const javaSrc = path.join(appRepo, 'android/app/src/main/java/ru/signaly/net');
execFileSync('javac', ['-encoding', 'UTF-8', '-Xlint:none', '-d', cls, ...['SgJson', 'SgWs', 'SgCenter', 'SgLight', 'SgAsk', 'SgVad', 'SgVoiceCore', 'SgReplica', 'SgB64'].filter(n => fs.existsSync(path.join(javaSrc, n + '.java'))).map(n => path.join(javaSrc, n + '.java'))], {stdio: ['ignore', 'ignore', 'inherit']});
const port = 19700 + Math.floor(Math.random() * 200);
const center = spawn('java', ['-cp', cls, 'ru.signaly.net.SgCenter', String(port), ''], {stdio: ['ignore', 'pipe', 'ignore']});
await new Promise((ok, fail) => {
	center.stdout.on('data', d => String(d).includes('SIGNALY CENTER') && ok());
	center.on('exit', c => fail(new Error('центр не запустился: ' + c)));
});
function phone(hello) {
	const c = {got: [], ws: new WebSocket(`ws://127.0.0.1:${port}`)};
	c.ws.onmessage = e => c.got.push(JSON.parse(e.data));
	c.ready = new Promise(r => {
		c.ws.onopen = () => {
			c.ws.send(JSON.stringify({t: 'hello', epoch: null, since: 0, ...hello}));
			r();
		};
	});
	c.wait = async (fn, ms = 5000) => {
		const t = Date.now();
		while (Date.now() - t < ms) {
			const x = c.got.find(fn);
			if (x) return x;
			await sleep(50);
		}
		return null;
	};
	c.send = (kind, body, to = ['role:terminal']) => c.ws.send(JSON.stringify({t: 'msg', id: 'm' + Math.random(), to, kind, body}));
	return c;
}

const server = http
	.createServer((req, res) => {
		const file = path.join(dir, decodeURIComponent(req.url.split('?')[0]));
		if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
			res.writeHead(404);
			res.end();
			return;
		}
		res.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'});
		fs.createReadStream(file).pipe(res);
	})
	.listen(0);
const results = [];
const check = (name, ok, more = '') => {
	results.push(ok);
	console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${ok || !more ? '' : ' — ' + more}`);
};
const browser = await chromium.launch();
const errors = [];
try {
	const p7 = phone({role: 'phone', dev: 'ph7', acc: 'aT', num: '7', name: 'Психолог Тест'});
	const p1 = phone({role: 'phone', dev: 'ph1', acc: 'aA', num: '1', name: 'Инженер Тест'});
	const master = phone({role: 'master', dev: 'm', acc: null, name: 'Мастер'});
	await Promise.all([p7.ready, p1.ready, master.ready]);
	const page = await browser.newPage({viewport: {width: 1400, height: 900}});
	page.on('pageerror', e => errors.push(e.message));
	page.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
	await page.goto(`http://localhost:${server.address().port}/test-terminal.html?center=` + encodeURIComponent(`127.0.0.1:${port}`));
	await page.waitForSelector('#sg-start');
	await page.click('#sg-start');
	await page.waitForSelector('.passage');
	await page.evaluate(() => document.fullscreenElement && document.exitFullscreen());
	await page.waitForFunction(() => window.SgTermNet && window.SgTermNet.on, null, {timeout: 6000});
	check('«Тест терминала»: движок 70, связь с центром', await page.evaluate(() => SugarCube.setup.signaly.engine === 70 && SgTermNet.on));
	const list = await page.evaluate(() => document.querySelector('.passage').innerText);
	// Терминал-07: наверху — «1. Раскрытие» (Т12), потом Т11; старое сдвинулось на один номер. Терминал-08: Т12 заменён Т13
	// («Раскрытие по разделам», 860 — меняет 838), номера те же.
	// Терминал-11: наверху — «1. Строка событий» (Т14), остальное сдвинулось на один номер.
	const order = ['НОВОЕ В СБОРКЕ', '1. ', '. Строка событий', '. Раскрытие', '. Команды «кому: №7»', 'СБОРКА 40', '. Личные', 'РАНЬШЕ', '. С телефона'].map(x => list.indexOf(x));
	check('список проверок: сначала новое, потом старое', order.every((x, i) => x >= 0 && (i === 0 || x > order[i - 1])), order.join() + ' ' + list.slice(0, 600));
	const screens = await page.evaluate(() => [...document.querySelectorAll('.passage a')].map(a => a.dataset.passage).filter(Boolean));
	let bad = [];
	for (const s of screens) {
		await page.evaluate(n => SugarCube.Engine.play(n), s);
		await page.waitForTimeout(250);
		if (await page.evaluate(() => !!document.querySelector('.passage .error, .passage .error-view'))) bad.push(s);
	}
	check(`все ${screens.length} экранов проверок — без ошибок SugarCube`, screens.length === 25 && bad.length === 0, bad.join(', '));

	// Терминал-11 (движок 40; 06, 748, 927): «кого ждём» и «Благодарность» — ключи центра с телефонов.
	const strip = () => page.evaluate(() => (document.querySelector('#sg-ticker .sg-tk-line')?.innerText || '').trim());
	const stripIs = (fn, arg, ms = 8000) => page.waitForFunction(fn, arg, {timeout: ms}).then(() => true, () => false);
	const lineHas = text => stripIs(x => (document.querySelector('#sg-ticker .sg-tk-line')?.innerText || '').trim() === x, text);
	const put = (ph, key, value) => ph.ws.send(JSON.stringify({t: 'set', key, value}));
	const nums = await page.evaluate(() => SugarCube.setup.signaly.dayWait().length);

	await page.evaluate(() => SugarCube.Engine.play('Т14 С телефонов'));
	await page.waitForTimeout(500);
	check('«кого ждём»: пока никто не завершил — пусто', nums === 0 && !(await strip()).includes('ЖДЁМ'));
	put(p7, 'dayend:aT', {ch: 2, at: Date.now()});
	await sleep(700);
	check('«кого ждём»: завершение другой главы не в счёт', (await page.evaluate(() => SugarCube.setup.signaly.dayWait().length)) === 0);
	put(p7, 'dayend:aT', {ch: 1, at: Date.now()});
	await page.waitForFunction(() => SugarCube.setup.signaly.dayWait().length > 0, null, {timeout: 5000}).catch(() => {});
	const waits = await page.evaluate(() => SugarCube.setup.signaly.dayWait());
	check('«кого ждём»: номера по порядку, без завершившего', waits.length > 0 && !waits.includes('7') && waits.includes('1') && waits.every(x => /^\d+$/.test(x)) && waits.join() === [...waits].sort((x, y) => x - y).join(), waits.join());
	check('«кого ждём» — на строке', await lineHas('ЖДЁМ: ' + waits.join(' ')), await strip());
	put(p7, 'auto:aA', true);
	check('авторежим — как завершивший', await stripIs(() => !SugarCube.setup.signaly.dayWait().includes('1'), null));
	put(p7, 'auto:aA', null);

	const pic = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
	const thanks = {acc: 'aT', name: 'Психолог', num: '7', task: 't', at: Date.now()};
	put(p7, 'thanks', thanks);
	await sleep(700);
	check('«Благодарность»: не дочитана — строки нет', !(await strip()).includes('БЛАГОДАРНОСТЬ'));
	// Терминал-12 (движок 41; Т85-18 б): сигнал — на любом экране, один раз; надпись — на главном.
	await page.evaluate(() => {
		window.sgPlays = [];
		window.sgAudio = [];
		const play = HTMLMediaElement.prototype.play;
		HTMLMediaElement.prototype.play = function () {
			window.sgPlays.push(this.src.length);
			window.sgAudio.includes(this) || window.sgAudio.push(this);
			return play.call(this);
		};
		SugarCube.Engine.play('Т1 Личные');
	});
	await page.waitForTimeout(500);
	const lens = await page.evaluate(() => {
		const cmd = SugarCube.Story.get('Строка событий').text;
		return {signal: /signal "([^"]+)"/.exec(cmd)[1].length, voice: /voice "([^"]+)"/.exec(cmd)[1].length, music: /music "([^"]+)"/.exec(cmd)[1].length};
	});
	const plays = len => page.evaluate(n => window.sgPlays.filter(x => x === n).length, len);
	put(p7, 'thanksimg', pic);
	put(p7, 'thanks', {...thanks, closed: Date.now(), shot: true});
	check('сигнал — на другом экране, окна нет', await stripIs(n => window.sgPlays.includes(n), lens.signal) && await page.evaluate(() => !document.querySelector('.sg-thanks')));
	await page.evaluate(() => SugarCube.Engine.play('Т14 С телефонов'));
	check('«Благодарность»: закрыл на телефоне — надпись на строке', await lineHas('ОСОБАЯ БЛАГОДАРНОСТЬ'), await strip());
	await page.waitForTimeout(3500);
	check('надпись висит одна, остальные сообщения ждут', (await strip()) === 'ОСОБАЯ БЛАГОДАРНОСТЬ', await strip());
	await page.click('#sg-ticker .sg-tk-open');
	await page.waitForTimeout(400);
	check('окно: заголовок, снимок, имя', await page.evaluate(p => {
		const w = document.querySelector('.sg-thanks');
		return !!w && w.querySelector('.sg-thanks-title').textContent === 'БЛАГОДАРНОСТЬ' && w.querySelector('img').src === p && !w.querySelector('img').hidden && w.querySelector('.sg-thanks-name').textContent === 'Психолог';
	}, pic));
	check('фраза под снимком', (await page.evaluate(() => document.querySelector('.sg-thanks-phrase')?.textContent)) === 'Проверка фразы под снимком');
	check('сигнал был один раз, голос пошёл', (await plays(lens.signal)) === 1 && (await plays(lens.voice)) === 1, JSON.stringify(await page.evaluate(() => window.sgPlays)));
	check('голос ещё читает — кнопки нет', await page.evaluate(() => {
		const b = document.querySelector('.sg-thanks-close');
		return b.disabled && getComputedStyle(b).visibility === 'hidden';
	}));
	check('голос дочитал — кнопка появилась', await stripIs(() => {
		const b = document.querySelector('.sg-thanks-close');
		return b && !b.disabled && getComputedStyle(b).visibility === 'visible';
	}, null, 10000));
	check('центру — thanks.shown, снимок пока есть', !!(await p7.wait(o => o.t === 'state' && o.key === 'thanks' && o.value && o.value.shown > 0 && o.value.closed > 0 && o.value.acc === 'aT')) && !p7.got.some(o => o.t === 'state' && o.key === 'thanksimg' && !o.value));
	// Терминал-13 (движок 42; Т87-5 в, 6 б): портрет в рамке; закрыли — музыка затихает за 3 с, а не обрывается.
	check('снимок — чёрно-белый, в рамке', await page.evaluate(() => {
		const s = getComputedStyle(document.querySelector('.sg-thanks-img'));
		return s.filter.includes('grayscale(1)') && s.borderTopStyle === 'double' && parseFloat(s.borderTopWidth) > 3 && parseFloat(s.paddingTop) > 3;
	}));
	const music = () => page.evaluate(n => { const a = window.sgAudio.find(x => x.src.length === n); return a && {paused: a.paused, volume: a.volume}; }, lens.music);
	const loud = await music();
	await page.click('.sg-thanks-close');
	const quiet = await page.waitForFunction(([n, v]) => { const a = window.sgAudio.find(x => x.src.length === n); return !a.paused && a.volume > 0 && a.volume < v * 0.7; }, [lens.music, loud?.volume ?? 0], {polling: 40, timeout: 4000}).then(() => true, () => false);
	check('закрыли — музыка затихает и замолкает', loud && !loud.paused && Math.abs(loud.volume - 0.4) < 0.01 && quiet && await stripIs(n => window.sgAudio.find(x => x.src.length === n).paused, lens.music), JSON.stringify({loud, quiet}));
	check('закрыли — снимок у центра стёрт', !!(await p7.wait(o => o.t === 'state' && o.key === 'thanksimg' && !o.value)));
	check('окна и надписи больше нет', (await stripIs(() => !document.querySelector('.sg-thanks') && !(document.querySelector('#sg-ticker .sg-tk-line')?.innerText || '').includes('БЛАГОДАРНОСТЬ'))) && (await page.evaluate(() => {
		SugarCube.setup.signaly.thanksOpen(false);
		return !document.querySelector('.sg-thanks');
	})));
	const wipes = p7.got.filter(o => o.t === 'state' && o.key === 'thanksimg' && !o.value).length;
	put(p7, 'thanksimg', pic);
	await sleep(500);
	await page.evaluate(() => SgTermNet.connect());
	await sleep(1500);
	check('снимок остался после перезагрузки терминала — стёрт при подключении', p7.got.filter(o => o.t === 'state' && o.key === 'thanksimg' && !o.value).length > wipes);
	// Терминал-12 (Т85-22 б): никто не открыл — открывается сама, когда день завершён; на любом экране.
	await page.evaluate(() => SugarCube.Engine.play('Т1 Личные'));
	put(p7, 'thanks', {...thanks, at: Date.now(), closed: Date.now(), shot: false});
	check('новая «Благодарность» — новый сигнал, сама до конца дня не открывается', (await page.waitForFunction(n => window.sgPlays.filter(x => x === n).length === 2, lens.signal, {timeout: 6000}).then(() => true, () => false)) && await page.evaluate(() => !document.querySelector('.sg-thanks')));
	put(p7, 'daydone:1', true);
	check('завершили все — «кого ждём» нет', await stripIs(() => SugarCube.setup.signaly.dayWait().length === 0, null));
	check('день завершён — окно открылось само', await stripIs(() => !!document.querySelector('.sg-thanks'), null));
	check('кнопка — после голоса; закрыли — снова не открывается', (await page.waitForFunction(() => !document.querySelector('.sg-thanks-close').disabled, null, {timeout: 10000}).then(() => true, () => false)) && await page.evaluate(async () => {
		document.querySelector('.sg-thanks-close').click();
		await new Promise(r => setTimeout(r, 1500));
		return !document.querySelector('.sg-thanks');
	}));
	// Терминал-13 (Т87-4 б): глава сменилась, а окно не открыли — не сразу (late, здесь 5 с; в игре — минута).
	put(p7, 'chapter', {n: 2, at: Date.now()});
	await stripIs(() => SgTermNet.state.chapter && SgTermNet.state.chapter.n === 2, null);
	put(p7, 'thanks', {...thanks, ch: 1, at: Date.now(), closed: Date.now(), shot: false});
	await stripIs(() => SgTermNet.state.thanks && SgTermNet.state.thanks.ch === 1 && !SgTermNet.state.thanks.shown, null);
	await sleep(2500);
	check('глава сменилась: окно — не сразу', await page.evaluate(() => !document.querySelector('.sg-thanks')));
	check('…а через «late» — само', await stripIs(() => !!document.querySelector('.sg-thanks'), null, 6000));
	await page.waitForFunction(() => !document.querySelector('.sg-thanks-close').disabled, null, {timeout: 10000}).catch(() => {});
	await page.evaluate(() => document.querySelector('.sg-thanks-close')?.click());
	put(p7, 'chapter', {n: 1, at: Date.now()});
	await stripIs(() => SgTermNet.state.chapter && SgTermNet.state.chapter.n === 1, null);

	// Экспресс Т17 (движок 45): ремонт в каскаде — событием телефона через настоящий центр; телефонам — ключ cascade.
	await page.evaluate(() => { SugarCube.Engine.play('Т16 Каскад'); });
	await page.waitForTimeout(300);
	await page.evaluate(() => SugarCube.setup.signaly.cascadeStart());
	const red = await page.evaluate(() => SugarCube.State.variables.sgCascade.tiles.indexOf(0) + 1);
	p7.ws.send(JSON.stringify({t: 'msg', id: 'cascade-1', to: ['role:terminal'], kind: 'event', body: {name: 'fix-' + red}}));
	check('каскад: событие телефона чинит систему', await stripIs(n => SugarCube.State.variables.sgCascade.tiles[n - 1] === 1, red));
	check('каскад: телефонам — ключ cascade', !!(await p7.wait(o => o.t === 'state' && o.key === 'cascade' && o.value && o.value.on && o.value.total === 9 && o.value.fixed === 1)));
	await page.evaluate(() => { SugarCube.State.variables.sgCascade.done = true; SugarCube.State.variables.sgCascade.end = 'win'; });

	// Экспресс Т23 (движок 52): объявление — событием телефона; таймер — телефонам строкой вверху.
	await page.evaluate(() => { SugarCube.Engine.play('Т21 Объявления'); });
	await page.waitForTimeout(300);
	p7.send('event', {name: 'tt-say', acc: 'aT'});
	check('объявление по событию телефона', await stripIs(() => document.querySelector('.sg-say')?.getAttribute('data-name') === 'Проба события', null));
	await stripIs(() => !SugarCube.setup.signaly.sayNow(), null);
	await page.click('.passage a >> text="С таймером"');
	check('таймер объявления — телефону отсчётом строкой', !!(await p7.wait(o => o.t === 'state' && o.key === 'countdown' && o.value?.on && o.value.line === true && o.value.title === 'ПРОБНЫЙ ОТСЧЁТ', 9000)));
	await page.evaluate(() => { delete SugarCube.State.variables.sgSay.timer; });

	// Экспресс Т22 (движок 51): порицание от телефона Капитана; синтез — после события «сведения прочитаны» с телефона.
	await page.evaluate(() => { SugarCube.Engine.play('Т20 Сцены'); });
	await page.waitForTimeout(300);
	put(p7, 'shame', {acc: 'aA', name: 'Проба', role: 'Роль', photo: '', at: Date.now()});
	check('порицание с телефона — на весь экран', await stripIs(() => document.querySelector('.sg-shame-role')?.textContent === 'Роль', null));
	put(p7, 'shame', null);
	check('ключ снят — экран свободен', await stripIs(() => !document.querySelector('.sg-shame'), null));
	check('синтез: до сведений строки нет', (await page.evaluate(() => document.querySelector('.sg-synth').textContent)) === '');
	p7.send('event', {name: 'scene-info', acc: 'aT'});
	check('…сведения прочитаны — строка появилась', await stripIs(() => /синтез/.test(document.querySelector('.sg-synth').textContent), null));

	// Экспресс Т18 (движок 48): отсек открыл телефон — плитка и строка событий; терминал — статус и уведомление телефонам, запрос.
	await page.evaluate(() => { SugarCube.Engine.play('Т19 Отсеки'); });
	await page.waitForTimeout(300);
	const roomTiles = () => page.evaluate(() => [...document.querySelectorAll('.sg-room')].map(e => e.dataset.st).join());
	check('отсеки: неизвестного нет', (await roomTiles()) === 'open,locked,open', await roomTiles());
	put(p7, 'room:tt-r3', {st: 'open', at: Date.now(), ch: 1});
	check('отсек открыл телефон — плитка появилась', await stripIs(() => document.querySelectorAll('.sg-room').length === 4, null));
	check('…и сообщение в строке событий', await stripIs(() => { SugarCube.setup.signaly.tickerCheck(); return !!SugarCube.State.variables.sgTicker.msgs['sg:room:tt-r3']; }, null));
	await page.click('.passage a >> text="Открыть второй"');
	check('терминал открыл отсек — телефонам статус и уведомление', !!(await p7.wait(o => o.t === 'state' && o.key === 'room:tt-r2' && o.value?.st === 'open')) && !!(await p7.wait(o => o.t === 'msg' && o.kind === 'notify' && o.body?.text === 'Отсек 2')));
	await page.click('.passage a >> text="Спросить №1"');
	check('запрос — только персонажу №1', !!(await p1.wait(o => o.t === 'msg' && o.kind === 'ask' && o.body?.evYes === 'proba-yes')) && !p7.got.some(o => o.t === 'msg' && o.kind === 'ask'));
	// Экспресс Т19 (движок 49): выдали из шкафчика — строкой событий, номер без имени.
	p7.send('issue', {res: 'x', name: 'Проба', acc: 'aA', num: '1', who: 'Кто-то'});
	check('выдача из шкафчика — в строке событий, номер без имени', await stripIs(() => { SugarCube.setup.signaly.tickerCheck(); const t = SugarCube.State.variables.sgTicker; return !!t.msgs['sg:issue'] && t.issue.text === '№1 — Проба'; }, null));
	put(p7, 'room:tt-r2', null);
	put(p7, 'room:tt-r3', null);

	// Экспресс Т20 (движок 47): решение — голос телефона через настоящий центр, закрытие голосования — телефонам.
	await page.evaluate(() => { SugarCube.Engine.play('Т18а Решение'); });
	await page.waitForTimeout(300);
	for (let i = 0; i < 3; i++) await page.click('.passage .sg-decision-answer >> nth=1');
	const poll = await p7.wait(o => o.t === 'state' && o.key === 'vote' && o.value && o.value.on && o.value.options.length === 3);
	check('решение: телефонам — голосование с тремя вариантами', !!poll);
	put(p7, 'v:' + poll?.value.id + ':aT', 2);
	check('решение: голос телефона — в счёте на экране', await stripIs(() => /1 \/ \d/.test(document.querySelector('.sg-decision-left')?.textContent || ''), null));
	await page.evaluate(() => { SugarCube.State.variables.sgDecision.until = 0; });
	check('решение: вышло время — выбор телефона, голосование закрыто', (await stripIs(() => SugarCube.State.variables.sgDecision.result === 2, null)) && !!(await p7.wait(o => o.t === 'state' && o.key === 'vote' && o.value && o.value.on === false)));

	// Экспресс Т14 (движок 43): сводка главы — по ключам телефонов.
	const duty = () => page.evaluate(() => SugarCube.setup.signaly.dutyRows());
	const before = await duty();
	put(p7, 'dayleft:aT', {ch: 1, t: 0, f: 0});
	await stripIs(() => (SugarCube.setup.signaly.dutyRows().find(r => r.num === '7') || {}).pct === 100, null);
	const after = await duty();
	check('сводка главы: все персонажи; осталось 0 — 100 %, остальные — 0 %', before.length > 1 && before.every(r => r.pct === 0) && after.find(r => r.num === '7')?.pct === 100 && after.filter(r => r.num !== '7').every(r => r.pct === 0), JSON.stringify([before, after]));
	put(p7, 'dayleft:aT', null);

	// Терминал-07 (движок 38): телефон раскрыл файл — ключ центра reveal:… — экран «Раскрытие» показывает его сразу.
	// Терминал-08 (движок 39; 860): по разделам, без номера и имени персонажа; «Журнал смены 1» (без «М» и «Б») — «Архив».
	await page.evaluate(() => SugarCube.Engine.play('Т13 Разделы'));
	await page.waitForTimeout(300);
	check('«Раскрытие»: пока пусто', (await page.evaluate(() => document.querySelector('.passage .sg-published')?.getAttribute('data-count'))) === '0');
	p7.ws.send(JSON.stringify({t: 'set', key: 'reveal:aT:bst1', value: {id: 'bst1', title: 'Журнал смены 1', acc: 'aT', name: 'Психолог', num: '7', at: Date.now()}}));
	await page.waitForFunction(() => document.querySelector('.passage .sg-published')?.getAttribute('data-count') === '1', null, {timeout: 5000}).catch(() => {});
	check('«Раскрытие»: файл с телефона появился без перехода, в разделе «Архив», без номера и имени персонажа', await page.evaluate(() =>
		document.querySelector('.passage .sg-published-item')?.textContent === 'Журнал смены 1' && document.querySelector('.passage .sg-art-heading')?.textContent === 'Архив' &&
		!document.querySelector('.passage').innerText.includes('Психолог')));
	check('«Раскрытие» только «Записи экипажа» — файла «Архива» в нём нет', await page.evaluate(() =>
		document.querySelectorAll('.passage .sg-published')[1]?.getAttribute('data-count') === '0'));
	await page.click('.passage .sg-published-item a');
	await page.waitForTimeout(400);
	check('«Раскрытие»: окно файла — текст сюжетного файла из истории', await page.evaluate(() => document.querySelector('#ui-dialog-title')?.textContent === 'Журнал смены 1' && document.querySelectorAll('#ui-dialog-body .sg-published-text').length > 0));
	await page.evaluate(() => SugarCube.Dialog.close());
	await page.evaluate(() => SugarCube.Engine.play('Т1 Личные'));
	await page.waitForTimeout(300);
	check('личная: начальное у №7 — 1, у №1 — 0', await page.evaluate(() => sgPersonal('hacks', '7') === 1 && sgPersonal('hacks', '1') === 0));
	await page.click('.passage a:text-is("+1 у №7 (Психолог)")');
	check('«+1 у №7» → центр: var:hacks@aT = 2, телефон №7 видит', !!(await p7.wait(o => o.t === 'state' && o.key === 'var:hacks@aT' && o.value === 2)));
	await page.waitForTimeout(1200);
	check('число на экране обновилось само (sg-value)', (await page.evaluate(() => document.querySelector('.passage').innerText)).includes('№7 Психолог: 2'));
	await page.click('.passage a:text-is("+1 у №1 (Инженер)")');
	check('«+1 у №1» — у Инженера своё: 1', !!(await p1.wait(o => o.t === 'state' && o.key === 'var:hacks@aA' && o.value === 1)));

	await page.evaluate(() => SugarCube.Engine.play('Т2 Код'));
	await page.waitForTimeout(300);
	const field = async v => {
		const f = (await page.$$('.passage input.sg-code')).pop();
		await f.fill(v);
		await f.press('Enter');
		await page.waitForTimeout(500);
	};
	await field('T1');
	await field('777');
	check('код T1 + личный код 777 → +1 у №7 (3)', !!(await master.wait(o => o.t === 'state' && o.key === 'var:hacks@aT' && o.value === 3)));
	await page.waitForTimeout(800);
	const dialogs = [];
	for (let i = 0; i < 4; i++) {
		if (await page.evaluate(() => SugarCube.Dialog.isOpen())) {
			dialogs.push(await page.evaluate(() => document.querySelector('#ui-dialog-body').innerText));
			await page.evaluate(() => SugarCube.Dialog.close());
		}
		await page.waitForTimeout(700);
	}
	const all = dialogs.join(' | ');
	check('ответ кода — значение у того, кто ввёл (3)', /Сейчас у вас: 3/.test(all), all);
	check('событие sgPersonal ≥ 3 — окно «ПСИХОЛОГ: 3 ВЗЛОМА»', all.includes('ПСИХОЛОГ: 3 ВЗЛОМА'), all);
	check('событие «за 1 мин» ≥ 2 — окно «2 ВЗЛОМА ЗА МИНУТУ»', all.includes('2 ВЗЛОМА ЗА МИНУТУ'), all);

	await page.evaluate(() => SugarCube.Engine.play('Т5 Строка'));
	await page.waitForTimeout(300);
	await page.click('.passage a:text-is("№7 — в строку, 1 проход")');
	const tk = await p7.wait(o => o.kind === 'notify' && o.body.text === 'Один проход — только №7');
	check('бегущая строка №7: ticker, 1 проход', !!tk && tk.body.ticker === true && tk.body.repeat === 1);
	await sleep(300);
	check('№1 строку для №7 не получил', !p1.got.some(o => o.kind === 'notify' && o.body.text === 'Один проход — только №7'));

	await page.evaluate(() => SugarCube.Engine.play('Т10 С телефона'));
	await page.waitForTimeout(300);
	p7.send('code', {code: 'HACK', num: '7'});
	await page.waitForFunction(() => SugarCube.setup.phone('code', 'HACK', '7') === 1, null, {timeout: 4000}).catch(() => {});
	await page.waitForTimeout(1200);
	check('код HACK с телефона №7 — счёт на экране', (await page.evaluate(() => document.querySelector('.passage').innerText)).includes('с №7: 1'));

	// Экспресс Т25 (движок 54; app/05, П-165, П-166): ключи termbusy, lock, vote — через настоящий центр, с экрана Т22.
	const click = text => page.evaluate(t => [...document.querySelectorAll('.passage a')].find(a => a.textContent === t).click(), text);
	const key = (ph, k, fn) => ph.wait(o => o.t === 'state' && o.key === k && fn(o.value), 9000);
	await page.evaluate(() => { SugarCube.Dialog.close(); SugarCube.Engine.play('Т22 Очередь'); });
	await page.waitForTimeout(500);
	await click('№7 — тоже');
	check('очередь: телефонам — терминал занят №7, срок 10 минут', !!(await key(p1, 'termbusy', v => v && v.acc === 'aT' && v.num === '7' && v.until - v.at === 600000)));
	await click('Сначала');
	check('очередь: освободился — ключ убран', !!(await key(p1, 'termbusy', v => v === null)));
	await click('Заблокировать приложения');
	await page.waitForSelector('.sg-lock-yes');
	check('блокировка: до ответа телефонам ничего', !p7.got.some(o => o.key === 'lock'));
	await page.evaluate(() => document.querySelector('.sg-lock-yes').click());
	check('блокировка: «ДА» — ключ lock', !!(await key(p7, 'lock', v => v && v.on === true && v.at > 0)));
	await page.waitForFunction(() => !SugarCube.Dialog.isOpen());
	await click('Снять');
	check('блокировка: снята', !!(await key(p7, 'lock', v => v && v.on === false)));
	await click('Включить плейлист 1');
	const mv = await key(p7, 'vote', v => v && v.on && /^music-/.test(v.id));
	check('музыка: плейлист кончился — голосование на телефонах, итог на терминале', !!mv && mv.value.options.length === 3 && !mv.value.options.includes('Плейлист 1') && mv.value.win && mv.value.quiet, JSON.stringify(mv));
	if (mv) {
		put(p7, `v:${mv.value.id}:aT`, 2);
		put(p1, `v:${mv.value.id}:aA`, 2);
		await page.evaluate(() => { SugarCube.State.variables.sgMusic.vote.until = SgTermNet.now() + 1500; });
		check('музыка: играет выбранный телефонами', await stripIs(x => { const s = SugarCube.State.variables.sgMusic; return s.playing && s.cur.startsWith(x + '/'); }, mv.value.options[2]));
	}
	await click('Стоп');

	// Экспресс Т27 (движок 61; app/05, П-170, П-171): письма, финал, «цвета» — ключи через настоящий центр.
	await page.evaluate(() => SugarCube.Engine.play('Т23 Письма'));
	await page.waitForTimeout(400);
	put(p7, 'letter:aT', {text: 'Проба с телефона', at: Date.now(), acc: 'aT', name: 'Проба 7', num: '7'});
	check('письмо телефона — на экране, буква за буквой до конца', await stripIs(() => document.querySelector('.passage .sg-letters-text')?.textContent === 'Проба с телефона', null));
	check('письма: показаны все — телефонам «вернулись»', !!(await key(p7, 'letterback', v => v && v.at > 0)));
	await click('Ожидание решения');
	check('финал: ожидание — ключ final', !!(await key(p7, 'final', v => v && v.st === 'wait')));
	await click('Личное «после»');
	check('финал: личное «после»', !!(await key(p7, 'final', v => v && v.st === 'after' && v.end === 0)));
	await click('Убрать');
	check('финал: убрано', !!(await key(p7, 'final', v => v === null)));
	await page.evaluate(() => SugarCube.Engine.play('Т23а Цвета'));
	await page.waitForTimeout(400);
	await page.click('.passage .sg-ink-go');
	const word = await key(p7, 'ink', v => v && v.n === 1 && v.of === 3 && v.opts.length === 4 && v.opts[v.ok] === 'Зелёный');
	check('«цвета»: раунд — телефонам', !!word, JSON.stringify(word));
	put(p7, 'inka:aT', {id: word?.value.id, n: 1, pick: word?.value.ok, ok: true, at: Date.now()});
	check('«цвета»: ответ телефона — в счёте', await stripIs(() => /ОТВЕТИЛИ 1 \/ \d/.test(document.querySelector('.passage .sg-ink-info')?.textContent || ''), null));
	await page.evaluate(() => SugarCube.Engine.play('Т23 Письма'));
	check('«цвета»: ушли с экрана — телефоны свободны', !!(await key(p7, 'ink', v => v === null)));
	check('ошибок на странице нет', errors.length === 0, errors.join('; '));
} finally {
	await browser.close();
	server.close();
	center.kill();
}
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);

// Экспресс Т17 (06, 241, 286, 886, 893; Т45-3 б), движок 45 — проверка в Chromium: каскад поломок <<sg-cascade>> — целые в начале, поломки по
// времени и внеочередная, ремонт событием телефона, сирена по числу сломанных, два исхода, другой экран и перезагрузка.
// Перед запуском: npx tsc -p signaly/tools/tsconfig.json
// node cascade-play.mjs <история.twee (шаблон)> <папка с media> <playwright> [<папка снимков>]
import {createRequire} from 'module';
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';

const [storyPath, gameDir, playwrightPath, shots] = process.argv.slice(2);
const require = createRequire(path.resolve('package.json'));
const {chromium} = require(playwrightPath);
const here = path.dirname(new URL(import.meta.url).pathname);
const rows = Array.from({length: 9}, (_, i) => `<<sg-cascade-row "Система ${i + 1}" event "fix-${i + 1}" code "QR-${i + 1}">>`).join('\n');
const test =
	fs.readFileSync(storyPath, 'utf8').replace(/\r\n/g, '\n').replace(/\s*$/, '\n') +
	`
:: Каскад {"position":"100,0","size":"100,100"}
<<sg-cascade every 60 limit 0 miss "cascade-miss" siren "media/audio/siren-test.wav" volume 50 win "Починили" failtime 1 fail "Не успели" winevent "all-fixed" failevent "all-lost" var "$cascade" failtext "НАДПИСЬ">>
${rows}
<</sg-cascade>>

:: Починили {"position":"200,0","size":"100,100"}
Конец

:: Не успели {"position":"300,0","size":"100,100"}
Конец

:: Другой экран {"position":"400,0","size":"100,100"}
Другой

:: Вручную {"position":"500,0","size":"100,100"}
<<sg-cascade manual inline ok 1 columns 2>>
<<sg-cascade-row "А" event "a" code "QR-A">>
<<sg-cascade-row "Б" event "b">>
<</sg-cascade>>

:: Приложение [app-settings] {"position":"600,0","size":"100,100"}
<<app-general>>{"cascade":{"rows":[{"name":"На телефоне 1","event":"FIX-1","code":"QR-1"},{"name":"На телефоне 2","event":"fix-2","code":"QR-2"}]}}<</app-general>>
`;

fs.mkdirSync(path.join(gameDir, 'media/audio'), {recursive: true});
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'sine=f=300:r=8000:d=2', path.join(gameDir, 'media/audio/siren-test.wav')]);
fs.writeFileSync(path.join(gameDir, 'cascade-test.twee'), test);
execFileSync('node', [path.join(here, 'publish-twee.mjs'), path.join(gameDir, 'cascade-test.twee'), path.join(gameDir, 'cascade-test.html')]);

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

// центр сети не нужен: события кладём туда же, куда их кладёт движок ($sgNet.got), отправленное — записываем
const hook = () =>
	page.evaluate(() => {
		window.sent = [];
		window.SgTermNet.set = (key, value) => key === 'radio' || window.sent.push([key, value]);
		window.SgTermNet.event = name => window.sent.push(['event', name]);
		window.sirens = window.sirens || [];
	});
await page.addInitScript(() => {
	const play = HTMLMediaElement.prototype.play;

	window.sirens = [];
	HTMLMediaElement.prototype.play = function () {
		/siren-test/.test(this.src) && !window.sirens.includes(this) && window.sirens.push(this);
		return play.call(this);
	};
});

const start = async () => {
	await page.waitForSelector('#sg-start');
	await page.click('#sg-start');
	await page.waitForSelector('.passage');
	await page.waitForTimeout(300);
	await page.evaluate(() => document.fullscreenElement && document.exitFullscreen());
	await hook();
};
const go = async name => {
	await page.evaluate(n => SugarCube.Engine.play(n), name);
	await page.waitForTimeout(350);
};
const send = name =>
	page.evaluate(n => {
		const V = SugarCube.State.variables;
		const net = V.sgNet || (V.sgNet = {});
		const got = net.got || (net.got = {});
		const key = 'event|' + n + '|';

		got[key] = (got[key] || 0) + 1;
		SugarCube.setup.signaly.cascadeTick();
	}, name);
const state = () => page.evaluate(() => {
	const c = SugarCube.State.variables.sgCascade;
	return {tiles: c.tiles, ok: c.tiles.filter(Boolean).length, end: c.end, left: c.next - Date.now(), done: !!c.done};
});
const change = fn => page.evaluate(`(() => { const c = SugarCube.State.variables.sgCascade; ${fn}; SugarCube.setup.signaly.cascadeTick(); })()`);
const siren = () => page.evaluate(() => { const a = window.sirens.at(-1); return a ? {paused: a.paused, volume: Math.round(a.volume * 100)} : null; });
const until = (fn, arg, ms = 6000) => page.waitForFunction(fn, arg, {timeout: ms}).then(() => true, () => false);

await page.goto('file://' + path.join(path.resolve(gameDir), 'cascade-test.html'));
await start();

/* 1. Начало */
await go('Каскад');
let s = await state();

check('девять плиток, целы четыре, до поломки — минута', s.tiles.length === 9 && s.ok === 4 && s.left > 55000 && s.left <= 60000, s);
check('на экране — то же: зелёные и красные, счёт, время', await page.evaluate(() => document.querySelectorAll('.sg-cascade .sg-system-ok').length === 4 && document.querySelectorAll('.sg-cascade .sg-system-broken').length === 5 && document.querySelector('.sg-cascade-ok').textContent === '4 / 9' && /^0:5\d$|^1:00$/.test(document.querySelector('.sg-cascade-left').textContent)));
check('сирена — громкость по числу сломанных', await until(() => window.sirens.at(-1) && !window.sirens.at(-1).paused) && (await siren()).volume === 28, await siren());
check('телефонам — ключ cascade', await page.evaluate(() => window.sent.length === 0 || window.sent.every(x => x[0] === 'cascade')));
if (shots) await page.waitForTimeout(900).then(() => page.screenshot({path: path.join(shots, 'cascade.png')}));

/* 2. Ремонт и поломки */
const broken = s.tiles.indexOf(0);
const whole = s.tiles.indexOf(1);

await page.click('.sg-cascade .sg-system-broken >> nth=0');
check('красная плитка — QR системы на весь экран', (await page.getAttribute('.sg-qr-show', 'data-code')) === `QR-${broken + 1}`);
await page.keyboard.press('Escape');
await send(`fix-${broken + 1}`);
s = await state();
check('событие ремонта — плитка зелёная, сирена тише', s.ok === 5 && s.tiles[broken] === 1 && (await siren()).volume === 22, [s, await siren()]);
check('телефонам — сколько целых и сколько починено', await page.evaluate(() => { const v = window.sent.filter(x => x[0] === 'cascade').at(-1)?.[1]; return v && v.on === true && v.ok === 5 && v.total === 9 && v.fixed === 1; }), await page.evaluate(() => window.sent));
// Экспресс Т25: bad — названия сломанных, как в строках каскада телефонов (нет там такой системы — как на терминале)
const bad = await page.evaluate(() => window.sent.filter(x => x[0] === 'cascade').at(-1)[1].bad);
const names = s.tiles.map((x, i) => (x ? '' : i < 2 ? `На телефоне ${i + 1}` : `Система ${i + 1}`)).filter(Boolean);
check('телефонам — названия сломанных систем', JSON.stringify(bad) === JSON.stringify(names), [bad, names]);
await send(`fix-${whole + 1}`);
check('ремонт целой — ничего', (await state()).ok === 5);
await change('c.next = Date.now() - 1');
s = await state();
check('вышло время — сломалась одна, время заново', s.ok === 4 && s.left > 55000, s);
await change('c.next = Date.now() + 20000');
await send('cascade-miss');
s = await state();
check('провал мини-игры — внеочередная поломка, время заново', s.ok === 3 && s.left > 55000, s);
await change('c.next = Date.now() - 600000');
check('терминал был выключен — пропущенные поломки не накопились', (await state()).ok === 3);

/* 3. Другой экран и перезагрузка */
await go('Другой экран');
await send(`fix-${(await state()).tiles.indexOf(0) + 1}`);
check('идёт и на другом экране', (await state()).ok === 4 && !(await siren()).paused);
await page.waitForTimeout(500);
await page.reload();
await start();
await page.waitForTimeout(700);
check('после перезагрузки — с того же места, сирена звучит', (await state()).ok === 4 && !!(await siren()) && !(await siren()).paused, [await state(), await siren()]);

/* 4. Починили все */
await go('Каскад');
for (let i = 0; i < 9 && !(await state()).end; i++) {
	const x = (await state()).tiles.indexOf(0);

	await send(`fix-${x + 1}`);
}
check('все целы — конец, сирена замолчала сразу', (await state()).end === 'win' && (await siren()).paused, [await state(), await siren()]);
check('две секунды тишины на том же экране', await page.evaluate(() => SugarCube.State.passage === 'Каскад'));
check('потом — экран победы, переменная 1, событие телефонам', await until(() => SugarCube.State.passage === 'Починили') && await page.evaluate(() => SugarCube.State.getVar('$cascade') === 1 && window.sent.some(x => x[0] === 'event' && x[1] === 'all-fixed') && window.sent.filter(x => x[0] === 'cascade').at(-1)[1].on === false));
await go('Каскад');
await page.waitForTimeout(600);
check('вернулись — заново не начинается', (await state()).done && (await page.evaluate(() => SugarCube.State.passage)) === 'Каскад');

/* 5. Не успели */
await page.evaluate(() => SugarCube.setup.signaly.cascadeStart());
check('команда мастера — заново', (await state()).ok === 4 && !(await state()).end);
for (let i = 0; i < 4; i++) {
	await change('c.next = Date.now() - 1');
}
check('сломались все — надпись, сирена молчит', (await state()).end === 'fail' && (await page.textContent('.sg-cascade-fail')) === 'НАДПИСЬ' && (await siren()).paused, await state());
if (shots) await page.screenshot({path: path.join(shots, 'cascade-fail.png')});
check('потом — экран другого исхода, переменная 2', await until(() => SugarCube.State.passage === 'Не успели') && await page.evaluate(() => SugarCube.State.getVar('$cascade') === 2 && window.sent.some(x => x[1] === 'all-lost')));
await go('Каскад');
await page.evaluate(() => SugarCube.setup.signaly.cascadeStart());
await change('c.args.limit = 1; c.start = Date.now() - 61000');
check('предел времени — как не успели', (await state()).end === 'fail' && (await state()).ok === 0, await state());

/* 6. Вручную, QR в плитках */
await page.evaluate(() => { delete SugarCube.State.variables.sgCascade; });
await go('Вручную');
check('вручную: сам не начался', await page.evaluate(() => !SugarCube.State.variables.sgCascade && document.querySelectorAll('.sg-cascade .sg-system').length === 2));
await page.evaluate(() => SugarCube.setup.signaly.cascadeStart());
await change('c.tiles = [0, 1]');
check('QR — прямо в красной плитке', await until(() => document.querySelectorAll('.sg-cascade-qr svg').length === 1));

check('ошибок в консоли нет', errors.length === 0, errors);
await browser.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);

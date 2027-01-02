// Экспресс С3-7, движок 71 (app/05, П-184) — проверка в Chromium: терминал и ассистент из колонок ноутбука говорят по очереди.
// Ключ центра asay: объявление голосом ждёт, пока ассистент не договорит (не дольше 30 с), без голоса — не ждёт; музыка терминала
// пока тише (assist.duck). Терминал говорит сам — пишет termsay, замолчал — снимает. Ассистента в пакете нет — всё как раньше.
// Перед запуском: npx tsc -p signaly/tools/tsconfig.json
// node assist-play.mjs <история.twee (шаблон)> <папка с media> <playwright>
import {createRequire} from 'module';
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';

const [storyPath, gameDir, playwrightPath] = process.argv.slice(2);
const require = createRequire(path.resolve('package.json'));
const {chromium} = require(playwrightPath);
const here = path.dirname(new URL(import.meta.url).pathname);
const base = fs.readFileSync(storyPath, 'utf8').replace(/\r\n/g, '\n').replace(/\s*$/, '\n');
// звук нужной длины — без файлов: тишина в data:
const wav = sec => {
	const n = Math.round(8000 * sec);
	const b = Buffer.alloc(44 + n, 128);

	b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
	b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40);
	return 'data:audio/wav;base64,' + b.toString('base64');
};
const voice = wav(2);
const passages = assist => `
:: Приложение [app-settings] {"position":"0,300","size":"100,100"}
<<app-general>>${JSON.stringify({title: 'Проба', assist})}<</app-general>>

:: Объявления [sg-announce] {"position":"100,300","size":"100,100"}
<<sg-announce "Голос" manual text "Проверка голоса" audio "${voice}" view line>>
<<sg-announce "Голос второй" manual text "Проверка голоса" audio "${voice}" view line>>
<<sg-announce "Молча" manual text "Проверка строки" view line seconds 1>>

${assist.on ? `:: Строка [sg-ticker] {"position":"300,300","size":"100,100"}
<<sg-ticker screen "Проба">>
<<sg-cycle var "$probecyc" spin 1 gap 0.1>>
<<sg-cycle-at 0 "00007">>
<<sg-cycle-at 1 "01250">>

` : ''}:: Проба [t-blue] {"position":"200,300","size":"100,100"}
Экран пробы.
`;
const results = [];
const check = (name, ok, more = '') => {
	results.push(!!ok);
	console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${ok || !more ? '' : ' — ' + JSON.stringify(more)}`);
};
const browser = await chromium.launch({args: ['--autoplay-policy=no-user-gesture-required']});
const errors = [];

async function open(name, assist) {
	const file = path.join(gameDir, `assist-${name}`);

	fs.writeFileSync(file + '.twee', base + passages(assist));
	execFileSync('node', [path.join(here, 'publish-twee.mjs'), file + '.twee', file + '.html']);

	const page = await browser.newPage({viewport: {width: 1920, height: 1080}});

	page.on('pageerror', e => errors.push(e.message));
	page.on('console', m => m.type() === 'error' && !/Failed to load resource|ERR_FILE/.test(m.text()) && errors.push(m.text()));
	await page.goto('file://' + path.resolve(file + '.html'));
	await page.waitForSelector('#sg-start');
	await page.click('#sg-start');
	await page.waitForSelector('.passage');
	await page.evaluate(src => {
		// центр не нужен: состояние — прямо в SgTermNet.state, отправленное — записываем
		window.sent = [];
		window.SgTermNet.set = (key, value) => {
			if (key === 'termsay') {
				window.sent.push(value);
			}
			window.SgTermNet.state[key] = value;
		};
		window.talk = ms => { window.SgTermNet.state.asay = ms ? {until: window.SgTermNet.now() + ms, at: window.SgTermNet.now()} : null; };
		window.say = n => { const V = SugarCube.State.variables; const s = V.sgSay || (V.sgSay = {}); (s.due || (s.due = {}))[n] = Date.now(); delete (s.done || (s.done = {}))[n]; };
		SugarCube.SimpleAudio.tracks.add('assist-probe', src);
		const t = SugarCube.SimpleAudio.tracks.get('assist-probe');
		t.volume(1); t.loop(true); t.play();
		SugarCube.Engine.play('Проба');
	}, wav(20));
	await page.waitForTimeout(500);
	return page;
}
const until = (page, fn, arg, ms = 8000) => page.waitForFunction(fn, arg, {timeout: ms, polling: 50}).then(() => true, () => false);
const now = page => page.evaluate(() => (SugarCube.setup.signaly.sayNow() || {}).name || '');
const loud = page => page.evaluate(() => Math.round(SugarCube.SimpleAudio.tracks.get('assist-probe').audio.volume * 100));

{
	const page = await open('on', {on: true, name: 'Проба', turn: true, duck: 25, hint: 'Скобки {{имя}} — не помеха'});

	check('музыка играет как обычно', (await loud(page)) === 100, await loud(page));
	// С4-2 (движок 72): цикл на табло — центру, при каждой смене один раз
	const key = k => page.evaluate(x => window.SgTermNet.state[x] || null, k);
	// отправленное до подмены центра помнится 8 секунд
	check('цикл на табло — центру', await until(page, () => (window.SgTermNet.state.termcycle || {}).v === '00007', null, 12000), await key('termcycle'));
	await page.evaluate(() => { SugarCube.State.variables.probecyc = 1; });
	check('цикл сменился — центр знает', await until(page, () => (window.SgTermNet.state.termcycle || {}).v === '01250', null, 4000), await key('termcycle'));
	await page.evaluate(() => { talk(4000); say('Голос'); });
	check('ассистент говорит — музыка терминала тише, до 25 %', await until(page, () => Math.round(SugarCube.SimpleAudio.tracks.get('assist-probe').audio.volume * 100) === 25), await loud(page));
	await page.waitForTimeout(900);
	check('объявление с голосом ждёт', (await now(page)) === '', await now(page));
	await page.evaluate(() => say('Молча'));
	await page.waitForTimeout(900);
	check('и следующее за ним — по порядку', (await now(page)) === '', await now(page));
	await page.evaluate(() => talk(0));
	check('договорил — объявление сразу', await until(page, () => (SugarCube.setup.signaly.sayNow() || {}).name === 'Голос', null, 2000), await now(page));
	check('музыка вернулась', await until(page, () => SugarCube.SimpleAudio.tracks.get('assist-probe').audio.volume === 1, null, 3000), await loud(page));
	check('терминал заговорил — termsay со сроком', await until(page, () => sent.length === 1 && sent[0].until - sent[0].at > 1500 && sent[0].until - sent[0].at < 4500), await page.evaluate(() => sent));
	check('замолчал — termsay снят', await until(page, () => sent.length === 2 && sent[1] === null), await page.evaluate(() => sent));
	await until(page, () => !SugarCube.setup.signaly.sayNow());
	// без голоса — не ждёт
	await until(page, () => (SugarCube.State.variables.sgSay.done || {})['Молча']);
	await until(page, () => !SugarCube.setup.signaly.sayNow());
	await page.evaluate(() => { talk(5000); say('Молча'); });
	check('объявление без голоса ассистента не ждёт', await until(page, () => (SugarCube.setup.signaly.sayNow() || {}).name === 'Молча', null, 2000), await now(page));
	await until(page, () => !SugarCube.setup.signaly.sayNow());
	check('что объявил терминал — центру, по порядку', await page.evaluate(() => JSON.stringify(((window.SgTermNet.state.termsaid || {}).list || []).map(x => x.t))) === JSON.stringify(['Проверка голоса', 'Проверка строки', 'Проверка строки']), await key('termsaid'));
	// авария и отсчёт с пульта мастера — полосой над экраном, экран ниже на её высоту
	const top = () => page.evaluate(() => { const b = [...document.querySelectorAll('.sg-wall-bar')].map(x => x.getBoundingClientRect()); const f = document.querySelector('#passages').getBoundingClientRect(); return {n: b.length, text: [...document.querySelectorAll('.sg-wall-bar')].map(x => x.textContent).join('|'), free: b.every(x => x.bottom <= f.top + 1), inside: b.every(x => x.left >= f.left - 1 && x.right <= f.right + 1), top: Math.round(f.top), bottom: Math.round(f.bottom)}; });
	const was = await top();
	await page.evaluate(() => { window.SgTermNet.state.alarm = {on: true, title: 'ПРОБНАЯ ТРЕВОГА', text: 'Всем к выходу', full: true}; });
	await until(page, () => document.querySelectorAll('.sg-wall-bar').length === 1);
	const one = await top();
	check('авария с пульта видна на терминале, экран не закрыт', /ПРОБНАЯ ТРЕВОГА. Всем к выходу/.test(one.text) && one.free && one.inside && one.top > was.top && one.bottom === was.bottom, [was, one]);
	await page.evaluate(() => { const N = window.SgTermNet; N.state.countdown = {on: true, title: 'ДО ОТБОЯ', until: N.now() + 65000}; });
	await until(page, () => document.querySelectorAll('.sg-wall-bar').length === 2);
	const two = await top();
	check('обратный отсчёт с пульта — под ней, со временем', /ДО ОТБОЯ1:0\d/.test(two.text) && two.free && two.top > one.top, two);
	await page.evaluate(() => { const N = window.SgTermNet; N.state.alarm = {on: false}; N.state.countdown = {on: true, line: true, title: 'СВОЙ', until: N.now() + 65000}; });
	check('сняли — полос нет, экран прежний; отсчёт самого терминала — не второй раз', await until(page, () => !document.querySelector('.sg-wall-bar')) && (await top()).top === was.top, await top());
	// вечно не ждём: 30 секунд — по часам страницы
	await page.evaluate(() => { talk(600000); say('Голос второй'); });
	await page.waitForTimeout(900);
	check('ждёт и второе', (await now(page)) === '', await now(page));
	await page.evaluate(() => { const real = Date.now; const at = real(); Date.now = () => real() + 31000; window.back = () => { Date.now = real; }; void at; });
	check('дольше 30 секунд не ждёт', await until(page, () => (SugarCube.setup.signaly.sayNow() || {}).name === 'Голос второй', null, 2000), await now(page));
	await page.evaluate(() => { back(); talk(0); });
	await page.close();
}
for (const [name, assist, what] of [['quiet', {on: true, turn: false, duck: 100, know: false}, '«рассказывает об игре» выключено'], ['off', {on: false, duck: 25}, 'ассистент в пакете выключен'], ['turn', {on: true, turn: false, duck: 100}, '«не говорить разом» выключено, музыку не трогать']]) {
	const page = await open(name, assist);

	await page.evaluate(() => { talk(6000); say('Голос'); });
	check(what + ' — объявление не ждёт', await until(page, () => (SugarCube.setup.signaly.sayNow() || {}).name === 'Голос', null, 2000), await now(page));
	await page.waitForTimeout(700);
	check(what + ' — что объявлено, знает центр только с ассистентом', (await page.evaluate(() => !!window.SgTermNet.state.termsaid)) === (assist.on && assist.know !== false), await page.evaluate(() => window.SgTermNet.state.termsaid));
	check(what + ' — музыка прежняя, termsay не пишется', (await loud(page)) === 100 && (await page.evaluate(() => sent.length)) === 0, [await loud(page), await page.evaluate(() => sent)]);
	await page.close();
}
check('ошибок на страницах нет', !errors.length, errors);
await browser.close();
console.log(`${results.filter(x => x).length}/${results.length} проверок пройдено`);
process.exit(results.every(x => x) ? 0 : 1);

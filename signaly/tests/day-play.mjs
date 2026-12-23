// Экспресс Т16 (К7; 06, 627, 632, 687, 859, 887), движок 46 — проверка в Chromium: конец дня на терминале (надпись, серый вид, цикл +1,
// сообщение, тихая музыка), интерлюдия (заголовок, картинка, кого ждём, экран после), экран новой главы; перезагрузка посреди.
// Перед запуском: npx tsc -p signaly/tools/tsconfig.json
// node day-play.mjs <история.twee (шаблон)> <папка с media> <playwright> [<папка снимков>]
import {createRequire} from 'module';
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';

const [storyPath, gameDir, playwrightPath, shots] = process.argv.slice(2);
const require = createRequire(path.resolve('package.json'));
const {chromium} = require(playwrightPath);
const here = path.dirname(new URL(import.meta.url).pathname);
const pic = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="orange"/></svg>');
const chapters = [
	{name: 'ГЛАВА 1', endTitle: 'КОНЕЦ', endText: 'Первая строка\n\n**Вторая**', inter: {on: true, title: 'ИНТЕРЛЮДИЯ', sub: 'Вечер', btnMin: 1}},
	{name: 'ГЛАВА 2', screen: 'white', sub: 'Вторая строка'},
	{name: 'ГЛАВА 3', screen: 'red'}
];
const test =
	fs.readFileSync(storyPath, 'utf8').replace(/\r\n/g, '\n').replace(/(:: StoryInit[^\n]*\n)/, '$1<<set $dpCycle to 1>>\n').replace(/\s*$/, '\n') +
	`
:: Главный {"position":"100,0","size":"100,100"}
<<link "Кнопка">><</link>> [[Другой]]

:: Другой {"position":"200,0","size":"100,100"}
Другой

:: После интерлюдии {"position":"300,0","size":"100,100"}
После

:: Строка событий [sg-ticker] {"position":"0,900","size":"100,100"}
<<sg-ticker screen "Главный" height 48 size 22 speed 60 pause 0.2 hold 0.5 change 0.1 mode fade order "new,general,seen">>
<<sg-phones interimg "${pic}" daymusic "media/audio/day-test.wav" dayvolume 30 chapsec 2 after1 "После интерлюдии">>
<<sg-cycle var "$dpCycle" spin 1 gap 0.1 from "20,20,20,20,20" to "2,2,2,2,2">>
<<sg-cycle-at 1 "00487">>
<<sg-cycle-at 2 "01500">>
<<sg-news "Обычное">><<sg-text>>Обычное сообщение<</sg-news>>

:: Приложение [app-settings] {"position":"800,300","size":"100,100"}
<<app-general>>{"texts":{"pauseLine":"ДЕНЬ ПРОШЁЛ"}}<</app-general>>
${chapters.map(c => `<<app-chapter>>${JSON.stringify(c).replace(/</g, '\\u003c')}<</app-chapter>>`).join('\n')}
`;

fs.mkdirSync(path.join(gameDir, 'media/audio'), {recursive: true});
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'sine=f=200:r=8000:d=2', path.join(gameDir, 'media/audio/day-test.wav')]);
fs.writeFileSync(path.join(gameDir, 'day-test.twee'), test);
execFileSync('node', [path.join(here, 'publish-twee.mjs'), path.join(gameDir, 'day-test.twee'), path.join(gameDir, 'day-test.html')]);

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
await page.addInitScript(() => {
	const play = HTMLMediaElement.prototype.play;

	window.dayPlays = [];
	HTMLMediaElement.prototype.play = function () {
		/day-test/.test(this.src) && !window.dayPlays.includes(this) && window.dayPlays.push(this);
		return play.call(this);
	};
});

let now = {};
const setState = st => {
	now = st;
	return page.evaluate(s => {
		window.SgTermNet.state = s;
		window.SgTermNet.set = () => {};
		SugarCube.setup.signaly.tickerCheck();
	}, st);
};
const start = async () => {
	await page.waitForSelector('#sg-start');
	await page.click('#sg-start');
	await page.waitForSelector('.passage');
	await page.waitForTimeout(300);
	await page.evaluate(() => document.fullscreenElement && document.exitFullscreen());
};
const go = async name => {
	await page.evaluate(n => SugarCube.Engine.play(n), name);
	await page.waitForTimeout(350);
};
const until = (fn, arg, ms = 6000) => page.waitForFunction(fn, arg, {timeout: ms}).then(() => true, () => false);
const layer = () => page.evaluate(() => {
	const x = document.querySelector('.sg-day');
	return x && {kind: x.dataset.kind, title: x.querySelector('.sg-day-title').textContent, sub: x.querySelector('.sg-day-sub')?.textContent, img: x.classList.contains('sg-day-img'), wait: x.querySelector('.sg-day-wait')?.textContent ?? '', bg: getComputedStyle(x).backgroundColor, text: x.querySelector('.sg-day-text')?.textContent};
});
const grey = () => page.evaluate(() => document.documentElement.classList.contains('sg-day-grey') && getComputedStyle(document.body, '::after').backdropFilter.includes('grayscale'));
const strip = () => page.evaluate(() => (document.querySelector('#sg-ticker .sg-tk-line')?.innerText || '').trim());
const cycle = () => page.evaluate(() => document.querySelector('.sg-tk-num')?.textContent);
const t0 = () => Date.now();

await page.goto('file://' + path.join(path.resolve(gameDir), 'day-test.html'));
await start();
await go('Главный');

/* 1. Подключились посреди главы */
await setState({chapter: {n: 1, at: t0() - 3600000}, accs: [{id: 'a1', num: '1'}, {id: 'a2', num: '2'}, {id: 'a3', num: '3'}]});
check('посреди главы — ни экрана, ни серого вида', !(await layer()) && !(await grey()) && (await cycle()) === '00487', [await layer(), await cycle()]);

/* 2. Конец дня */
await page.evaluate(() => { SugarCube.Dialog.create('Важное'); SugarCube.Dialog.wiki('…'); SugarCube.Dialog.open(); });
await setState({...now, 'daydone:1': true});
check('серый вид', await grey());
check('открыто окно — сообщение ждёт', !(await layer()));
await page.evaluate(() => SugarCube.Dialog.close());
check('закрыли — сообщение конца дня', await until(() => document.querySelector('.sg-day-msg')) && (await layer()).title === 'КОНЕЦ' && (await layer()).text.includes('Вторая'), await layer());
if (shots) await page.waitForTimeout(1600).then(() => page.screenshot({path: path.join(shots, 'day-msg.png')}));
await page.click('.sg-day-msg button');
check('закрыли — второй раз не приходит', await page.waitForTimeout(800).then(layer) === null);
check('надпись на строке — одна', await until(() => (document.querySelector('#sg-ticker .sg-tk-line')?.innerText || '').trim() === 'ДЕНЬ ПРОШЁЛ'), await strip());
check('цикл +1', await until(() => document.querySelector('.sg-tk-num')?.textContent === '00488'), await cycle());
check('тихая музыка', await page.evaluate(() => window.dayPlays.length === 1 && !window.dayPlays[0].paused && window.dayPlays[0].loop && Math.abs(window.dayPlays[0].volume - 0.3) < 0.01));
await page.click('.passage a >> nth=0');
await go('Другой');
check('терминалом можно пользоваться, серый — на любом экране', (await page.evaluate(() => SugarCube.State.passage)) === 'Другой' && await grey());

/* 3. Интерлюдия */
await setState({...now, inter: {n: 1, at: t0()}});
check('интерлюдия: экран с заголовком', (await layer())?.kind === 'inter' && (await layer()).title === 'ИНТЕРЛЮДИЯ' && (await layer()).sub === 'Вечер' && !(await layer()).img && (await layer()).bg === 'rgb(0, 0, 0)', await layer());
check('через chapsec — картинка на весь экран', await until(() => document.querySelector('.sg-day-img')) && await page.evaluate(() => { const r = document.querySelector('.sg-day').getBoundingClientRect(); return r.width === innerWidth && r.height === innerHeight && getComputedStyle(document.querySelector('.sg-day')).backgroundImage.includes('orange'); }));
check('кнопки ещё нет — никого не ждём', (await layer()).wait === '');
await setState({...now, inter: {n: 1, at: now.inter.at}, 'interready:a2': {n: 1}, 'auto:a3': true});
await page.evaluate(() => { const real = window.SgTermNet.now; window.SgTermNet.now = () => real.call(window.SgTermNet) + 61000; SugarCube.setup.signaly.tickerCheck(); });
check('кого ждём — номера (без нажавших и авторежима)', (await layer()).wait === 'ЖДЁМ: 1', await layer());
if (shots) await page.waitForTimeout(1600).then(() => page.screenshot({path: path.join(shots, 'day-inter.png')}));
await page.waitForTimeout(400);
await page.reload();
await start();
await setState(now);
check('перезагрузили посреди — сразу картинка, сообщения конца дня нет', await until(() => document.querySelector('.sg-day-img')) && await grey(), await layer());
await page.keyboard.press('Escape');
check('Esc — убрана и сама не возвращается', await page.waitForTimeout(800).then(layer) === null);
await setState({...now, 'interdone:1': true});
check('окончена — экран после неё, цвет вернулся', await until(() => SugarCube.State.passage === 'После интерлюдии') && !(await grey()));
check('музыка затихла', await until(() => window.dayPlays.length > 0 && window.dayPlays.every(x => x.paused), null, 6000));

/* 4. Новая глава */
await go('Главный');
check('новый день не пришёл — надписи нет, цикл держится', (await cycle()) === '00488' && !(await strip()).includes('ДЕНЬ'), [await cycle(), await strip()]);
await setState({...now, chapter: {n: 2, at: t0()}});
check('экран главы 2 — белый, чёрным, вторая строка', (await layer())?.kind === 'chapter' && (await layer()).title === 'ГЛАВА 2' && (await layer()).sub === 'Вторая строка' && (await layer()).bg === 'rgb(244, 244, 240)', await layer());
if (shots) await page.waitForTimeout(1550).then(() => page.screenshot({path: path.join(shots, 'day-chapter.png')}));
check('сам закрылся', await until(() => !document.querySelector('.sg-day')));
await page.evaluate(() => SugarCube.State.setVar('$dpCycle', 2));
await setState(now);
check('прогресс сменился — цикл по своей строке', await until(() => document.querySelector('.sg-tk-num')?.textContent === '01500'), await cycle());
await setState({...now, chapter: {n: 3, at: t0()}});
check('глава 3 — красная; щелчок — закрыть', (await layer())?.bg === 'rgb(179, 18, 29)' && await page.click('.sg-day').then(() => page.waitForTimeout(100)).then(layer) === null);
await setState({...now, 'daydone:3': true});
check('последняя глава — паузы нет', !(await grey()) && !(await layer()));

check('ошибок в консоли нет', errors.length === 0, errors);
await browser.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);

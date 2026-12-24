// Экспресс Т23 (К13; 06, 192, 249, 367, 372, 884), движок 52 — проверка в Chromium: объявления терминала — по событию, от начала главы, по
// условию, командой; по одному; музыка на паузу и обратно с того же места; речь с телефонов договаривает терминал; таймер и перезагрузка.
// Перед запуском: npx tsc -p signaly/tools/tsconfig.json
// node announce-play.mjs <история.twee (шаблон)> <папка с media> <playwright> [<папка снимков>]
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
:: Приложение [app-settings] {"position":"900,0","size":"100,100"}
<<app-general>>{"title":"Проба"}<</app-general>>
<<app-speech>>{"id":"sp1","name":"Речь","files":["p0.wav","p1.wav","p2.wav"],"sec":0.4,"spread":0}<</app-speech>>

:: Объявления [sg-announce] {"position":"0,300","size":"100,100"}
/* проба */
<<sg-announce "Короткое" event "short" text "Коротко\\\\nвторая" view line audio "media/audio/say-short.wav" volume 60 done "short-done">>
<<sg-announce "Второе" event "short" text "Второе" seconds 1>>
<<sg-announce "Длинное" event "long" text "Длинно" audio "media/audio/say-short.wav" music pause silence 1>>
<<sg-announce "Глава" chapter 2 minutes 1 text "Глава два" seconds 1>>
<<sg-announce "Условие" when "$level gte 3" text "Уровень" seconds 1>>
<<sg-announce "Рука" manual text "Рукой" seconds 1>>
<<sg-announce "Речь" event "speech" speech "sp1">>
<<sg-announce "Таймер" event "timer" text "Старт" seconds 1 timer 7 timerat 1 timertext "ДО КОНЦА" timerend "ВСЁ" timerevent "time-up" timergoto "Финиш">>
<<sg-announce "Раз" manual text "Первый голос" audio "media/audio/say-short.wav" volume 61>>
<<sg-announce "Два" manual text "Второй голос" audio "media/audio/say-short.wav" volume 62 seconds 2 done "two-done">>
<<sg-announce "Три" manual text "Важный голос" audio "media/audio/say-short.wav" volume 63 important>>
<<sg-announce "Без текста" manual audio "media/audio/say-short.wav" volume 64 done "mute-done">>

:: Музыка [sg-music] {"position":"0,400","size":"100,100"}
<<sg-music volume 40 spin 0.5>>
<<sg-folder "Альбом" section ambient>>
<<sg-track "Первый" "media/audio/say-music.wav">><</sg-track>>

:: Борт {"position":"100,0","size":"100,100"}
<<link "рукой">><<sg-say "Рука">><</link>> <<link "Альбом">><<sg-mus play folder "Альбом">><</link>>

:: Финиш {"position":"200,0","size":"100,100"}
Финиш
`;

fs.mkdirSync(path.join(gameDir, 'media/audio'), {recursive: true});
fs.mkdirSync(path.join(gameDir, 'media/app'), {recursive: true});
const tone = (file, hz, sec) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', `sine=f=${hz}:r=8000:d=${sec}`, path.join(gameDir, file)]);
tone('media/audio/say-short.wav', 300, 2);
tone('media/audio/say-music.wav', 120, 60);
[0, 1, 2].forEach(i => tone(`media/app/p${i}.wav`, 200 + i * 50, 0.4));
fs.writeFileSync(path.join(gameDir, 'announce-test.twee'), test);
execFileSync('node', [path.join(here, 'publish-twee.mjs'), path.join(gameDir, 'announce-test.twee'), path.join(gameDir, 'announce-test.html')]);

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

// центр сети не нужен: события кладём туда же, куда движок ($sgNet.got), отправленное — записываем
await page.addInitScript(() => {
	const play = HTMLMediaElement.prototype.play;

	window.played = [];
	HTMLMediaElement.prototype.play = function () {
		window.played.push([decodeURIComponent(this.src).split('/').pop(), Math.round(this.volume * 100)]);
		return play.call(this);
	};
});
const start = async () => {
	await page.waitForSelector('#sg-start');
	await page.click('#sg-start');
	await page.waitForSelector('.passage');
	await page.waitForTimeout(300);
	await page.evaluate(() => {
		document.fullscreenElement && document.exitFullscreen();
		const N = window.SgTermNet;

		window.sent = [];
		N.set = (key, value) => { N.state[key] = value; key === 'radio' || window.sent.push([key, value]); };
		N.event = name => window.sent.push(['event', name]);
	});
};
const go = async name => {
	await page.evaluate(n => SugarCube.Engine.play(n), name);
	await page.waitForTimeout(350);
};
const until = (fn, arg, ms = 8000) => page.waitForFunction(fn, arg, {timeout: ms}).then(() => true, () => false);
const event = name => page.evaluate(n => { const V = SugarCube.State.variables; const net = V.sgNet || (V.sgNet = {}); const got = net.got || (net.got = {}); got['event|' + n + '|'] = (got['event|' + n + '|'] || 0) + 1; }, name);
const said = () => page.evaluate(() => document.querySelector('.sg-say')?.getAttribute('data-name') || '');
const isSaid = name => until(n => document.querySelector('.sg-say')?.getAttribute('data-name') === n, name);
const free = () => until(() => !SugarCube.setup.signaly.sayNow());

await page.goto('file://' + path.join(path.resolve(gameDir), 'announce-test.html'));
await start();
await go('Борт');
await page.waitForTimeout(1200);
check('без событий — тишина', (await said()) === '' && (await page.evaluate(() => SugarCube.setup.signaly.sayNow())) === null);

/* 1. По событию, по одному */
await event('short');
check('событие — объявление внизу экрана, две строки, своя громкость', (await isSaid('Короткое')) && await page.evaluate(() => document.querySelector('.sg-say').classList.contains('sg-say-line') && document.querySelector('.sg-say-text').innerText.trim().split('\n').length === 2 && window.played.some(x => x[0] === 'say-short.wav' && x[1] === 60)), await page.evaluate(() => [document.querySelector('.sg-say')?.innerText, window.played]));
check('второе на то же событие ждёт первого', await isSaid('Второе') && await page.evaluate(() => window.sent.some(x => x[1] === 'short-done')));
await free();
await event('short');
await page.waitForTimeout(1300);
check('один раз за игру', (await said()) === '');

/* 2. Музыка */
await page.click('.passage a >> nth=1');
await until(() => SugarCube.setup.signaly.music().playing);
await page.waitForTimeout(1500);
check('длинное: событие', await event('long').then(() => isSaid('Длинное')));
check('…и пока идёт тишина — следующее не начнётся', await until(() => { const n = SugarCube.setup.signaly.sayNow(); return n && n.name === 'Длинное' && n.over; }, null, 12000));
check('…музыка на это время молчит', await page.evaluate(() => !SugarCube.setup.signaly.music().playing));
await free();
check('после тишины — музыка с того же места', await until(() => { const m = SugarCube.setup.signaly.music(); return m.playing && /say-music/.test(m.src) && Object.values(m.state.pos).some(x => x > 1); }), await page.evaluate(() => SugarCube.setup.signaly.music()));

/* 3. Глава, условие, команда */
await page.evaluate(() => { window.SgTermNet.state.chapter = {n: 2, at: window.SgTermNet.now() - 55000}; });
await page.waitForTimeout(1200);
check('глава 2 идёт 55 с, а нужно 60 — рано', (await said()) === '');
check('минута прошла — само', await isSaid('Глава'));
await free();
await page.evaluate(() => { SugarCube.State.variables.level = 3; });
check('условие стало верным', await isSaid('Условие'));
await free();
await page.click('.passage a');
check('команда', await isSaid('Рука'));
await free();
await page.click('.passage a');
check('команда — и второй раз', await isSaid('Рука'));
await free();
await page.evaluate(() => { SugarCube.Dialog.create('Окно'); SugarCube.Dialog.open(); });
await page.evaluate(() => { const s = SugarCube.State.variables.sgSay; delete s.done['Рука']; s.due['Рука'] = Date.now(); });
await page.waitForTimeout(1200);
check('открыто окно — ждёт', (await said()) === '');
await page.evaluate(() => SugarCube.Dialog.close());
check('окно закрыли — звучит', await isSaid('Рука'));
await free();

/* 4. Речь с телефонов */
await page.evaluate(() => { window.played = []; });
await event('speech');
check('речь — ключом телефонам', await until(() => window.sent.some(x => x[0] === 'speech' && x[1].id === 'sp1')));
check('что не прозвучало с телефонов — терминал договорил тихо, по порядку', await until(() => window.played.filter(x => /^p\d/.test(x[0])).length >= 3, null, 12000) && await page.evaluate(() => { const p = window.played.filter(x => /^p\d/.test(x[0])); return p.map(x => x[0]).join() === 'p0.wav,p1.wav,p2.wav' && p.every(x => x[1] === 40); }), await page.evaluate(() => window.played));
await free();

/* 4а. Экспресс Т28 (06, 692, 801): короткие с голосом — не чаще раза в 10 минут */
const say = name => page.evaluate(n => { const s = SugarCube.State.variables.sgSay; delete s.done[n]; s.due[n] = Date.now(); }, name);
const voiced = v => page.evaluate(x => window.played.some(p => p[1] === x), v);
const ago = min => page.evaluate(m => { SugarCube.State.variables.sgSay.voice = Date.now() - m * 60000; }, min);
await ago(11);
await page.evaluate(() => { window.played = []; });
await say('Раз');
check('голоса не было 11 минут — звучит', (await isSaid('Раз')) && (await until(() => window.played.some(p => p[1] === 61))));
await free();
await say('Два');
check('сразу следом — строкой внизу, без голоса', (await isSaid('Два')) && (await page.evaluate(() => document.querySelector('.sg-say').classList.contains('sg-say-line') && SugarCube.setup.signaly.sayNow().mute)));
await free();
check('…событие телефонам — всё равно; голоса не было', (await page.evaluate(() => window.sent.some(x => x[1] === 'two-done'))) && !(await voiced(62)));
await ago(9);
await say('Три');
check('важное — с голосом и посреди экрана', (await isSaid('Три')) && (await until(() => window.played.some(p => p[1] === 63))) && (await page.evaluate(() => document.querySelector('.sg-say').classList.contains('sg-say-big'))));
await free();
check('…и счёта не сбивает', await page.evaluate(() => Date.now() - SugarCube.State.variables.sgSay.voice >= 9 * 60000));
await say('Без текста');
check('лишнее без текста — молча, событие уходит', (await until(() => window.sent.some(x => x[1] === 'mute-done'))) && !(await voiced(64)));
await free();

/* 5. Таймер */
await event('timer');
check('таймер — через секунду после начала, надпись и отсчёт', await until(() => /0:0[5-7]/.test(document.querySelector('.sg-say-timer-num')?.textContent || '') && document.querySelector('.sg-say-timer-text').textContent === 'ДО КОНЦА'));
check('на телефоны — строкой вверху', await page.evaluate(() => { const c = window.sent.filter(x => x[0] === 'countdown').at(-1)?.[1]; return !!c && c.on && c.line === true && c.title === 'ДО КОНЦА'; }), await page.evaluate(() => window.sent.filter(x => x[0] === 'countdown')));
if (shots) await page.screenshot({path: path.join(shots, 'announce-timer.png')});
await page.evaluate(() => SugarCube.Engine.play('Борт'));
await page.waitForTimeout(400);
await page.reload();
await start();
check('перезагрузили — таймер идёт дальше, объявление не повторяется', (await until(() => !!document.querySelector('.sg-say-timer'))) && (await said()) === '');
check('вышло — надпись на весь экран, событие', await until(() => document.querySelector('.sg-say-timer-end .sg-say-timer-text')?.textContent === 'ВСЁ', null, 12000) && await page.evaluate(() => window.sent.some(x => x[1] === 'time-up')));
if (shots) await page.screenshot({path: path.join(shots, 'announce-end.png')});
check('потом — экран', await until(() => SugarCube.State.passage === 'Финиш' && !document.querySelector('.sg-say-timer'), null, 12000));

check('ошибок в консоли нет', errors.length === 0, errors);
await browser.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);

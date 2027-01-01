// Экспресс Т27 (06, 203, 204, 541, 633, 793; app/05, П-170, П-171), движок 61 — проверка в Chromium: <<sg-letters>> — письма игроков по
// очереди, перезагрузка, «письма вернулись»; <<sg-ink>> — «цвета»: раунды, ответы, время, уход с экрана; «ожидание решения» и личное
// «после» у <<sg-decision>>, команды <<sg-net final>>, <<sg-net letterback>>.
// Перед запуском: npx tsc -p signaly/tools/tsconfig.json
// node letters-play.mjs <история.twee (шаблон)> <папка с media> <playwright> [<папка снимков>]
import {createRequire} from 'module';
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';

const [storyPath, gameDir, playwrightPath, shots] = process.argv.slice(2);
const require = createRequire(path.resolve('package.json'));
const {chromium} = require(playwrightPath);
const here = path.dirname(new URL(import.meta.url).pathname);
const row = (n, a, b, c) => `<<sg-decision-row "Персонаж ${n}" text "Вопрос ${n}" a "${a}" b "${b}" c "${c}">>`;
const test =
	fs.readFileSync(storyPath, 'utf8').replace(/\r\n/g, '\n').replace(/\s*$/, '\n') +
	`
:: Письма {"position":"100,0","size":"100,100"}
<<sg-letters title "ВХОДЯЩИЕ" from "№{номер}, {имя}" date "Доставлено: 01.02" why "ВОЗВРАТ" speed 100 pause 1 sound "media/audio/type-test.wav" volume 30 back end event "letters-done">>

:: Письма сразу {"position":"200,0","size":"100,100"}
<<sg-letters speed 100 pause 0 back start goto "Конец" empty "ПУСТО">>

:: Конец {"position":"300,0","size":"100,100"}
Конец

:: Цвета {"position":"400,0","size":"100,100"}
<<sg-ink title "ПРОБА" seconds 20 pause 1 event "ink-done" goto "Конец">>
<<sg-ink-row "Жёлтый" ok "Зелёный" color "#22cc44" audio "media/audio/type-test.wav" volume 50>>
<<sg-ink-row "Без ответа">>
<<sg-ink-row "Синий" ok "Красный" color "#ff3322">>
<</sg-ink>>

:: Цвета свои {"position":"450,0","size":"100,100"}
<<sg-ink opts "Белый, красный" button "ПОЕХАЛИ" end "ВСЁ">><<sg-ink-row "Белый" ok "Красный" color "#ff3322">><</sg-ink>>

:: Выбор {"position":"500,0","size":"100,100"}
<<sg-decision title "Г" minutes 5 o1 "Один" goto1 "Конец" o2 "Два" goto2 "Конец" o3 "Три" goto3 "Конец" show 1 after 2 wait>>
${row(1, 'а', 'б', 'в')}
<</sg-decision>>

:: Выбор старый {"position":"600,0","size":"100,100"}
<<sg-decision title "Г" minutes 5 o1 "Один" o2 "Два" o3 "Три" show 0>>
${row(1, 'а', 'б', 'в')}
<</sg-decision>>

:: Команды {"position":"700,0","size":"100,100"}
<<link "ждать">><<sg-net final wait>><</link>> <<link "второй">><<sg-net final after 2>><</link>> <<link "любой">><<sg-net final after>><</link>> <<link "убрать">><<sg-net final off>><</link>> <<link "вернулись">><<sg-net letterback>><</link>> <<link "свет">><<sg-net light "spark" flash>><<sg-net light "spark" flash 5>><<sg-net light "spark" on>><<sg-net light "spark" off>><<sg-net light "ch1" scene>><<sg-net light auto>><</link>>
`;

fs.mkdirSync(path.join(gameDir, 'media/audio'), {recursive: true});
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'sine=f=300:r=8000:d=4', path.join(gameDir, 'media/audio/type-test.wav')]);
fs.writeFileSync(path.join(gameDir, 'letters-test.twee'), test);
execFileSync('node', [path.join(here, 'publish-twee.mjs'), path.join(gameDir, 'letters-test.twee'), path.join(gameDir, 'letters-test.html')]);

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

	window.sounds = [];
	HTMLMediaElement.prototype.play = function () {
		/type-test/.test(this.src) && !window.sounds.includes(this) && window.sounds.push(this);
		return play.call(this);
	};
});

const long = 'Привет. ' + 'Очень длинная строка письма. '.repeat(20);
const mail = {
	'letter:p2': {text: 'Второе <b>письмо</b> <<set $bad to 1>> $x', at: 5, acc: 'p2', name: 'Бета', num: '2'},
	'letter:p1': {text: long, at: 9, acc: 'p1', name: 'Альфа', num: '1'},
	'letter:p3': {text: '   ', at: 1, acc: 'p3', name: 'Пусто', num: '3'},
	'letter:p10': {text: 'Десятое\nв две строки', at: 1, acc: 'p10', name: 'Дельта', num: '10'}
};
// центр сети не нужен: состояние кладём прямо в SgTermNet.state, отправленное — записываем (и сразу кладём, как центр)
const start = async (letters = mail) => {
	await page.waitForSelector('#sg-start');
	await page.click('#sg-start');
	await page.waitForSelector('.passage');
	await page.waitForTimeout(300);
	await page.evaluate(x => {
		if (document.fullscreenElement) document.exitFullscreen();
		window.sent = [];
		window.SgTermNet.set = (key, value) => {
			if (key === 'radio') return;
			window.sent.push([key, value]);
			window.SgTermNet.state[key] = value;
		};
		window.SgTermNet.event = name => window.sent.push(['event', name]);
		Object.assign(window.SgTermNet.state, {accs: [{id: 'p1', num: '1'}, {id: 'p2', num: '2'}, {id: 'p3', num: '3'}]}, x);
	}, letters);
};
const go = async name => {
	await page.evaluate(n => SugarCube.Engine.play(n), name);
	await page.waitForTimeout(300);
};
const at = () => page.evaluate(() => SugarCube.State.passage);
const text = sel => page.evaluate(s => document.querySelector('.passage ' + s)?.textContent, sel);
const until = (fn, arg, ms = 12000) => page.waitForFunction(fn, arg, {timeout: ms}).then(() => true, () => false);
const sent = key => page.evaluate(k => window.sent.filter(x => x[0] === k).map(x => x[1]), key);
const from = name => until(n => document.querySelector('.passage .sg-letters-from')?.textContent.includes(n), name);
const fits = () => page.evaluate(() => { const r = document.querySelector('.passage .sg-letters, .passage .sg-ink').getBoundingClientRect(); return r.bottom <= window.innerHeight && r.right <= window.innerWidth; });
const reload = async letters => {
	await page.waitForTimeout(500);
	await page.reload();
	await start(letters);
};

await page.goto('file://' + path.join(path.resolve(gameDir), 'letters-test.html'));
await start();

/* 1. Письма */
await go('Письма');
check('первым — письмо №1 (по номерам, а не по времени): от кого и дата', (await from('№1, Альфа')) && (await text('.sg-letters-date')) === 'Доставлено: 01.02', await text('.sg-letters'));
check('печатается постепенно, «возврат» ещё не показан', await until(() => { const t = document.querySelector('.passage .sg-letters-text').textContent; return t.length > 5 && t.length < 400 && 'Привет. Очень'.startsWith(t.slice(0, 13)) && getComputedStyle(document.querySelector('.passage .sg-letters-why')).visibility === 'hidden'; }));
check('звук печати — по кругу, своя громкость', await page.evaluate(() => window.sounds.length === 1 && window.sounds[0].loop && !window.sounds[0].paused && Math.round(window.sounds[0].volume * 100) === 30));
check('телефонам пока ничего', (await sent('letterback')).length === 0);
await reload();
await go('Письма');
check('после перезагрузки — то же письмо', (await from('№1, Альфа')) && (await page.evaluate(() => SugarCube.State.variables.sgLetters.n)) === 0);
check('напечатано целиком: «возврат», звук замолчал', await until(n => document.querySelector('.passage .sg-letters-text').textContent.length === n && getComputedStyle(document.querySelector('.passage .sg-letters-why')).visibility === 'visible' && window.sounds.every(s => s.paused), long.trim().length));
check('длинное письмо помещается на экран', await fits());
if (shots) await page.screenshot({path: path.join(shots, 'letters.png')});
check('потом — второе', await from('№2, Бета'));
await reload({});
await go('Письма');
await page.waitForTimeout(500);
check('перезагрузка без связи — ждём, письма не пропускаются', (await page.evaluate(() => SugarCube.State.variables.sgLetters.n)) === 1 && !(await text('.sg-letters-from')));
await page.evaluate(x => Object.assign(window.SgTermNet.state, x), mail);
check('связь вернулась — то же второе письмо', await from('№2, Бета'));
check('команды и разметка в письме не действуют', await until(t => document.querySelector('.passage .sg-letters-text').textContent === t, mail['letter:p2'].text) && (await page.evaluate(() => SugarCube.State.variables.bad === undefined && !document.querySelector('.passage .sg-letters-text b'))));
check('третье — №10 (пустое письмо пропущено)', await from('№10, Дельта'));
check('показаны все — «письма вернулись» и событие, один раз', (await until(() => window.sent.some(x => x[0] === 'letterback'))) && (await sent('letterback')).length === 1 && (await sent('letterback'))[0].at > 0 && (await sent('event')).join() === 'letters-done', await page.evaluate(() => window.sent));
check('в конце — листать: 3 / 3', await until(() => document.querySelector('.passage .sg-letters-nav span')?.textContent === '3 / 3'));
await page.click('.passage .sg-letters-nav button >> nth=1');
check('листается по кругу: снова №1, целиком', (await text('.sg-letters-from')).includes('Альфа') && (await text('.sg-letters-text')).length === long.trim().length);
await reload();
await go('Письма');
check('после перезагрузки — уже показано, телефонам второй раз не ушло', (await until(() => !!document.querySelector('.passage .sg-letters-nav'))) && (await sent('letterback')).length === 0);

/* 2. Без писем; back start, goto */
await page.evaluate(() => { delete SugarCube.State.variables.sgLetters; Object.keys(window.SgTermNet.state).forEach(k => /^letter:/.test(k) && delete window.SgTermNet.state[k]); });
await go('Письма сразу');
check('писем нет — своя надпись', (await until(() => document.querySelector('.passage .sg-letters')?.textContent === 'ПУСТО')) && (await sent('letterback')).length === 0);
await page.evaluate(() => { window.SgTermNet.state['letter:p1'] = {text: 'Коротко', at: 1, name: 'Альфа', num: '1'}; });
check('письмо пришло — печатается; «вернулись» — сразу', (await from('1 · Альфа')) && (await sent('letterback')).length === 1);
check('кончились — следующий экран', await until(() => SugarCube.State.passage === 'Конец'));

/* 3. «Цвета» */
const ink = () => page.evaluate(() => ({key: window.SgTermNet.state.ink, ...SugarCube.State.variables.sgInk}));
const reply = (who, ok) => page.evaluate(([w, o]) => { const k = window.SgTermNet.state.ink; window.SgTermNet.state['inka:' + w] = {id: k.id, n: k.n, pick: 0, ok: o, at: Date.now()}; }, [who, ok]);

await go('Цвета');
check('до кнопки телефонам ничего', (await text('.sg-ink-go')) === 'НАЧАТЬ' && !(await ink()).key);
await page.click('.passage .sg-ink-go');
let k = (await ink()).key;
check('раунд 1 из 2 (строка без ответа — не раунд): варианты — все цвета и слова, верный — «Зелёный»', !!k && k.n === 1 && k.of === 2 && k.opts.join() === 'Жёлтый,Зелёный,Красный,Синий' && k.opts[k.ok] === 'Зелёный', k);
check('на экране — «Жёлтый» зелёным, голос произносит слово', (await text('.sg-ink-word')) === 'Жёлтый' && (await page.evaluate(() => getComputedStyle(document.querySelector('.passage .sg-ink-word')).color)) === 'rgb(34, 204, 68)' && (await page.evaluate(() => { const s = window.sounds[window.sounds.length - 1]; return !s.loop && Math.round(s.volume * 100) === 50; })));
await reply('p1', true);
await reply('p2', false);
check('ответили двое из трёх — ждём', await until(() => /^РАУНД 1 \/ 2 · \d+ с · ОТВЕТИЛИ 2 \/ 3$/.test(document.querySelector('.passage .sg-ink-info').textContent)) && (await ink()).st === 'ask');
if (shots) await page.screenshot({path: path.join(shots, 'ink.png')});
check('слово помещается на экран', await fits());
await reload({});
await page.evaluate(v => { window.SgTermNet.state.ink = v; window.SgTermNet.state['inka:p1'] = {id: v.id, n: 1, ok: true, at: Date.now()}; }, k);
await go('Цвета');
check('перезагрузка посреди раунда — тот же раунд, ключ не убран', (await ink()).id === k.id && (await ink()).n === 1 && (await sent('ink')).length === 0 && (await text('.sg-ink-word')) === 'Жёлтый', await ink());
await page.evaluate(() => { window.SgTermNet.state['auto:p3'] = {on: true}; });
await reply('p2', false);
check('ответили все, кроме авторежима, — итог: цвет и сколько верно', await until(() => /ЗЕЛЁНЫЙ · ВЕРНО: 1 \/ 2/.test(document.querySelector('.passage .sg-ink-info').textContent)), await text('.sg-ink-info'));
check('раунд 2 — сам', await until(() => window.SgTermNet.state.ink && window.SgTermNet.state.ink.n === 2 && document.querySelector('.passage .sg-ink-word').textContent === 'Синий'));
check('прошлые ответы не считаются', (await ink()).st === 'ask');
await page.evaluate(() => { SugarCube.State.variables.sgInk.until = Date.now() - 1; });
check('вышло время, не ответил никто — итог', await until(() => /ВЕРНО: 0/.test(document.querySelector('.passage .sg-ink-info')?.textContent || '')));
check('конец: ключ убран, событие, следующий экран', (await until(() => SugarCube.State.passage === 'Конец')) && (await ink()).key === null && (await sent('event')).join() === 'ink-done', await page.evaluate(() => window.sent));
await page.evaluate(() => { delete SugarCube.State.variables.sgInk; });
await go('Цвета свои');
await page.click('.passage .sg-ink-go');
k = (await ink()).key;
check('свои варианты; регистр не важен', k.opts.length === 2 && k.opts[k.ok] === 'красный', k);
await go('Конец');
check('ушли посреди игры — телефоны свободны', await until(() => window.SgTermNet.state.ink === null));
await go('Цвета свои');
check('вернулись — можно начать снова', (await text('.sg-ink-go')) === 'ПОЕХАЛИ');

/* 4. Финал на телефонах */
await page.evaluate(() => { window.sent = []; });
await go('Выбор');
check('решение открыли — телефоны ждут', (await sent('final')).length === 1 && (await sent('final'))[0].st === 'wait', await sent('final'));
await go('Конец');
await go('Выбор');
check('вернулись на экран — второй раз не ушло', (await sent('final')).length === 1);
await page.click('.passage .sg-decision-answer >> nth=1');
const id = await page.evaluate(() => SugarCube.State.variables.sgDecision.id);
await page.evaluate(x => { window.SgTermNet.state['v:' + x + ':p1'] = 1; window.SgTermNet.state['v:' + x + ':p2'] = 1; }, id);
check('экран исхода открылся, личного «после» ещё нет', (await until(() => SugarCube.State.passage === 'Конец')) && (await sent('final')).length === 1);
await reload({});
check('через 2 секунды, и после перезагрузки, — «после» второго итога', await until(() => window.sent.some(x => x[0] === 'final' && x[1].st === 'after' && x[1].end === 2)), await page.evaluate(() => window.sent));
await page.waitForTimeout(1200);
check('один раз', (await sent('final')).length === 1);
await page.evaluate(() => { delete SugarCube.State.variables.sgDecision; window.sent = []; });
await go('Выбор старый');
await page.click('.passage .sg-decision-answer >> nth=0');
await page.evaluate(() => { SugarCube.State.variables.sgDecision.until = 0; });
await until(() => SugarCube.State.variables.sgDecision.stage === 'done');
await page.waitForTimeout(1200);
check('без wait и after — телефонам только голосование', (await sent('final')).length === 0 && (await sent('vote')).length === 2);

/* 5. Команды */
await go('Команды');
for (let i = 0; i < 5; i++) await page.click(`.passage a >> nth=${i}`);
const cmd = await sent('final');
check('<<sg-net final>>: wait, after 2, after, off; <<sg-net letterback>>', cmd.length === 4 && cmd[0].st === 'wait' && cmd[1].st === 'after' && cmd[1].end === 2 && cmd[2].st === 'after' && cmd[2].end === 0 && cmd[3] === null && (await sent('letterback')).length === 1, cmd);
await page.locator('.passage a', {hasText: 'свет'}).click();
const lit = [...(await sent('light:spark')), ...(await sent('lightscene'))];
check('<<sg-net light>>: событие, на 5 с, включить, убрать, показать, по ходу игры', lit.length === 6 && lit[0].ev === true && lit[1].until - lit[1].at === 5000 && lit[2].until === 0 && lit[3] === null && lit[4].key === 'ch1' && lit[5] === null, lit);
check('ошибок на странице нет', errors.length === 0, errors);
await browser.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО: ${results.length}/${results.length}` : `ЕСТЬ ОШИБКИ: ${results.filter(Boolean).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);

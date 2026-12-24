// Экспресс Т20 (06, 204, 433, 597, 598, 603), движок 47 — проверка в Chromium: код финала в любом поле кода, меню вопросов <<sg-finale>>,
// решение <<sg-decision>>: личные вопросы, подсвеченный исход, голосование телефонов, ничья, никто не проголосовал, перезагрузка.
// Перед запуском: npx tsc -p signaly/tools/tsconfig.json
// node finale-play.mjs <история.twee (шаблон)> <папка с media> <playwright> [<папка снимков>]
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
:: Поле {"position":"100,0","size":"100,100"}
<<sg-code "" button "Ввод">><</sg-code>>

:: Приложение [app-settings] {"position":"900,0","size":"100,100"}
<<app-general>>{"title":"Проба","censor":{"fromCh":1,"on":true,"pairs":""},"line":{"on":true,"code":"ЛН-112"}}<</app-general>>

:: Фильтр {"position":"950,0","size":"100,100"}
<<link "снять">><<sg-net censor off>><</link>> <<link "минута">><<sg-net censor 60>><</link>>

:: Кино {"position":"970,0","size":"100,100"}
<<sg-video "media/video/talk-test.webm" controls>><<sg-video "media/video/back-test.webm" loop muted>>

:: Меню финала {"position":"200,0","size":"100,100"}
<<sg-finale code "1234 567 890" last "Последняя строка" goto "Выбор" event "final-open">>
<<sg-finale-row "Вопрос А" who "Отвечает А" text "Первая строка\\nвторая" audio "media/audio/answer-test.wav" volume 40>>
<<sg-finale-row "Вопрос Б" passage "Ответ Б">>
<</sg-finale>>

:: Ответ Б {"position":"250,0","size":"100,100"}
Текст с экрана

:: Выбор {"position":"300,0","size":"100,100"}
<<sg-decision title "ГОЛОСОВАНИЕ" minutes 5 o1 "Один" t1 "Описание 1" goto1 "Исход 1" o2 "Два" goto2 "Исход 2" o3 "Три" goto3 "Исход 3" var "$final" event "final" show 1>>
<<sg-decision-row "Персонаж 1" text "Вопрос 1" a "а1" b "б1" c "в1">>
<<sg-decision-row "Персонаж 2" text "Вопрос 2" a "а2" b "б2" c "в2">>
<<sg-decision-row "Персонаж 3" text "Вопрос 3" a "а3" b "б3" c "в3">>
<</sg-decision>>

:: Исход 1 {"position":"400,0","size":"100,100"}
Конец 1

:: Исход 2 {"position":"500,0","size":"100,100"}
Конец 2

:: Исход 3 {"position":"600,0","size":"100,100"}
Конец 3
`;

fs.mkdirSync(path.join(gameDir, 'media/audio'), {recursive: true});
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'sine=f=300:r=8000:d=4', path.join(gameDir, 'media/audio/answer-test.wav')]);
fs.writeFileSync(path.join(gameDir, 'finale-test.twee'), test);
execFileSync('node', [path.join(here, 'publish-twee.mjs'), path.join(gameDir, 'finale-test.twee'), path.join(gameDir, 'finale-test.html')]);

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

// центр сети не нужен: состояние кладём прямо в SgTermNet.state, отправленное — записываем
const hook = () =>
	page.evaluate(() => {
		window.sent = [];
		window.holds = [];
		window.SgTermNet.set = (key, value) => {
			if (key === 'censor:all') {
				window.holds.push(value);
				window.SgTermNet.state[key] = value;
			} else if (key !== 'radio') window.sent.push([key, value]);
		};
		window.SgTermNet.event = name => window.sent.push(['event', name]);
		window.SgTermNet.state.accs = [{id: 'p1', num: '1'}, {id: 'p2', num: '2'}, {id: 'p3', num: '3'}, {id: 'p4', num: '4'}];
	});
await page.addInitScript(() => {
	const play = HTMLMediaElement.prototype.play;

	window.answers = [];
	HTMLMediaElement.prototype.play = function () {
		/answer-test/.test(this.src) && window.answers.push(this);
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
const here1 = () => page.evaluate(() => SugarCube.State.passage);
const texts = sel => page.evaluate(s => [...document.querySelectorAll('.passage ' + s)].map(e => e.textContent), sel);
const until = (fn, arg, ms = 6000) => page.waitForFunction(fn, arg, {timeout: ms}).then(() => true, () => false);
const dec = () => page.evaluate(() => ({...SugarCube.State.variables.sgDecision, final: SugarCube.State.variables.final}));
const vote = map => page.evaluate(m => { const id = SugarCube.State.variables.sgDecision.id; Object.keys(m).forEach(k => { window.SgTermNet.state['v:' + id + ':' + k] = m[k]; }); }, map);
const tick = () => page.evaluate(() => SugarCube.setup.signaly.decisionTick());
const timeUp = () => page.evaluate(() => { SugarCube.State.variables.sgDecision.until = Date.now() - 1; SugarCube.setup.signaly.decisionTick(); });
const answer = async list => { for (const n of list) await page.click(`.passage .sg-decision-answer >> nth=${n}`); };
const again = async list => {
	await page.evaluate(() => { delete SugarCube.State.variables.sgDecision; window.sent = []; });
	await go('Выбор');
	await answer(list);
};

await page.goto('file://' + path.join(path.resolve(gameDir), 'finale-test.html'));
await start();

/* 1. Код финала — в обычном поле кода */
const type = async code => {
	await go('Поле');
	await page.fill('.passage input', code);
	await page.press('.passage input', 'Enter');
	await page.waitForTimeout(400);
};
await type('1234567891');
check('другой код — ничего', (await here1()) === 'Поле');
await type('лн-112');
check('номер горячей линии на терминале (Т21) — «ЛИНИЯ НЕДОСТУПНА»', (await here1()) === 'Поле' && /ЛИНИЯ НЕДОСТУПНА/.test(await page.evaluate(() => document.querySelector('#ui-dialog-body')?.textContent || '')), await page.evaluate(() => document.querySelector('#ui-dialog-body')?.textContent));
await page.evaluate(() => SugarCube.Dialog.close());
await type('1234567890');
check('код финала в поле без таблицы и без своего ответа — меню', (await here1()) === 'Меню финала', await here1());
check('телефонам — событие, один раз', JSON.stringify(await page.evaluate(() => window.sent)) === '[["event","final-open"]]', await page.evaluate(() => window.sent));

/* 2. Меню */
check('в меню — все вопросы, последней строки ещё нет', JSON.stringify(await texts('.sg-finale button')) === '["Вопрос А","Вопрос Б"]', await texts('.sg-finale button'));
if (shots) await page.screenshot({path: path.join(shots, 'finale.png')});
await page.click('.passage .sg-finale-row >> nth=0');
check('ответ: вопрос, кто отвечает, две строки', (await texts('.sg-finale-ask'))[0] === 'Вопрос А' && (await texts('.sg-finale-who'))[0] === 'Отвечает А' && (await page.evaluate(() => document.querySelector('.sg-finale-text').innerText.split('\n').filter(Boolean).length)) === 2);
check('ответ звучит со своей громкостью', await until(() => window.answers.length === 1 && !window.answers[0].paused && Math.round(window.answers[0].volume * 100) === 40));
check('фильтр (Т19): пока терминал говорит, телефоны не слушают — на длину записи', await until(() => window.holds.length === 1 && window.holds[0].until - window.holds[0].at > 3000 && window.holds[0].until - window.holds[0].at < 7000), await page.evaluate(() => window.holds));
await page.click('.passage .sg-finale-back');
check('«ДАЛЬШЕ» — голос замолчал, вопроса в меню больше нет', (await page.evaluate(() => window.answers[0].paused)) && JSON.stringify(await texts('.sg-finale button')) === '["Вопрос Б"]');
check('фильтр: замолчал раньше — снова слушают', await until(() => window.holds.length === 2 && window.holds[1].until <= window.holds[1].at + 5), await page.evaluate(() => window.holds));
await page.waitForTimeout(500);
await page.reload();
await start();
await go('Меню финала');
check('после перезагрузки — то же, событие второй раз не ушло', JSON.stringify(await texts('.sg-finale button')) === '["Вопрос Б"]' && (await page.evaluate(() => window.sent.length)) === 0, await texts('.sg-finale button'));
await page.click('.passage .sg-finale-row');
check('ответ из экрана', /Текст с экрана/.test((await texts('.sg-finale-text'))[0]), await texts('.sg-finale-text'));
await page.click('.passage .sg-finale-back');
check('вопросы кончились — последняя строка', JSON.stringify(await texts('.sg-finale button')) === '["Последняя строка"]');
await page.click('.passage .sg-finale-last');
await page.waitForTimeout(400);
check('последняя строка — экран решения', (await here1()) === 'Выбор');

/* 3. Личные вопросы */
check('первый вопрос: кому, текст, три ответа, счёт', (await texts('.sg-finale-who'))[0] === 'Персонаж 1' && (await texts('.sg-decision-answer')).length === 3 && (await texts('.sg-decision-step'))[0] === '1 / 3');
await answer([1]);
await page.waitForTimeout(400);
await page.reload();
await start();
await go('Выбор');
check('после перезагрузки — со второго вопроса', (await texts('.sg-finale-who'))[0] === 'Персонаж 2');
await answer([1, 0]);
let s = await dec();
check('ответили все — три исхода, подсвечен второй', (await texts('.sg-decision-name')).join() === 'Один,Два,Три' && (await page.getAttribute('.passage .sg-decision-lead', 'data-n')) === '2');
const body = await page.evaluate(() => window.sent.find(x => x[0] === 'vote')?.[1]);
check('телефонам — голосование на 5 минут, три варианта, всем', !!body && body.on && body.options.join() === 'Один,Два,Три' && body.title === 'ГОЛОСОВАНИЕ' && Math.abs(body.until - Date.now() - 300000) < 5000 && body.to.length === 0 && body.id === s.id, body);
if (shots) await page.screenshot({path: path.join(shots, 'decision.png')});

/* 4. Исходы голосования */
await vote({p1: 2, p2: 2, p3: 0});
await tick();
check('проголосовали не все — ждём, счёт на экране', (await dec()).stage === 'vote' && /3 \/ 4/.test((await texts('.sg-decision-left'))[0]), await texts('.sg-decision-left'));
await page.waitForTimeout(400);
await page.reload();
await start();
await go('Выбор');
check('после перезагрузки — то же голосование', (await dec()).stage === 'vote' && (await dec()).id === s.id);
await vote({p1: 2, p2: 2, p3: 0, p4: 2});
await tick();
s = await dec();
check('проголосовали все — выбор телефонов, а не подсвеченный', s.stage === 'done' && s.result === 2 && s.final === 3 && (await page.getAttribute('.passage .sg-decision-lead', 'data-n')) === '3', s);
check('телефонам — голосование закрыто и событие с номером', await page.evaluate(() => window.sent.some(x => x[0] === 'vote' && x[1].on === false) && window.sent.some(x => x[0] === 'event' && x[1] === 'final-3')), await page.evaluate(() => window.sent));
check('потом — экран исхода', await until(() => SugarCube.State.passage === 'Исход 3'));
await go('Выбор');
await page.waitForTimeout(1500);
check('вернулись — решение на месте, второй раз не уводит', (await here1()) === 'Выбор' && (await dec()).stage === 'done');
await again([0, 0, 0]);
await vote({p1: 1, p2: 1, p3: 0});
await timeUp();
check('вышло время, голосовала часть — большинство', (await dec()).result === 1, await dec());
await again([2, 2, 2]);
await vote({p1: 1, p2: 0});
await timeUp();
check('поровну — тот, что выше в списке', (await dec()).result === 0, await dec());
await again([2, 2, 0]);
await timeUp();
check('никто не проголосовал — подсвеченный', (await dec()).result === 2, await dec());
await again([0, 0, 0]);
await page.evaluate(() => { window.SgTermNet.state['auto:p4'] = {on: true}; });
await vote({p1: 1, p2: 1, p3: 1});
await tick();
check('кто в авторежиме — голоса не ждём', (await dec()).stage === 'done' && (await dec()).result === 1, await dec());

/* 5. Фильтр цензуры — командой (Т19) */
await go('Фильтр');
await page.evaluate(() => { window.holds = []; });
await page.click('.passage a >> nth=1');
await page.click('.passage a >> nth=0');
check('<<sg-net censor>>: 60 — до времени, off — снят', await page.evaluate(() => window.holds.length === 2 && Math.abs(window.holds[0].until - window.holds[0].at - 60000) < 50 && window.holds[1].off === true), await page.evaluate(() => window.holds));
await page.evaluate(() => { delete SugarCube.State.variables.sgFinale; });
await go('Меню финала');
await page.click('.passage .sg-finale-row >> nth=0');
await page.waitForTimeout(700);
check('мастер снял фильтр — запись терминала его не возвращает', await page.evaluate(() => window.holds.length === 2));
/* Сверка-1: чужое «не слушать N секунд» короткая запись терминала не обрывает */
await go('Фильтр');
await page.evaluate(() => {
	const now = window.SgTermNet.now();

	delete SugarCube.State.variables.sgFinale;
	window.holds = [];
	window.SgTermNet.state['censor:all'] = {until: now + 600000, at: now};
	window.alien = now + 600000;
});
await go('Меню финала');
await page.click('.passage .sg-finale-row >> nth=0');
await page.waitForTimeout(700);
await go('Фильтр');
await page.waitForTimeout(300);
check('чужое «не слушать 10 минут» — запись началась и кончилась, срок прежний', await page.evaluate(() => window.answers.length > 0 && window.SgTermNet.state['censor:all'].until === window.alien), await page.evaluate(() => window.holds));
await page.evaluate(() => {
	delete SugarCube.State.variables.sgFinale;
	window.holds = [];
	window.SgTermNet.state['censor:all'] = {off: false, at: window.SgTermNet.now()};
});
await go('Меню финала');
await page.click('.passage .sg-finale-row >> nth=0');
await page.waitForTimeout(700);
await go('Фильтр');
await page.waitForTimeout(300);
check('фильтр вернули — срок снова только пока звучит голос', await page.evaluate(() => window.holds.length >= 2 && window.holds[0].until > window.holds[0].at && window.holds[window.holds.length - 1].until === window.holds[window.holds.length - 1].at && window.holds[0].until !== window.alien), await page.evaluate(() => window.holds));

/* В2 (06, 405 (8)): видео со звуком — тоже голос терминала; немой фон по кругу — нет */
await page.evaluate(() => { window.holds = []; window.SgTermNet.state['censor:all'] = {off: false, at: window.SgTermNet.now()}; });
await go('Кино');
await page.evaluate(() => document.querySelectorAll('.passage video')[1].dispatchEvent(new Event('playing')));
check('немое видео по кругу — фильтр телефонов слушает', await page.evaluate(() => window.holds.length === 0), await page.evaluate(() => window.holds));
await page.evaluate(() => document.querySelectorAll('.passage video')[0].dispatchEvent(new Event('playing')));
check('видео со звуком играет — фильтр молчит', await page.evaluate(() => window.holds.length === 1 && window.holds[0].until - window.holds[0].at > 3000), await page.evaluate(() => window.holds));
await page.evaluate(() => document.querySelectorAll('.passage video')[0].dispatchEvent(new Event('ended')));
check('кончилось — снова слушает', await page.evaluate(() => window.holds.length === 2 && window.holds[1].until === window.holds[1].at), await page.evaluate(() => window.holds));

check('ошибок в консоли нет', errors.length === 0, errors);
await browser.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);

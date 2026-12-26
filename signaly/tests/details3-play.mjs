// Конструктор-04 (движок 68) — проверка в Chromium деталей, которые заменили код: «экран нельзя перебивать» (sg-solo, setup.calm()),
// экспедиция (стадия, сколько готовы), «Лист опознан», «Тишина с отсчётом», «Входящие записи», находка «с главы N», другой вопрос
// решения, «Начать решение заново», личное «после» — по решению, «по очереди», объявление без записи. Тексты — нейтральные.
// Перед запуском: npx tsc -p signaly/tools/tsconfig.json
// node details3-play.mjs <история.twee (шаблон)> <папка с media> <playwright>
import {createRequire} from 'module';
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';

const [storyPath, gameDir, playwrightPath] = process.argv.slice(2);
const require = createRequire(path.resolve('package.json'));
const {chromium} = require(playwrightPath);
const here = path.dirname(new URL(import.meta.url).pathname);
const test =
	fs.readFileSync(storyPath, 'utf8').replace(/\r\n/g, '\n').replace(/(:: StoryInit[^\n]*\n)/, '$1<<set $d3end to 0>><<set $d3alive to 0>>\n').replace(/\s*$/, '\n') +
	`
:: Дом {"position":"100,0","size":"100,100"}
Дом. <<if setup.calm()>>можно<<else>>нельзя<</if>>.

:: Фильм [t-black sg-solo] {"position":"200,0","size":"100,100"}
Фильм. <<if setup.calm()>>можно<<else>>нельзя<</if>>.

:: Срочно {"position":"300,0","size":"100,100"}
Срочный экран.

:: Событие срочно [sg-event] {"position":"300,100","size":"100,100"}
<<sg-event setup.phone("event", "alert") gt 0 and setup.calm()>>
<<sg-event-do>><</sg-event-do>>
<<goto "Срочно">>

:: Сбор {"position":"400,0","size":"100,100"}
<<if setup.trip("tr-9") is "wait">>ждём<<elseif setup.trip("tr-9") is "on">>идут<<else>>дома<</if>>, <span class="sg-value">ГОТОВЫ: <<= setup.tripReady("tr-9")>> из 8</span>

:: Листы {"position":"500,0","size":"100,100"}
<<link "ОПОЗНАТЬ">><<sg-sheet "k-1" "k-2">><</link>>

:: Тихо [sg-stay] {"position":"600,0","size":"100,100"}
<<sg-silence seconds 90 phones "ТИХО" on "sil-1" off "sil-0" goto "Дом">>

:: Тихо сами {"position":"650,0","size":"100,100"}
<<sg-silence seconds 5>>

:: Записи {"position":"700,0","size":"100,100"}
До.<<sg-inbox none "Пусто.\\nЖдите.">>
<<sg-inbox-row "Письма" after "in-1" goto "Дом">>
<<sg-inbox-row "Сигнал «А» > Б" after "In-Ё" record "d3-file">>
<<sg-inbox-row "Без записи" after "in-3" record "нет такой">>
<</sg-inbox>>После.

:: Файл записи [app-block] {"position":"700,100","size":"100,100"}
<<app-block "d3-file" {"title":"Файл «А»"}>>
Текст записи.

:: Борт {"position":"800,0","size":"100,100"}
<<sg-bridge title "ФАЙЛЫ" columns 2>>
<<sg-heaps sec 9>>
<<sg-heap "Находка" text "Теперь **можно**." code "D3-BOX" ready 3 early "Пока нельзя.\\nПотом.">>
<<sg-heap "Обычная" text "Сразу." code "D3-NOW">>
<</sg-heaps>>

:: Выбор {"position":"900,0","size":"100,100"}
<<sg-decision title "ЧТО ДАЛЬШЕ > ?" minutes 5 o1 "А" goto1 "Дом" o2 "Б" goto2 "Дом" o3 "В" goto3 "Дом" var "$d3end" event "end" show 1 wait>>
<<sg-decision-row "ПЕРВЫЙ" text "Обычный вопрос?" a "а" b "б" c "в" alt "Другой вопрос?" when "$d3alive is 1">>
<<sg-decision-row "ВТОРОЙ" text "Второй вопрос?" a "а" b "б" c "в" alt "Не бывает" when "$d3alive is 5">>
<</sg-decision>>

:: Пульт выбора {"position":"900,100","size":"100,100"}
<<link "ЗАНОВО">><<sg-decision-again "Выбор">><</link>> <<link "САМ НАЙДЁТ">><<sg-decision-again>><</link>> <<link "ПОСЛЕ">><<sg-net final after vote>><</link>>

:: Круг {"position":"1000,0","size":"100,100"}
<<if setup.turn(1, 3)>>раз<</if>><<if setup.turn(2, 3)>>два<</if>><<if setup.turn(3, 3)>>три<</if>>|<<if setup.turn(1, 2, 10)>>чёт<<else>>нечет<</if>>

:: Мои объявления [sg-announce] {"position":"1100,0","size":"100,100"}
<<sg-announce "Без записи" event "say-lost" text "Записи нет, но прочитать это объявление успеют все, кто стоит у экрана. Даже издали." audio "media/audio/нет-такой-записи.mp3" done "said-lost">>
<<sg-announce "Сразу" event "say-mute" audio "media/audio/и-такой-нет.mp3" done "said-mute">>
`;

fs.writeFileSync(path.join(gameDir, 'details3-test.twee'), test);
execFileSync('node', [path.join(here, 'publish-twee.mjs'), path.join(gameDir, 'details3-test.twee'), path.join(gameDir, 'details3-test.html')]);

const results = [];
const check = (name, ok, more = '') => {
	results.push(!!ok);
	console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${ok || more === '' ? '' : ' — ' + JSON.stringify(more)}`);
};
const browser = await chromium.launch({args: ['--autoplay-policy=no-user-gesture-required']});
const errors = [];
const page = await browser.newPage({viewport: {width: 1920, height: 1080}});

page.on('pageerror', e => errors.push(e.message));
page.on('console', m => m.type() === 'error' && !/Failed to load resource|ERR_FILE/.test(m.text()) && errors.push(m.text()));
await page.goto('file://' + path.join(path.resolve(gameDir), 'details3-test.html'));
await page.waitForSelector('#sg-start');
await page.click('#sg-start');
await page.waitForSelector('.passage');
// Центра нет: всё, что уходит телефонам, — в список; своё состояние — как от центра.
await page.evaluate(() => {
	const N = window.SgTermNet;

	window.sent = [];
	N.state = N.state || {};
	N.set = (k, v) => {
		window.sent.push([k, v]);
		N.state[k] = v;
	};
	N.event = n => window.sent.push(['event', n]);
});

const until = (fn, arg, ms = 6000) => page.waitForFunction(fn, arg, {timeout: ms}).then(() => true, () => false);
const go = async name => {
	await page.evaluate(n => SugarCube.Engine.play(n), name);
	await until(n => SugarCube.State.passage === n && SugarCube.Engine.isIdle(), name);
};
const at = (name, ms) => until(n => SugarCube.State.passage === n, name, ms);
const text = (sel = '#passages') => page.evaluate(s => document.querySelector(s).innerText.replace(/[^\S\n]+/g, ' ').trim(), sel);
const has = (what, sel = '#passages') => until(([s, w]) => document.querySelector(s).innerText.includes(w), [sel, what]);
const state = o => page.evaluate(o => Object.assign(SgTermNet.state, o), o);
const vars = o => page.evaluate(o => Object.assign(SugarCube.State.variables, o), o);
const sent = key => page.evaluate(k => window.sent.filter(x => x[0] === k).map(x => x[1]), key);
const phone = name => page.evaluate(n => {
	const v = SugarCube.State.variables;

	v.sgNet = v.sgNet || {};
	v.sgNet.got = v.sgNet.got || {};
	v.sgNet.got[`event|${n}|`] = (v.sgNet.got[`event|${n}|`] || 0) + 1;
}, name);
const pause = ms => page.waitForTimeout(ms);

/* 1. Экран нельзя перебивать */
await go('Дом');
check('обычный экран — перебить можно', /можно/.test(await text()), await text());
await go('Фильм');
check('экран с тегом — нельзя', /нельзя/.test(await text()), await text());
await phone('alert');
await pause(1500);
check('событие подождало', (await page.evaluate(() => SugarCube.State.passage)) === 'Фильм');
await go('Дом');
check('ушли — событие сработало', await at('Срочно'));

/* 2. Экспедиция */
await go('Сбор');
check('не идёт, готовых нет', (await text()) === 'дома, ГОТОВЫ: 0 из 8', await text());
await state({trip: {id: 'tr-9', st: 'wait'}, 'tripok:a1': {id: 'tr-9', at: 1}, 'tripok:a2': {id: 'tr-9', at: 1}, 'tripok:a3': {id: 'tr-1', at: 1}});
check('готовы двое — число меняется само, чужая экспедиция не в счёт', await has('ГОТОВЫ: 2 из 8'), await text());
await go('Сбор');
check('собираются', /^ждём/.test(await text()), await text());
await state({trip: {id: 'tr-9', st: 'on'}});
await go('Сбор');
check('идёт', /^идут/.test(await text()), await text());
await state({trip: {id: 'tr-1', st: 'on'}});
await go('Сбор');
check('идёт другая — эта дома', /^дома/.test(await text()), await text());

/* 3. Лист опознан */
await state({'sheet:k-2': {at: 5, ch: 1, st: 'true', acc: 'a2'}});
await go('Листы');
await page.click('.passage a');
check('непрочитанный — отмечен, прочитанный — не тронут', (await sent('sheet:k-1')).length === 1 && (await sent('sheet:k-1'))[0].st === 'true' && (await sent('sheet:k-1'))[0].acc === 'term' && !(await sent('sheet:k-2')).length, await page.evaluate(() => window.sent));

/* 4. Тишина */
await go('Тихо');
check('отсчёт крупно, идёт', (await until(() => /^1:(29|28)$/.test(document.querySelector('.sg-silence').textContent))) && (await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.sg-silence')).fontSize) > 90)), await text());
let votes = await sent('vote');
check('телефоны: надпись и тот же отсчёт', votes.length === 1 && votes[0].on === true && votes[0].title === 'ТИХО' && votes[0].options.length === 0 && votes[0].until === (await page.evaluate(() => SugarCube.State.variables.sgSilence['Тихо'])), votes);
check('событие в начале — одно', JSON.stringify(await sent('event')) === '["sil-1"]', await sent('event'));
await go('Дом');
await go('Тихо');
check('вернулись — отсчёт тот же, второй раз не начинается', (await sent('vote')).length === 1 && /^1:2/.test(await text()), await text());
await page.evaluate(() => (SugarCube.State.variables.sgSilence['Тихо'] = SgTermNet.now() + 900));
check('кончилась — следующий экран', await at('Дом'));
votes = await sent('vote');
check('телефоны свободны, событие в конце — одно', votes.length === 2 && votes[1].on === false && JSON.stringify(await sent('event')) === '["sil-1","sil-0"]', [votes, await sent('event')]);
await go('Тихо');
check('второй раз за игру — сразу дальше', (await at('Дом', 2500)) && JSON.stringify(await sent('event')) === '["sil-1","sil-0"]', await sent('event'));
await go('Тихо сами');
check('без телефонов и экрана: доходит до нуля и стоит', (await until(() => document.querySelector('.sg-silence').textContent === '0:00', null, 8000)) && (await sent('vote')).length === 3 && (await page.evaluate(() => SugarCube.State.passage)) === 'Тихо сами', await sent('vote'));

/* 5. Входящие записи */
await go('Записи');
check('пусто', (await text()) === 'До.Пусто.\nЖдите.После.', await text());
await phone('in-е');
check('пришло — строка появилась сама, «пусто» ушло', (await has('Сигнал «А» > Б')) && !/Пусто/.test(await text()), await text());
await page.click('.sg-inbox a');
check('нажали — запись в окне', (await until(() => SugarCube.Dialog.isOpen())) && /Текст записи/.test(await text('#ui-dialog-body')), await text('#ui-dialog'));
await page.evaluate(() => SugarCube.Dialog.close());
await phone('in-3');
await phone('in-1');
check('порядок — как в списке', await until(() => [...document.querySelectorAll('.sg-inbox a')].map(a => a.textContent).join('|') === 'Письма|Сигнал «А» > Б|Без записи'), await text());
await page.click('.sg-inbox a >> nth=2');
await pause(300);
check('записи с таким id нет — ничего, без ошибки', !(await page.evaluate(() => SugarCube.Dialog.isOpen())));
await page.click('.sg-inbox a >> nth=0');
check('нажали строку с экраном — перешли', await at('Дом'));

/* 6. Находка «с главы N» */
const heap = async (name, n) => {
	await state({chapter: {n, at: 1}});
	await go('Борт');
	await page.click('.sg-bridge-tile[data-sec="9"]');
	await page.click(`.sg-bridge-file:has-text("${name}")`);
	await until(() => SugarCube.Dialog.isOpen());
	const out = await page.evaluate(() => [...document.querySelector('#ui-dialog-body').children].map(x => x.innerText || x.textContent).join(' + '));
	await page.evaluate(() => SugarCube.Dialog.close());
	return out;
};
let seen = await heap('Находка', 2);
check('до главы — другое описание, кода нет', seen === 'Пока нельзя.\nПотом.', seen);
seen = await heap('Находка', 3);
check('с главы — описание и кнопка кода', /Теперь можно\./.test(seen) && /ПОКАЗАТЬ КОД/.test(seen), seen);
seen = await heap('Обычная', 1);
check('без «с главы» — как прежде', /Сразу\./.test(seen) && /ПОКАЗАТЬ КОД/.test(seen), seen);

/* 7. Решение */
await vars({d3alive: 1});
await go('Выбор');
check('условие верно — другой вопрос', (await has('Другой вопрос?')) && !/Обычный/.test(await text()), await text());
await page.click('.sg-decision-answer >> nth=1');
check('у второго условие неверно — свой', await has('Второй вопрос?'), await text());
await page.click('.sg-decision-answer >> nth=1');
await page.evaluate(() => (SugarCube.State.variables.sgDecision.until = 1));
check('решили — переменная', await until(() => SugarCube.State.variables.d3end === 2));
await at('Дом');
await go('Пульт выбора');
await page.click('.passage a >> nth=2');
check('личное «после» — по решению', JSON.stringify((await sent('final')).slice(-1).map(x => [x.st, x.end])) === '[["after",2]]', await sent('final'));
await vars({d3alive: 0});
await page.click('.passage a >> nth=0');
check('заново — с первого вопроса, решение стёрто, голосование снято', (await at('Выбор')) && (await has('Обычный вопрос?')) && (await page.evaluate(() => SugarCube.State.variables.d3end)) === 0 && (await sent('vote')).slice(-1)[0] === null, await text());
await go('Пульт выбора');
await page.click('.passage a >> nth=2');
check('ещё не решали — первый итог', (await sent('final')).slice(-1)[0].end === 1, await sent('final'));
await page.click('.passage a >> nth=1');
check('экран не указан — тот, где стоит «Решение»', await at('Выбор'));

/* 8. По очереди */
const round = [];
for (let i = 0; i < 12; i++) {
	await page.evaluate(i => (Date.now = () => 1.8e12 + i * 360000 + 5), i);
	round.push(await page.evaluate(() => ['раз', 'два', 'три'].filter((_, k) => SugarCube.setup.turn(k + 1, 3)).join('+') + '|' + (SugarCube.setup.turn(1, 2, 10) ? 1 : 0)));
}
const three = round.map(x => x.split('|')[0]);
check('ровно один из трёх, по кругу, раз в 6 минут', three.every((x, i) => /^(раз|два|три)$/.test(x) && x === three[i % 3]) && new Set(three.slice(0, 3)).size === 3, three);
check('свой срок — раз в 10 минут', new Set(round.map(x => x.split('|')[1])).size === 2 && round.filter((x, i) => i && x.split('|')[1] !== round[i - 1].split('|')[1]).length <= 7, round);
await page.reload();
await page.waitForSelector('#sg-start');
await page.click('#sg-start');
await page.waitForSelector('.passage');
await page.evaluate(() => {
	window.sent = [];
	SgTermNet.event = n => window.sent.push([n, performance.now()]);
});

/* 9. Объявление без записи */
await go('Дом');
await phone('say-lost');
check('записи нет — текст на экране', await until(() => /прочитать это объявление/.test(document.querySelector('.sg-say')?.textContent || '')));
const t0 = Date.now();
check('…держится столько, сколько его читать', (await until(() => window.sent.some(x => x[0] === 'said-lost'), null, 15000)) && Date.now() - t0 > 3500, Date.now() - t0);

check('красных ошибок и ошибок страницы нет', !errors.length && !(await page.evaluate(() => document.querySelectorAll('.error').length)), errors);

await browser.close();
console.log(`${results.filter(Boolean).length}/${results.length} ${results.every(Boolean) ? 'ВСЁ ХОРОШО' : 'ЕСТЬ ОШИБКИ'}`);
process.exit(results.every(Boolean) ? 0 : 1);

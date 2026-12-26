// Конструктор-02 (движок 66) — проверка в Chromium деталей, которые заменили код: «Открыть запись на терминале», «Сделать вид, что
// событие пришло», «пришло событие — каждый раз заново», «только один раз за игру», «После видео — экран» (видео есть, файла нет,
// выключили раньше), «Отметить в списке» и «Сколько отмечено», «играет музыка». Тексты — нейтральные (репозиторий открытый).
// Перед запуском: npx tsc -p signaly/tools/tsconfig.json
// node details-play.mjs <история.twee (шаблон)> <папка с media> <playwright>
import {createRequire} from 'module';
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';

const [storyPath, gameDir, playwrightPath] = process.argv.slice(2);
const require = createRequire(path.resolve('package.json'));
const {chromium} = require(playwrightPath);
const here = path.dirname(new URL(import.meta.url).pathname);
const film = (name, file, event, next) => `
:: ${name} {"position":"0,500","size":"100,100"}
<<sg-after-video "${next}" event "${event}">><<sg-video "${file}" width 300 autoplay muted>><div class="sg-video-text">Что было бы в видео.</div>
<<link "Выключить">><<sg-net event "${event}" once>><<goto "${next}">><</link>>
`;
const test =
	fs.readFileSync(storyPath, 'utf8').replace(/\r\n/g, '\n').replace(/(:: StoryInit[^\n]*\n)/, '$1<<set $dtRan to 0>><<set $dtMus to 0>><<set $dtTwo to 0>>\n').replace(/\s*$/, '\n') +
	`
:: Дом {"position":"100,0","size":"100,100"}
Дом. Нашли <span class="sg-value"><<= setup.marked("Нашли своё")>></span> из 3.
<<link "Запись">><<sg-record "d1" from "КОРАБЛЬ">><</link>>
<<link "Чужая запись">><<sg-record "нет такого">><</link>>
<<link "Убрать запись">><<sg-record "d1" off>><</link>>
<<link "Как будто">><<sg-got "Стук Ёж" send>><</link>>
<<link "Как будто от 3">><<sg-got "личное" who "3">><</link>>
<<link "Раз">><<sg-net event "один" once>><</link>>
<<link "Много">><<sg-net event "много">><</link>>
<<link "Отметить 1">><<sg-mark "Нашли своё" "Первый">><</link>>
<<link "Отметить 2">><<sg-mark "Нашли своё" "Второй">><</link>>
<<link "Снять 1">><<sg-mark "нашли своё" "первый" off>><</link>>

:: Комната {"position":"200,0","size":"100,100"}
Комната <<if setup.marked("Нашли своё") gte 2>>двое<</if>><<if setup.marked("Нашли своё", "Первый") gt 0>>первый<</if>>

:: Е: стук [sg-event] {"position":"300,0","size":"100,100"}
<<sg-event stay setup.phoneNew("event", "стук еж")>>
<<sg-event-do>><<set $dtRan += 1>><</sg-event-do>>

:: Е: в комнату [sg-event] {"position":"400,0","size":"100,100"}
<<sg-event priority 3 passage() is "Дом" and setup.phoneNew("event", "дверь")>>
<<goto "Комната">>

:: Е: двое [sg-event] {"position":"500,0","size":"100,100"}
<<sg-event setup.marked("Нашли своё") gte 2>>
<<sg-event-do>><<set $dtTwo += 1>><</sg-event-do>>
<<goto "Комната">>

:: Е: музыка [sg-event] {"position":"600,0","size":"100,100"}
<<sg-event stay setup.musicOn() and $dtMus is 0>>
<<sg-event-do>><<set $dtMus to 1>><</sg-event-do>>
${film('Ролик', 'media/video/details.webm', 'film-end', 'Комната')}${film('Ролик ещё', 'media/video/details.webm', 'film-end', 'Дом')}${film('Нет файла', 'media/video/no-such.webm', 'none-end', 'Комната')}
:: Приложение [app-settings] {"position":"800,300","size":"100,100"}
<<app-general>>{"story":{}}<</app-general>>

:: Файл один [app-block] {"position":"900,300","size":"100,100"}
<<app-block "d1" title "Название файла">>
Текст файла
`;

fs.mkdirSync(path.join(gameDir, 'media/video'), {recursive: true});
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=navy:s=160x120:d=1.2', '-c:v', 'libvpx', path.join(gameDir, 'media/video/details.webm')]);
fs.writeFileSync(path.join(gameDir, 'details-test.twee'), test);
execFileSync('node', [path.join(here, 'publish-twee.mjs'), path.join(gameDir, 'details-test.twee'), path.join(gameDir, 'details-test.html')]);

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
await page.goto('file://' + path.join(path.resolve(gameDir), 'details-test.html'));
await page.waitForSelector('#sg-start');
await page.click('#sg-start');
await page.waitForSelector('.passage');
await page.evaluate(() => {
	const N = window.SgTermNet;

	window.dt = {events: [], sets: []};
	N.event = name => window.dt.events.push(name);
	N.set = (key, value) => window.dt.sets.push([key, value]);
});

const V = name => page.evaluate(n => SugarCube.State.variables[n], name);
const log = () => page.evaluate(() => window.dt);
const now = () => page.evaluate(() => SugarCube.State.passage);
const until = (fn, arg, ms = 6000) => page.waitForFunction(fn, arg, {timeout: ms}).then(() => true, () => false);
const at = (name, ms) => until(n => SugarCube.State.passage === n && SugarCube.Engine.isIdle(), name, ms);
const go = async name => {
	await page.evaluate(n => SugarCube.Engine.play(n), name);
	await at(name);
};
const click = label => page.evaluate(l => [...document.querySelectorAll('#passages a, #passages button')].find(x => x.textContent === l).click(), label);
/** Как настоящий телефон: событие пришло из сети. */
const phone = name => page.evaluate(n => {
	const v = SugarCube.State.variables;

	v.sgNet = v.sgNet || {};
	v.sgNet.got = v.sgNet.got || {};
	v.sgNet.got[`event|${n}|`] = (v.sgNet.got[`event|${n}|`] || 0) + 1;
}, name);

/* 1. Запись */
await go('Дом');
await click('Запись');
await click('Чужая запись');
await click('Убрать запись');
{
	const s = (await log()).sets.filter(x => /^reveal:/.test(x[0]));

	check('запись: ключ, название — из файла, кто открыл', s[0]?.[0] === 'reveal:term:d1' && s[0][1].id === 'd1' && s[0][1].title === 'Название файла' && s[0][1].name === 'КОРАБЛЬ' && s[0][1].acc === 'term' && s[0][1].auto === true && s[0][1].at > 0, s[0]);
	check('файла нет — вместо названия id, имя по умолчанию', s[1]?.[1].title === 'нет такого' && s[1][1].name === 'ТЕРМИНАЛ', s[1]);
	check('убрать запись', s[2]?.[0] === 'reveal:term:d1' && s[2][1] === null, s[2]);
}

/* 2. Как будто пришло; каждый раз заново */
await click('Как будто');
check('«как будто»: событие сработало', await until(() => SugarCube.State.variables.dtRan === 1));
check('«как будто» с галочкой — ушло и телефонам', (await log()).events.join() === 'Стук Ёж', await log());
await page.waitForTimeout(700);
check('само второй раз не срабатывает', (await V('dtRan')) === 1);
await phone('стук еж');
check('пришло снова — сработало снова', await until(() => SugarCube.State.variables.dtRan === 2));
await click('Как будто от 3');
check('«как будто от №3»: и от него, и от любого; телефонам не ушло', await page.evaluate(() => SugarCube.setup.phone('event', 'личное', '3') === 1 && SugarCube.setup.phone('event', 'личное') === 1 && window.dt.events.length === 1));
await phone('дверь');
check('переход по событию', await at('Комната'));
await phone('дверь');
await page.waitForTimeout(700);
check('пришло, пока открыт другой экран, — ждёт', (await now()) === 'Комната');
await page.evaluate(() => SugarCube.Engine.play('Дом'));
await page.waitForTimeout(300);
check('вернулись — сработало', await at('Комната'));
await go('Дом');
await page.waitForTimeout(700);
check('и больше не уводит', (await now()) === 'Дом');

/* 3. Один раз за игру */
await page.evaluate(() => (window.dt.events = []));
for (const label of ['Раз', 'Раз', 'Много', 'Много']) await click(label);
check('«один раз за игру» — одно, обычное — каждый раз', (await log()).events.join() === 'один,много,много', (await log()).events);

/* 4. Список отметок */
await click('Отметить 1');
await click('Отметить 1');
check('значение на экране меняется само; одно и то же — один раз', await until(() => document.querySelector('.sg-value').textContent === '1'));
await click('Снять 1');
check('отметка снята (регистр и ё не важны)', await until(() => document.querySelector('.sg-value').textContent === '0'));
await click('Отметить 2');
await click('Отметить 1');
check('условие «отмечено не меньше 2» — событие', await until(() => SugarCube.State.variables.dtTwo === 1));
await at('Комната');
await page.waitForTimeout(600);
check('условия на экране: сколько и отмечена ли строка', /двое\s*первый/.test(await page.textContent('#passages')), await page.textContent('#passages'));

/* 5. Играет музыка */
check('музыка не играет — условие молчит', (await V('dtMus')) === 0);
await page.evaluate(() => {
	const v = SugarCube.State.variables;

	v.sgMusic = Object.assign(v.sgMusic || {}, {playing: true});
});
check('играет — сработало', await until(() => SugarCube.State.variables.dtMus === 1));
await page.evaluate(() => (SugarCube.State.variables.sgMusic.playing = false));

/* 6. После видео — экран */
await page.evaluate(() => (window.dt.events = []));
await go('Ролик');
check('видео есть — текст скрыт', await until(() => document.querySelector('.sg-video-text')?.style.display === 'none'));
check('кончилось — следующий экран', await at('Комната', 15000));
check('и событие телефонам', (await log()).events.join() === 'film-end', (await log()).events);
await go('Ролик ещё');
check('то же событие с другого экрана — второй раз не уходит, переход есть', (await at('Дом', 15000)) && (await log()).events.join() === 'film-end', (await log()).events);
await go('Ролик');
await click('Выключить');
check('выключили раньше — сразу дальше', await at('Комната'));
await page.waitForTimeout(2000);
check('конец ролика прошлого экрана никуда не уводит', (await now()) === 'Комната');
await go('Нет файла');
check('файла нет — виден текст, видео нет', await until(() => document.querySelector('.sg-video-text')?.style.display === '' && document.querySelector('#passages video')?.style.display === 'none'));
await page.waitForTimeout(5000);
check('текст держится (не меньше 8 с)', (await now()) === 'Нет файла');
check('потом — дальше и событие', (await at('Комната', 12000)) && (await log()).events.join() === 'film-end,none-end', (await log()).events);

/* 7. Сбой и «Новая игра» */
check('отметки, «один раз» и «заново» — в переменных игры (переживают сбой)', await page.evaluate(() => ['sgMarks', 'sgOnce', 'sgSeen'].every(k => typeof SugarCube.State.variables[k] === 'object')));
check('ошибок нет', !errors.length, errors);

await browser.close();
console.log(`${results.filter(Boolean).length}/${results.length} ${results.every(Boolean) ? 'ВСЁ ХОРОШО' : 'ЕСТЬ ОШИБКИ'}`);
process.exit(results.every(Boolean) ? 0 : 1);

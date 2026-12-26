// Конструктор-03 (движок 67) — проверка в Chromium деталей, которые заменили код: «Список сообщений» (приходят и пропадают сами,
// QR-код, свои и чужие строки), «есть новые сообщения», «плитка мигает, когда», «Шкала» (от события, от главы, вниз), «Бегущий
// список имён», «Слово по номеру», setup.ch(). Тексты — нейтральные (репозиторий открытый).
// Перед запуском: npx tsc -p signaly/tools/tsconfig.json
// node details2-play.mjs <история.twee (шаблон)> <папка с media> <playwright>
import {createRequire} from 'module';
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';

const [storyPath, gameDir, playwrightPath] = process.argv.slice(2);
const require = createRequire(path.resolve('package.json'));
const {chromium} = require(playwrightPath);
const here = path.dirname(new URL(import.meta.url).pathname);
const test =
	fs.readFileSync(storyPath, 'utf8').replace(/\r\n/g, '\n').replace(/(:: StoryInit[^\n]*\n)/, '$1<<set $d2n to 0>><<set $d2link to 2>>\n').replace(/\s*$/, '\n') +
	`
:: Дом {"position":"100,0","size":"100,100"}
Дом. <<if setup.messages() gt 0>>есть новые<<else>>тихо<</if>>, <<if setup.ch() gte 2>>вторая<<else>>первая<</if>>.

:: Почта {"position":"200,0","size":"100,100"}
До.<<sg-messages head "НОВЫЕ" hint "Нажмите. \\"Код\\" — на весь экран." none "Пусто.\\nЖдите." whom "КОМУ: " seconds 5>>
<<sg-message "1-А" to "Второй" code "0042" on "Сообщение Ёж" off "ушло-1">>
<<sg-message "2-Б > 1" to "Третий" code "0043" on "msg-2" off "ушло-2">>
<<sg-message "3-В" code "0044" on "msg-3">>
<</sg-messages>>

После.

:: Почта рядом {"position":"300,0","size":"100,100"}
<<sg-messages head "ТЕ ЖЕ" gap>>
<</sg-messages>>Ниже.

:: Борт {"position":"400,0","size":"100,100"}
<<sg-systems title "СИСТЕМЫ" columns 2>>
<<sg-system "Связь" var "$d2link" goto "Почта" blink "setup.ch() gte 2 and setup.messages() gt 0">>
<<sg-system "Насос" var "$d2link">>
<</sg-systems>>

:: Шкалы {"position":"500,0","size":"100,100"}
<div id="up"><<sg-scale "Готово" unit " %">>
<<sg-scale-row after "Пошло" from 3 to 60 speed 0.35>>
<<sg-scale-row chapter 3 from 60 to 96 speed 0.24>>
<</sg-scale>></div><div id="down"><<sg-scale "Запас" unit " л" max 50>>
<<sg-scale-row after "пошло" from 50 to 0 speed 2>>
<</sg-scale>></div><div id="wait"><<sg-scale "">>
<<sg-scale-row after "не бывает" from 7 to 9 speed 1>>
<</sg-scale>></div>

:: Имена {"position":"600,0","size":"100,100"}
<<sg-names columns 2 height 8 every 20>>
Первый П.

Второй В.
Третий <b>Т.
<</sg-names>>

:: Номер {"position":"700,0","size":"100,100"}
[<<sg-nth var "$d2n" none "нет">>
<<sg-nth-row "ШЛЮЗ">>
<<sg-nth-row "''НАСОС''">>
<</sg-nth>>][<<sg-nth var "$d2n">>
<<sg-nth-row "ОДИН">>
<</sg-nth>>]
`;

fs.writeFileSync(path.join(gameDir, 'details2-test.twee'), test);
execFileSync('node', [path.join(here, 'publish-twee.mjs'), path.join(gameDir, 'details2-test.twee'), path.join(gameDir, 'details2-test.html')]);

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
await page.goto('file://' + path.join(path.resolve(gameDir), 'details2-test.html'));
await page.waitForSelector('#sg-start');
await page.click('#sg-start');
await page.waitForSelector('.passage');

const until = (fn, arg, ms = 6000) => page.waitForFunction(fn, arg, {timeout: ms}).then(() => true, () => false);
const go = async name => {
	await page.evaluate(n => SugarCube.Engine.play(n), name);
	await until(n => SugarCube.State.passage === n && SugarCube.Engine.isIdle(), name);
};
const text = (sel = '#passages') => page.evaluate(s => document.querySelector(s).innerText.replace(/[^\S\n]+/g, ' ').trim(), sel);
const html = (sel = '#passages .passage') => page.evaluate(s => document.querySelector(s).innerHTML, sel);
/** Как настоящий телефон: событие пришло из сети. */
const phone = name => page.evaluate(n => {
	const v = SugarCube.State.variables;

	v.sgNet = v.sgNet || {};
	v.sgNet.got = v.sgNet.got || {};
	v.sgNet.got[`event|${n}|`] = (v.sgNet.got[`event|${n}|`] || 0) + 1;
}, name);
const chapter = (n, ago = 0) => page.evaluate(([n, ago]) => {
	SgTermNet.state = SgTermNet.state || {};
	SgTermNet.state.chapter = {at: SgTermNet.now() - ago * 60000, n};
}, [n, ago]);
/** Сдвинуть приход события в прошлое, минут. */
const ago = (name, min) => page.evaluate(([n, m]) => (SugarCube.State.variables.sgSince[n] = Date.now() - m * 60000), [name, min]);
const has = (what, sel = '#passages') => until(([s, w]) => document.querySelector(s).innerText.includes(w), [sel, what]);
const gone = what => until(w => !document.querySelector('#passages').innerText.includes(w), what);

/* 1. Список сообщений */
await go('Дом');
check('ничего не пришло: «новых нет», глава — первая', /тихо, первая/.test(await text()), await text());
await go('Почта');
check('пусто — текст «когда новых нет», с новой строки', /До\.Пусто\.\nЖдите\./.test(await text()), await text());
await phone('сообщение еж');
check('пришло — строка появилась сама (регистр и ё не важны)', await has('1-А'));
check('вид: заголовок, строки, пояснение, отбивки', (await text('.sg-messages')) === 'НОВЫЕ\n\n1-А\n\nНажмите. "Код" — на весь экран.', await text('.sg-messages'));
await phone('msg-3');
await phone('msg-2');
check('ещё два — в порядке строк', await until(() => [...document.querySelectorAll('.sg-messages a')].map(a => a.textContent).join('|') === '1-А|2-Б > 1|3-В'), await html());
await page.click('.sg-messages a:has-text("2-Б")');
check('нажали — QR-код и кому', await until(() => document.querySelector('.sg-qr-show')?.getAttribute('data-code') === '0043' && document.querySelector('.sg-qr-name').textContent === '2-Б > 1 · КОМУ: ТРЕТИЙ'));
await page.keyboard.press('Escape');
await page.click('.sg-messages a:has-text("3-В")');
check('без адресата — только номер', await until(() => document.querySelector('.sg-qr-name')?.textContent === '3-В'));
check('код закрывается сам', await until(() => !document.querySelector('.sg-qr-show'), undefined, 9000));
await phone('ушло-2');
check('прочитано — строка пропала сама', await gone('2-Б'));
await go('Почта рядом');
check('своих строк нет — те, что на другом экране', /^ТЕ ЖЕ\n\n1-А\n3-В\n\n+Ниже\.$/.test(await text()), await text());
check('пустая строка после списка', /<br><br><\/span>Ниже\./.test(await html()), await html());
await go('Дом');
check('условие «есть новые сообщения»', /есть новые, первая/.test(await text()), await text());

/* 2. Плитка мигает, когда */
await go('Борт');
await page.waitForTimeout(1500);
const slow = () => page.evaluate(() => [...document.querySelectorAll('.sg-system')].map(e => e.classList.contains('sg-system-slow')).join());
check('первая глава — не мигает', (await slow()) === 'false,false', await slow());
await chapter(2);
check('вторая глава и есть новое — мигает только своя', await until(() => [...document.querySelectorAll('.sg-system')].map(e => e.classList.contains('sg-system-slow')).join() === 'true,false'), await slow());
await phone('ушло-1');
await page.waitForTimeout(1500);
check('одно прочли, другое осталось — мигает', (await slow()) === 'true,false');
await go('Дом');
check('setup.ch() — глава центра', /есть новые, вторая/.test(await text()), await text());

/* 3. Шкала */
await go('Шкалы');
check('события не было — стоит на начале', (await text('#up')) === 'Готово: 3 %' && (await text('#wait')) === '7', [await text('#up'), await text('#wait')]);
await go('Дом');
await phone('пошло');
check('время события запомнено, хотя шкала не на экране', await until(() => SugarCube.State.variables.sgSince?.['пошло'] > Date.now() - 5000));
await ago('пошло', 20);
await go('Шкалы');
check('20 минут по 0,35 — 10 %; вниз: 50 − 40 = 10 л', (await text('#up')) === 'Готово: 10 %' && (await text('#down')) === 'Запас: 10 л', [await text('#up'), await text('#down')]);
const width = sel => page.evaluate(s => document.querySelector(`${s} .sg-scale-bar > div`).style.width, sel);
check('полоса: доля от полной', (await width('#up')) === '10%' && (await width('#down')) === '20%', [await width('#up'), await width('#down')]);
await ago('пошло', 1000);
check('меняется сама и упирается в край', await until(() => document.querySelector('#up .sg-scale-text').textContent === 'Готово: 60 %' && document.querySelector('#down .sg-scale-text').textContent === 'Запас: 0 л'));
await chapter(3, 50);
check('третья глава, 50 минут по 0,24 — вторая строка: 72 %', await has('Готово: 72 %', '#up'), await text('#up'));
await chapter(3, 5000);
check('и её край', await has('Готово: 96 %', '#up'));
check('после шкалы событие считается один раз', await page.evaluate(() => Object.keys(SugarCube.State.variables.sgSince).join() === 'пошло'));

/* 4. Бегущий список имён */
await go('Имена');
check('имена бегут по кругу, текстом, не больше 60', await until(() => document.querySelectorAll('.sg-names > div').length === 60) && (await page.evaluate(() => new Set([...document.querySelectorAll('.sg-names > div')].map(d => d.textContent)).size === 3 && !document.querySelector('.sg-names b'))));
const first = await page.evaluate(() => document.querySelector('.sg-names').firstChild.textContent);
check('новое — сверху', await until(f => document.querySelector('.sg-names').firstChild.textContent !== f, first));
check('столбцы и высота', await page.evaluate(() => { const s = document.querySelector('.sg-names').style; return s.columnCount === '2' && s.height === '8em'; }));
await go('Дом');

/* 5. Слово по номеру */
await go('Номер');
check('номера нет — «нет» или пусто', (await text()) === '[нет][]', await text());
for (const [n, want] of [[1, '[ШЛЮЗ][ОДИН]'], [2, '[НАСОС][]'], [9, '[нет][]']]) {
	await page.evaluate(n => (SugarCube.State.variables.d2n = n), n);
	check(`номер ${n} — меняется само`, await until(w => document.querySelector('#passages').innerText.trim() === w, want), await text());
}

check('время события — в переменных игры (переживает сбой)', await page.evaluate(() => typeof SugarCube.State.variables.sgSince === 'object'));
check('красных ошибок и ошибок страницы нет', !errors.length && !(await page.evaluate(() => document.querySelectorAll('.error').length)), errors);

await browser.close();
console.log(`${results.filter(Boolean).length}/${results.length} ${results.every(Boolean) ? 'ВСЁ ХОРОШО' : 'ЕСТЬ ОШИБКИ'}`);
process.exit(results.every(Boolean) ? 0 : 1);

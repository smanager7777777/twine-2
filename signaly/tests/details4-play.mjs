// Конструктор-05 (движок 69) — проверка в Chromium: «случайно» (жребий один на показ экрана), «Пульс», картинка с надписью, пока файла
// нет, объявление по команде из события, текст с безопасно записанными знаками команд. Тексты — выдуманные.
// Перед запуском: npx tsc -p signaly/tools/tsconfig.json
// node details4-play.mjs <история.twee (шаблон)> <папка с media> <playwright>
import {createRequire} from 'module';
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';

const [storyPath, gameDir, playwrightPath] = process.argv.slice(2);
const require = createRequire(path.resolve('package.json'));
const {chromium} = require(playwrightPath);
const here = path.dirname(new URL(import.meta.url).pathname);
const test =
	fs.readFileSync(storyPath, 'utf8').replace(/\r\n/g, '\n').replace(/\s*$/, '\n') +
	`
:: Дом {"position":"100,0","size":"100,100"}
Дом.

:: Вид {"position":"200,0","size":"100,100"}
<<if setup.chance(1, 3)>>ПЕРВЫЙ<<elseif setup.chance(2, 3)>>ВТОРОЙ<<elseif setup.chance(3, 3)>>ТРЕТИЙ<<else>>НИКТО<</if>>. Верно: <<= [1, 2, 3].filter(n => setup.chance(n, 3)).length>>.

:: Пульс {"position":"300,0","size":"100,100"}
<<sg-pulse>><<sg-pulse color "#00ff00" height 4 seconds 1 width 300>>

:: Знак {"position":"400,0","size":"100,100"}
<<sg-image "media/img/нет-такого.png" alt "◆">>

:: Знаки {"position":"500,0","size":"100,100"}
&lt;&lt;goto "Дом">> &#91;[Дом]] '&#39;нет'&#39; &#36;x http&#58;/&#47;a
&#42; пункт

:: Е: сбор [sg-event] {"position":"600,0","size":"100,100"}
<<sg-event stay setup.phoneNew("event", "gather")>>
<<sg-event-do>><<sg-say "Сбор">><</sg-event-do>>

:: Объявления [sg-announce] {"position":"700,0","size":"100,100"}
<<sg-announce "Сбор" manual text "ВСЕМ СОБРАТЬСЯ" view line seconds 1 done "said">>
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

/* 1. Случайно */
const seen = new Set();
let single = true;

for (let i = 0; i < 40; i++) {
	await go(i % 2 ? 'Дом' : 'Вид');
	if (i % 2 === 0) {
		const now = await text();

		seen.add(now.split('.')[0]);
		single = single && /Верно: 1\./.test(now);
	}
}
check('на одном показе верно ровно одно', single);
check('каждый раз — новый жребий, «никто» не бывает', !seen.has('НИКТО') && seen.size === 3, [...seen]);
await page.evaluate(() => (SugarCube.setup.signaly.chanceFirst = {3: 2}));
await go('Дом');
await go('Вид');
check('проба: выпал выбранный', /^ВТОРОЙ/.test(await text()), await text());

/* 2. Пульс */
await go('Пульс');
const pulse = await page.evaluate(() => [...document.querySelectorAll('.sg-pulse')].map(e => { const r = e.getBoundingClientRect(), p = getComputedStyle(e.firstChild); return {animation: p.animationName, seconds: p.animationDuration, stroke: p.stroke, w: Math.round(r.width), em: Math.round(r.height / parseFloat(getComputedStyle(e).fontSize)), wide: r.width >= e.parentElement.clientWidth * 0.95}; }));
check('пульс: во всю ширину, красный, бежит', pulse[0].wide && pulse[0].em === 14 && pulse[0].stroke === 'rgb(255, 48, 48)' && pulse[0].animation === 'sg-pulse' && pulse[0].seconds === '2.2s', pulse);
check('пульс: свои цвет, высота, скорость, ширина', pulse[1].w === 300 && pulse[1].em === 4 && pulse[1].stroke === 'rgb(0, 255, 0)' && pulse[1].seconds === '1s', pulse);

/* 3. Картинка, у которой ещё нет файла */
await go('Знак');
check('файла нет — виден знак', (await page.evaluate(() => document.querySelector('.passage img').alt)) === '◆');

/* 4. Знаки команд, набранные в поле конструктора, — просто текст */
await go('Знаки');
check('знаки команд видны как набраны', (await text()) === '<<goto "Дом">> [[Дом]] \'\'нет\'\' $x http://a\n* пункт', await text());

/* 5. Объявление из события */
await go('Дом');
for (const n of [1, 2]) {
	await phone('gather');
	check(`объявление прозвучало, раз ${n}`, await until(() => /ВСЕМ СОБРАТЬСЯ/.test(document.querySelector('.sg-say')?.textContent || '')));
	await until(() => !document.querySelector('.sg-say'), null, 15000);
}

check('красных ошибок и ошибок страницы нет', !errors.length && !(await page.evaluate(() => document.querySelectorAll('.error').length)), errors);

await browser.close();
console.log(`${results.filter(Boolean).length}/${results.length} ${results.every(Boolean) ? 'ВСЁ ХОРОШО' : 'ЕСТЬ ОШИБКИ'}`);
process.exit(results.every(Boolean) ? 0 : 1);

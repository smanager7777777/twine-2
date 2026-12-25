// Экспресс Т26, движок 59 — проверка в Chromium при 1920×1080 на двух рамках терминала, квадратной и широкой: полоса объявления
// (<<sg-announce … view line>>) не шире рамки и не закрывает кнопки, после неё экран прежний; блок <<sg-synth>> — текст и QR рядом.
// Перед запуском: npx tsc -p signaly/tools/tsconfig.json
// node say-line-play.mjs <история.twee (шаблон)> <папка с media> <playwright> [<папка снимков>]
import {createRequire} from 'module';
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';

const [storyPath, gameDir, playwrightPath, shots] = process.argv.slice(2);
const require = createRequire(path.resolve('package.json'));
const {chromium} = require(playwrightPath);
const here = path.dirname(new URL(import.meta.url).pathname);
const base = fs.readFileSync(storyPath, 'utf8').replace(/\r\n/g, '\n').replace(/\s*$/, '\n');
const say = 'Внимание экипажу. Проверка связи в отсеках начнётся через пять минут, оставайтесь на своих местах.';
const row = i => `<<link "Строка списка ${i}">><</link>>`;
const many = (n, make) => Array.from({length: n}, (_, i) => make(i + 1)).join('\n');
const passages = `
:: Объявления [sg-announce] {"position":"0,300","size":"100,100"}
<<sg-announce "Полоса" manual text "${say}" view line seconds 600>>
<<sg-announce "Отсчёт" manual text "Старт" view none seconds 1 timer 60 timertext "ДО КОНЦА">>

:: Мало {"position":"100,0","size":"100,100"}
Состояние систем: норма.
<<link "Открыть журнал">><</link>>

:: Кнопка внизу {"position":"200,0","size":"100,100"}
Текст экрана.
<div style="position: absolute; left: 0; right: 0; bottom: 0; height: 0"></div>\\
<button type="button" class="low" style="bottom: 30px; left: calc(50% - 90px); position: fixed; width: 180px">НИЗ</button>

:: Список {"position":"300,0","size":"100,100"}
${many(60, row)}

:: Текст {"position":"400,0","size":"100,100"}
${many(12, i => `Абзац ${i}. ` + 'Проверка длинного текста на экране терминала. '.repeat(6) + '\n')}
<<link "Назад">><</link>>

:: До края {"position":"500,0","size":"100,100"}
<div style="height: 880px">Пустое место.</div><<link "У нижнего края">><</link>>

:: Синтез {"position":"600,0","size":"100,100"}
Лаборатория. Запасы проверены.
<<sg-synth title "Синтез" ask "Запустить?" yes "Да" box "SAY-LINE-SYNTH" boxvar "$synth" stock "$stock" hand "doses" text "Извлечено: {x}.\\nНедостаточно для запуска. Требуется: {need}.\\nДобавьте и продолжите. Сейчас: {now}." always>>
<<link "Запасы">><</link>>
`;
// строка событий и счётчик циклов — вверху рамки: ни полоса, ни отсчёт их не закрывают
const top = `
:: Строка событий [sg-ticker] {"position":"800,0","size":"100,100"}
<<sg-ticker screen "Борт" height 48 size 22>>
<<sg-ticker-also passage "Борт список">>
<<sg-cycle var "$sayCycle" spin 0.5>>
<<sg-cycle-at 1 "01000">>
<<sg-news "Проба">><<sg-text>>Проба строки событий<</sg-news>>

:: Борт {"position":"900,0","size":"100,100"}
Главный экран.
<<link "Журнал">><</link>>

:: Борт список {"position":"1000,0","size":"100,100"}
${many(60, row)}
`;
const frames = {square: [1050, 1050], wide: [1880, 1050]};

const results = [];
const check = (name, ok, more = '') => {
	results.push(!!ok);
	console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${ok || !more ? '' : ' — ' + JSON.stringify(more)}`);
};
const browser = await chromium.launch({args: ['--autoplay-policy=no-user-gesture-required']});
const errors = [];

for (const [kind, [w, h]] of Object.entries(frames)) {
	const file = path.join(gameDir, `say-line-${kind}`);
	const css = `\n:: Рамка пробы [stylesheet] {"position":"700,0","size":"100,100"}\n:root { --sg-win-width: ${w}px; --sg-win-height: ${h}px; }\n`;

	fs.writeFileSync(file + '.twee', base + passages + top + css);
	execFileSync('node', [path.join(here, 'publish-twee.mjs'), file + '.twee', file + '.html']);

	const page = await browser.newPage({viewport: {width: 1920, height: 1080}});
	const until = (fn, arg, ms = 8000) => page.waitForFunction(fn, arg, {timeout: ms}).then(() => true, () => false);
	const go = async name => {
		await page.evaluate(n => { document.querySelector('#passages').scrollTop = 0; SugarCube.Engine.play(n); }, name);
		await page.waitForTimeout(400);
	};
	const shot = name => shots && page.screenshot({path: path.join(shots, `say-line-${kind}-${name}.png`)});
	const start = name => page.evaluate(n => { const V = SugarCube.State.variables; const s = V.sgSay || (V.sgSay = {}); (s.due || (s.due = {}))[n] = Date.now(); delete (s.done || (s.done = {}))[n]; SugarCube.setup.signaly.sayTick(); }, name);
	// место полосы, рамка до и сейчас, видимые кнопки и сколько из них под полосой
	const look = () => page.evaluate(() => {
		const box = r => ({l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom)});
		const line = document.querySelector('.sg-say-line');
		const frame = document.querySelector('#passages');
		const f = frame.getBoundingClientRect();
		const s = line && line.getBoundingClientRect();
		const seen = [...frame.querySelectorAll('a, button')].map(el => {
			const r = el.getBoundingClientRect();
			const fixed = getComputedStyle(el).position === 'fixed';
			return {name: el.textContent, l: r.left, r: r.right, t: fixed ? r.top : Math.max(r.top, f.top), b: fixed ? r.bottom : Math.min(r.bottom, f.bottom)};
		}).filter(x => x.b - x.t > 1);
		return {line: s && box(s), frame: box(f), scroll: frame.scrollTop, seen: seen.length, under: s ? seen.filter(x => Math.min(x.b, s.bottom) - Math.max(x.t, s.top) > 1 && Math.min(x.r, s.right) - Math.max(x.l, s.left) > 1).map(x => x.name) : []};
	});

	page.on('pageerror', e => errors.push(e.message));
	page.on('console', m => m.type() === 'error' && !/Failed to load resource|ERR_FILE/.test(m.text()) && errors.push(m.text()));
	await page.goto('file://' + path.resolve(file + '.html'));
	await page.waitForSelector('#sg-start');
	await page.click('#sg-start');
	await page.waitForSelector('.passage');
	await page.waitForTimeout(300);
	await page.evaluate(() => document.fullscreenElement && document.exitFullscreen());
	await page.setViewportSize({width: 1920, height: 1080});

	const fits = x => !!x.line && x.line.l >= x.frame.l && x.line.r <= x.frame.r && x.line.r - x.line.l > 0.9 * (x.frame.r - x.frame.l) && x.line.b <= 1080;

	await go('Мало');
	const clean = await look();
	check(`${kind}: рамка пробы — ${w}×${h}`, clean.frame.r - clean.frame.l === w && clean.frame.b - clean.frame.t === h, clean);
	await start('Полоса');
	await until(() => !!document.querySelector('.sg-say-line'));
	// объявление идёт 10 минут: экраны сменяются под ним
	for (const [name, id] of [['Мало', 'few'], ['Кнопка внизу', 'low'], ['Список', 'list'], ['Текст', 'text'], ['До края', 'edge'], ['Синтез', 'synth-line']]) {
		if (name !== 'Мало') await go(name);
		const x = await look();
		check(`${kind}, «${name}»: полоса по ширине рамки, кнопок под ней нет`, fits(x) && x.under.length === 0 && (x.seen > 0 || name === 'Текст'), x);
		await shot(id);
		if (name === 'До края' || name === 'Кнопка внизу') {
			check(`${kind}, «${name}»: кнопка видна целиком, рамка прежняя`, x.frame.b === clean.frame.b && x.seen === 1, x);
		}
		if (name === 'Список' || name === 'Текст') {
			check(`${kind}, «${name}»: рамка стала ниже ровно на полосу и не сдвинулась`, x.frame.t === clean.frame.t && Math.abs(x.frame.b - x.line.t) <= 1 && Math.abs(x.line.b - clean.frame.b) <= 1, x);
			await page.evaluate(() => { document.querySelector('#passages').scrollTop = 99999; });
			await page.waitForTimeout(700);
			const y = await look();
			check(`${kind}, «${name}»: прокрутили до конца — кнопки не под полосой`, y.under.length === 0 && y.seen > 0 && y.scroll > 0, y);
			await shot(id + '-end');
		}
	}
	await go('Список');
	await page.setViewportSize({width: 1700, height: 1000});
	await page.waitForTimeout(300);
	const small = await look();
	check(`${kind}: окно стало меньше — полоса на экране, кнопок под ней нет`, small.line.l >= 0 && small.line.r <= 1700 && small.line.b <= 1000 && small.under.length === 0, small);
	await page.setViewportSize({width: 1920, height: 1080});
	await page.waitForTimeout(300);

	// перезагрузка: объявление не повторяется, рамка прежняя
	await page.reload();
	await page.waitForSelector('#sg-start');
	await page.click('#sg-start');
	await page.waitForSelector('.passage');
	await page.evaluate(() => document.fullscreenElement && document.exitFullscreen());
	await page.setViewportSize({width: 1920, height: 1080});
	await go('Список');
	await page.evaluate(() => { SugarCube.setup.signaly.sayTick(); });
	const again = await look();
	check(`${kind}: без объявления рамка прежняя`, !again.line && JSON.stringify(again.frame) === JSON.stringify(clean.frame), again);

	// отсчёт сверху — тоже по рамке
	await start('Отсчёт');
	check(`${kind}: отсчёт не шире рамки`, await until(([l, r]) => { const t = document.querySelector('.sg-say-timer'); const b = t && t.getBoundingClientRect(); return !!b && Math.abs(b.left - l) <= 1 && Math.abs(b.right - r) <= 1; }, [clean.frame.l, clean.frame.r]));
	await shot('timer');
	// В5 (движок 64): экран — под отсчётом, вместе они — прежняя рамка; отсчёт кончился — рамка прежняя
	const spot = q => page.evaluate(q => { const e = document.querySelector(q); const b = e && e.getBoundingClientRect(); return b && {l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom)}; }, q);
	const under = (bar, el) => !!bar && !!el && Math.abs(bar.t - clean.frame.t) <= 1 && Math.abs(el.t - bar.b) <= 1 && Math.abs(el.b - clean.frame.b) <= 1 && el.l === clean.frame.l && el.r === clean.frame.r;
	const downs = [await spot('.sg-say-timer'), await spot('#passages')];
	check(`${kind}: экран опустился ровно под отсчёт и не вышел за рамку`, under(...downs), downs);
	await go('Кнопка внизу');
	const downs2 = [await spot('.sg-say-timer'), await spot('#passages')];
	check(`${kind}: другой экран — тоже под отсчётом`, under(...downs2), downs2);
	await page.evaluate(() => { delete SugarCube.State.variables.sgSay.timer; SugarCube.setup.signaly.sayTick(); });
	const upAgain = await spot('#passages');
	check(`${kind}: отсчёт кончился — рамка прежняя`, JSON.stringify(upAgain) === JSON.stringify({l: clean.frame.l, t: clean.frame.t, r: clean.frame.r, b: clean.frame.b}), upAgain);
	// окно поверх экрана: заливка — на всё, содержимое — в рамке
	await page.evaluate(() => SugarCube.setup.signaly.qrShow('QR-1', 'Очень длинное название того, что нужно отсканировать всем сразу и немедленно', 30));
	const inside = await page.evaluate(f => [...document.querySelectorAll('.sg-qr-show > *')].map(e => e.getBoundingClientRect()).every(b => b.left >= f.l - 1 && b.right <= f.r + 1 && b.top >= f.t - 1 && b.bottom <= f.b + 1), clean.frame);
	check(`${kind}: QR поверх экрана — внутри рамки`, inside, [await spot('.sg-qr-show svg'), await spot('.sg-qr-name')]);
	await page.evaluate(() => document.querySelectorAll('.sg-qr-show').forEach(e => e.remove()));

	// верхняя строка и цикл — вместе с полосой и с отсчётом
	const topLook = () => page.evaluate(() => {
		const at = q => { const e = document.querySelector(q); const b = e && e.getBoundingClientRect(); return b && {l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom)}; };
		return {number: document.querySelector('.sg-tk-num')?.textContent, strip: at('#sg-ticker'), cycle: at('.sg-tk-cycle'), line: at('.sg-say-line'), timer: at('.sg-say-timer')};
	});
	const apart = (a, b) => !!a && !!b && (a.b <= b.t + 1 || b.b <= a.t + 1);
	await page.evaluate(() => { SugarCube.State.variables.sayCycle = 1; });
	for (const [name, id] of [['Борт', 'top'], ['Борт список', 'top-list']]) {
		await go(name);
		await start('Полоса');
		await until(() => !!document.querySelector('.sg-say-line'));
		await until(() => document.querySelector('.sg-tk-num')?.textContent === '01000');
		await page.waitForTimeout(1500);
		const x = await topLook();
		check(`${kind}, «${name}»: строка событий и цикл на месте, полоса их не закрывает`, x.number === '01000' && !!x.cycle && apart(x.strip, x.line) && x.strip.t >= clean.frame.t && x.strip.t <= clean.frame.t + 10, x);
		await shot(id);
	}
	await start('Отсчёт');
	await page.evaluate(() => { SugarCube.State.variables.sgSay.timer = {name: 'Отсчёт', from: Date.now(), sec: 60}; SugarCube.setup.signaly.sayTick(); });
	await page.waitForTimeout(700);
	const both = await topLook();
	check(`${kind}: отсчёт — под строкой событий и циклом`, apart(both.strip, both.timer), both);
	await shot('top-timer');
	await page.evaluate(() => { delete SugarCube.State.variables.sgSay.timer; SugarCube.setup.signaly.sayTick(); });

	// синтез: текст и QR рядом, всё на экране без прокрутки
	await page.evaluate(() => { SugarCube.State.variables.stock = 4; SugarCube.State.variables.synth = 0; });
	await go('Синтез');
	await page.click('.sg-synth-line');
	await page.click('.sg-synth-yes');
	await page.waitForSelector('.sg-synth-qr svg');
	const box = await page.evaluate(() => {
		const at = q => { const r = document.querySelector(q).getBoundingClientRect(); return {l: r.left, t: r.top, r: r.right, b: r.bottom}; };
		const f = document.querySelector('#passages');
		return {text: at('.sg-synth-text'), qr: at('.sg-synth-qr svg'), go: at('.sg-synth-go'), back: at('.sg-synth-back'), all: at('.sg-synth'), scrolls: f.scrollHeight > f.clientHeight + 1};
	});
	check(`${kind}: синтез — QR справа от текста и кнопок, на одной высоте`, box.qr.l >= box.text.r && box.qr.l >= box.go.r && box.qr.l >= box.back.r && Math.abs(box.qr.t - box.text.t) < 5, box);
	check(`${kind}: синтез — ниже 40 % экрана, QR не мельче 300, экран не прокручивается`, box.all.b - box.all.t < 432 && box.qr.r - box.qr.l >= 300 && Math.abs((box.qr.r - box.qr.l) - (box.qr.b - box.qr.t)) < 2 && !box.scrolls, box);
	await shot('synth');
	await page.close();
}

check('ошибок в консоли нет', errors.length === 0, errors);
await browser.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);

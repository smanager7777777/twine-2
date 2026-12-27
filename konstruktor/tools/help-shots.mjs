// Картинки справки (КН-11): открывает собранную программу на нейтральной истории («Тест терминала» и несколько примеров), заходит в
// каждое окно и отмечает цифрами то, что описано в src/help-pages.ts. Поменялся вид окна — запустить снова и собрать программу:
//   node konstruktor/tools/build.mjs && LC_ALL=C.UTF-8 xvfb-run -a -s "-screen 0 1920x1080x24" node konstruktor/tools/help-shots.mjs [окно …]
//   … help-shots.mjs образцы — картинки образцов экранов (src/samples/<id>.webp): каждый ставится на экран и снимается, как есть.
// Код 1 — чего-то из описанного на экране нет.
import {createRequire} from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {buildTs} from './run-ts.mjs';

const require = createRequire(path.resolve('package.json'));
const {_electron: electron} = require('playwright');
const {helpPages} = require(await buildTs('../src/help-pages.ts'));
const {samples} = require(await buildTs('../src/model/samples.ts'));
const only = process.argv.slice(2);
const takeSamples = only.includes('образцы');
const out = 'konstruktor/src/help';
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'konstruktor-help-'));
const conf = path.join(home, '.config', 'Конструктор СИГНАЛЫ');
const file = path.join(home, 'Пример.twee');
const row = (name, value) => `<<app-${name}>>${JSON.stringify(value).replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]')}<</app-${name}>>\n`;
let source = fs.readFileSync('signaly/tests/test-terminal/test-terminal.twee', 'utf8').replace(/\r\n/g, '\n').replace(/\s*$/, '\n');

source = source
	.replace('<<app-chapter>>', () =>
		[
			row('dep', {acc: 'aA', fromCh: 1, fromMin: 60, gap: [60, 50], id: 'd-help', lines1: 'Хочется воды | Потерпеть', lines2: 'Очень хочется воды', lines3: 'Воды!', name: 'Жажда', res: ['r-help'], steps: [15, 10, 5]}),
			row('res', {desc: 'Стакан холодной воды.', id: 'r-help', name: 'Вода', takeText: 'Стало легче.', var: 'water'}),
			row('psy', {by: 'aA', ch: 1, id: 'p-help', steps: [{a: [{long: 'Кажется, это облако', short: 'облако'}, {long: 'Похоже на дым', short: 'дым'}], q: 'Что вы видите?'}], title: 'Пятна', who: []}),
			row('game', {id: 'g-help', kind: 'quiz', name: 'Викторина о насосах', okActions: [{name: 'pump-on', type: 'event'}], pairs: [{no: 'Два', no2: 'Три', no3: 'Четыре', ok: 'Один', q: 'Сколько насосов на станции?'}], stages: 1, title: 'ВОПРОС'})
		].join('') + '<<app-chapter>>'
	)
	.replace(/\n:: Т23 Письма/, () => `
:: Насосная {"position":"1000,3000","size":"100,100"}
<div class="t-head">НАСОСНАЯ</div><div class="t-box">Насос ''стоит''. Давление падает.

<<link "Включить насос">><<sg-net event "pump-on">><<goto "Насосная">><</link>></div>

[[Назад|Начало]]


:: Радио [sg-radio] {"position":"0,3100","size":"100,100"}
<<sg-radio-view "Приёмник" type broken>>


:: Главы [sg-chapters] {"position":"0,3000","size":"100,100"}
# Глава 1
Насосная
Начало


:: Т23 Письма`)
	.replace(/("start":\s*)"[^"]*"/, '$1"Насосная"');
source = source.replace('<<set $power to 5>>', m => `<<set $water to 0>> /* Сколько воды */\n${m}`).replace(/<<sg-shared "[^>]*>>/, m => `${m.slice(0, -2)} "water">>\n<<sg-personal "water">>`);
fs.mkdirSync(conf, {recursive: true});
fs.mkdirSync(path.join(home, 'Documents'));
fs.writeFileSync(path.join(home, '.config', 'user-dirs.dirs'), 'XDG_DOCUMENTS_DIR="$HOME/Documents"\n');
fs.writeFileSync(file, source);
fs.writeFileSync(path.join(conf, 'recent.json'), JSON.stringify([file]));
fs.mkdirSync(out, {recursive: true});

const app = await electron.launch({
	args: ['--no-sandbox', 'konstruktor/build/app/konstruktor/electron/main.js'],
	env: {...process.env, HOME: home, LC_ALL: 'C.UTF-8', XDG_CONFIG_HOME: path.join(home, '.config')}
});
const win = await app.firstWindow();

win.setDefaultTimeout(20000);
await win.setViewportSize({height: 860, width: 1500});
await win.click('.kk-recent');
await win.frameLocator('iframe[title="Экран терминала"]').locator('.passage').first().waitFor();

const nav = name => win.locator('.kk-views').getByRole('button', {exact: true, name}).click();
const top = name => win.locator('.kk-top').getByRole('button', {name}).click();
const pick = async (n = 0) => {
	const all = win.locator('.kk-body:not([hidden]) .kk-library .kk-row-item');

	await win.waitForTimeout(500);
	if (!(await all.count())) {
		// Папки свёрнуты.
		await win.locator('.kk-body:not([hidden]) .kk-library .kk-chapter-name[aria-expanded=false]').first().click();
	}
	await all.first().waitFor();
	await all.nth(Math.min(n, (await all.count()) - 1)).click();
	await win.waitForTimeout(700);
};
/** Какую строку списка открыть: где есть что показать. */
const rows = {announce: 4, codes: 3, events: 1, files: 2, items: 3, looks: 6, music: 1, news: 1, notices: 0, people: 0, rooms: 0, rules: 0, tasks: 0};
const open = {
	build: () => top('Собрать игру'),
	check: () => top('Проверка'),
	find: async () => {
		await top('Найти…');
		await win.getByTestId('find').getByLabel('Найти', {exact: true}).fill('насос');
		await win.getByTestId('find').getByLabel('Заменить на').fill('котёл');
		await win.locator('.kk-found').first().waitFor();
	},
	print: async () => {
		await top('Собрать игру');
		await win.getByTestId('build').getByRole('button', {name: 'QR-коды для печати…'}).click();
	},
	run: async () => {
		await top('Прогнать главу');
		await win.getByLabel('Скорость').selectOption('120');
		await win.getByRole('button', {name: '▶ Прогнать'}).click();
		await win.waitForFunction(() => document.querySelectorAll('.kk-run .kk-log li').length > 2 || /done|stop/.test(document.querySelector('.kk-run').dataset.phase), null, {timeout: 60000});
		await win.waitForTimeout(1500);
	},
	safe: () => nav('Экраны'),
	screens: async () => {
		await nav('Экраны');
		await win.locator('.kk-tree-row').nth(2).click();
	},
	new: async () => {
		await nav('Экраны');
		await app.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows()[0].webContents.send('k-menu', 'new'));
		await win.getByLabel('Как она называется').fill('Старый маяк');
		await win.waitForTimeout(500);
	},
	own: async () => {
		await nav('Экраны');
		for (const [row, name] of [[/^Рамка с текстом/, 'Рамка с кнопкой'], [/^Заголовок/, 'Шапка']]) {
			await win.locator('.kk-tree-row', {hasText: row}).first().click();
			await win.waitForTimeout(500);
			await win.getByRole('button', {name: 'Сохранить как свою'}).click();
			await win.getByLabel('Как назвать деталь?').fill(name);
			await win.getByRole('button', {exact: true, name: 'Готово'}).click();
			await win.waitForTimeout(500);
		}
		await win.getByRole('button', {exact: true, name: 'Добавить деталь'}).click();
		await win.locator('.kk-own').nth(1).waitFor();
	},
	samples: async () => {
		await nav('Экраны');
		await win.getByLabel('Новый экран в «Глава 1»').click();
		await win.locator('.kk-new-screen .kk-card').nth(1).click();
	},
	start: () => nav('Экраны'),
	take: () => top('Взять новое'),
	try: async () => {
		await nav('Экраны');
		await win.locator('.kk-top .kk-main').click();
		await win.locator('.kk-try .kk-phone iframe').waitFor();
		await win.waitForTimeout(5000);
	},
	whole: async () => {
		await nav('Экраны');
		await top('Вся игра');
	}
};
let bad = 0;

/** PNG → WebP нужной ширины; cut — оставить столько от высоты сверху. */
const toWebp = (png, width, cut = 1) =>
	win.evaluate(
		async ([data, width, cut]) => {
			const img = new Image();

			img.src = `data:image/png;base64,${data}`;
			await img.decode();
			const c = document.createElement('canvas');
			const high = Math.round(img.height * cut);

			c.width = width;
			c.height = Math.round((high * width) / img.width);
			const g = c.getContext('2d');

			g.imageSmoothingQuality = 'high';
			g.drawImage(img, 0, 0, img.width, high, 0, 0, c.width, c.height);
			return c.toDataURL('image/webp', 0.82).split(',')[1];
		},
		[png.toString('base64'), width, cut]
	);

if (takeSamples) {
	fs.mkdirSync('konstruktor/src/samples', {recursive: true});
	// На новой игре: у неё те же рамки и шрифт, что увидит автор.
	await open.new();
	await win.getByRole('button', {exact: true, name: 'Создать'}).click();
	await win.locator('.kk-file', {hasText: 'Старый маяк'}).waitFor();
	await win.frameLocator('iframe[title="Экран терминала"]').locator('.t-mid').waitFor();
	// Название пустого экрана становится его заголовком.
	const title = s => (s.id === 'empty' ? 'Заголовок' : `Образец ${s.id}`);

	for (const s of samples) {
		await win.getByLabel('Новый экран в «Глава 1»').click();
		await win.locator('.kk-new-screen .kk-card', {has: win.getByText(s.name, {exact: true})}).click();
		await win.getByLabel('Как назвать экран?').fill(title(s));
		await win.getByRole('button', {exact: true, name: 'Готово'}).click();
		await win.locator('.kk-title h1', {hasText: title(s)}).waitFor();
		await win.waitForTimeout(1800);

		const webp = await toWebp(await win.locator('.kk-live-screen').screenshot(), 400, 0.625);

		fs.writeFileSync(`konstruktor/src/samples/${s.id}.webp`, Buffer.from(webp, 'base64'));
		console.log(s.id, Math.round(webp.length * 0.75 / 1024), 'КБ');
	}
}
for (const p of takeSamples ? [] : helpPages.filter(x => !only.length || only.includes(x.id))) {
	if (open[p.id]) {
		await open[p.id]();
	} else {
		await nav(p.title);
		await pick(rows[p.id] ?? 0);
	}
	await win.waitForTimeout(900);
	const missed = await win.evaluate(marks => {
		const missed = [];
		const used = [];

		marks.forEach((m, i) => {
			const el = [...document.querySelectorAll(m.at)].find(x => x.getClientRects().length);

			if (!el) {
				missed.push(m.at);
				return;
			}

			const r = el.getBoundingClientRect();
			const dot = document.createElement('div');
			let x = Math.max(14, Math.min(innerWidth - 16, r.left + 4));
			const y = Math.max(14, Math.min(innerHeight - 16, r.top + 4));

			while (used.some(u => Math.hypot(u[0] - x, u[1] - y) < 28)) {
				x += 30;
			}
			used.push([x, y]);
			dot.className = 'help-mark';
			dot.textContent = i + 1;
			dot.style.cssText = `position:fixed;z-index:99999;left:${x - 13}px;top:${y - 13}px;width:26px;height:26px;border-radius:50%;background:#c62828;color:#fff;font:700 15px/26px Arial;text-align:center;box-shadow:0 0 0 2px #fff`;
			document.body.append(dot);
		});
		return missed;
	}, p.marks);

	bad += missed.length;
	missed.forEach(at => console.log(`  нет на экране «${p.title}»: ${at}`));

	const png = await win.screenshot();

	await win.evaluate(() => document.querySelectorAll('.help-mark').forEach(x => x.remove()));
	const webp = await toWebp(png, 1200);

	fs.writeFileSync(`${out}/${p.id}.webp`, Buffer.from(webp, 'base64'));
	console.log(p.id, Math.round(webp.length * 0.75 / 1024), 'КБ', bad ? `(пропусков всего: ${bad})` : '');
	if (p.id === 'try') {
		await win.getByRole('button', {name: 'Вернуться к правке'}).click();
	} else if (p.id === 'new' || p.id === 'samples') {
		await win.getByRole('button', {exact: true, name: 'Отмена'}).click();
	} else if (p.id === 'own') {
		await win.getByLabel('Закрыть каталог').click();
		await win.getByRole('button', {name: 'Понятно'}).click();
	} else if (p.id === 'whole') {
		await top('Вся игра');
	} else if (p.id === 'run') {
		await win.getByRole('button', {name: 'Закончить'}).click().catch(() => undefined);
	}
}
await app.close();
fs.rmSync(home, {force: true, recursive: true});
process.exit(bad ? 1 : 0);

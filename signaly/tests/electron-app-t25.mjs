// Проверка программы (Electron), экспресс Т25 (П68–П71 — app/05, П-163…П-166; движок 54): «Сцены» → «Планшеты», «Каскад поломок»,
// «Предмет на бейдж»; «Планшет» у сюжетного файла; ознакомительный пакет — файлом; подсказки событий; голосование в «Музыке».
// Запуск: TWEE=<шаблон> SHOT=<снимок.png> [PACKS=<папка с test-net-pack.sgpack>]
//   xvfb-run -a -s "-screen 0 1600x1000x24" node signaly/tests/electron-app-t25.mjs <playwright>
import {execFileSync} from 'child_process';
import {createRequire} from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';

const require = createRequire(path.resolve('package.json'));
const {_electron: electron} = require(process.argv[2] || 'playwright');
const {unzipSync, zipSync, strFromU8, strToU8} = require('fflate');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'signaly-t25-'));
const game = path.join(home, 'Игра СИГНАЛЫ');
const shot = name => (process.env.SHOT || path.join(home, 'shot.png')).replace('.png', `-${name}.png`);
const results = [];
const check = (name, ok, extra = '') => {
	results.push(ok);
	console.log(`${ok ? 'OK  ' : 'FAIL'} ${name} ${ok ? '' : String(extra).slice(0, 1500)}`);
};

const packs = process.env.PACKS || 'signaly/tests/.app-pack';
const packPath = path.join(packs, 'test-net-pack.sgpack');

if (!fs.existsSync(packPath)) {
	execFileSync('node', ['signaly/tools/app-pack.mjs'], {stdio: 'inherit'});
}

const source = JSON.parse(strFromU8(unzipSync(fs.readFileSync(packPath))['game.json']));
const packTasks = (source.tasks || []).length;

fs.mkdirSync(game, {recursive: true});
const twee = process.env.TWEE;

const app = await electron.launch({
	executablePath: process.env.ELECTRON_BIN || require('electron'),
	args: ['--no-sandbox', 'electron-build/main/src/electron/main-process/index.js'],
	env: {...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config')}
});
const win = await app.firstWindow();

await win.waitForLoadState('domcontentloaded');
await app.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows()[0].setBounds({x: 0, y: 0, width: 1600, height: 1000}));
await app.evaluate(({dialog}, dir) => {
	dialog.showOpenDialog = async () => ({canceled: false, filePaths: [dir]});
}, game);
win.on('dialog', d => d.accept());
await win.waitForTimeout(3000);

const btn = re => win.getByRole('button', {name: re});

check('программа — «Twine СИГНАЛЫ 2» со своими настройками', (await app.evaluate(({app}) => app.getName())) === 'Twine СИГНАЛЫ 2' &&
	(await app.evaluate(({app}) => app.getPath('userData'))).endsWith('Twine СИГНАЛЫ 2'));
await btn(/^Пропустить$/).click();
await win.getByRole('tab', {name: 'Библиотека'}).click();
await btn(/^Импорт$/).click();
await win.locator('input[type=file]').setInputFiles(twee);
await win.waitForTimeout(1000);
if (await btn(/Импортировать/).count()) await btn(/Импортировать/).last().click();
await win.waitForTimeout(1000);
await win.getByText('27,03,2025').first().click();
await win.getByRole('tab', {name: 'История'}).click();
await btn(/^Редактировать$/).first().click();
await win.waitForTimeout(1500);
await win.getByRole('tab', {name: 'История'}).click();
await btn(/^Подробности$/).click();
await win.waitForTimeout(500);
await btn(/Выбрать папку игры/).click();
await win.waitForTimeout(800);
await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').first().click();

const libDir = path.join(await app.evaluate(({app}) => app.getPath('documents')), 'Twine СИГНАЛЫ 2', 'Истории');
const storyFile = () =>
	fs
		.readFileSync(path.join(libDir, fs.readdirSync(libDir).find(f => f.startsWith('27_03_2025'))), 'utf8')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'")
		.replace(/&amp;/g, '&');
const passageText = name => (new RegExp(`<tw-passagedata[^>]*name="${name}"[^>]*>([\\s\\S]*?)</tw-passagedata>`).exec(storyFile()) || [])[1] || '';
const general = () => JSON.parse((/<<app-general>>(.*?)<<\/app-general>>/.exec(passageText('Приложение')) || [])[1] || '{}');
const chaptersOf = () => [...passageText('Приложение').matchAll(/<<app-chapter>>(.*?)<<\/app-chapter>>/g)].map(m => JSON.parse(m[1]));
const appWin = () => win.locator('.signaly-app-window').first();
const field = (label, scope = appWin()) => scope.getByLabel(label, {exact: true});
const tool = async name => {
	await win.getByRole('tab', {name: 'История'}).click();
	await win.locator('button.icon-button', {hasText: new RegExp(`^${name}$`)}).first().click();
	await win.waitForTimeout(800);
};
const save = async () => {
	await appWin().getByRole('button', {name: 'Сохранить', exact: true}).click();
	await win.waitForTimeout(2500);
};

const passageIn = (file, name) => {
	const tag = new RegExp(`<tw-passagedata[^>]*name="${name}"[^>]*>`).exec(file);

	return tag ? file.slice(tag.index + tag[0].length, file.indexOf('</tw-passagedata>', tag.index)) : '';
};
const closeDialogs = async () => {
	await win.keyboard.press('Escape');
	await win.waitForTimeout(300);
	while ((await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').count()) > 0) {
		await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').first().click({timeout: 3000}).catch(() => {});
		await win.waitForTimeout(300);
	}
};
const blockMore = title => {
	const t = passageText(`[^"]*${title}`);
	const m = /^<<app-block[^\n]*more '(\{.*?\})'/.exec(t);

	return m ? JSON.parse(m[1].replace(/\\'/g, "'").replace(/\\\\/g, '\\')) : {};
};

const taskLines = () => [...passageText('Приложение').matchAll(/<<app-task>>(.*?)<<\/app-task>>/g)].map(m => JSON.parse(m[1]));

const tasksWin = () => win.locator('.signaly-tasks-window').first();


// 1. Пакет — в историю.
await tool('Приложение');
await appWin().locator('input[type=file]').setInputFiles(packPath);
await appWin().locator('.signaly-app-pending').waitFor({timeout: 15000});
await appWin().getByRole('button', {name: 'Загрузить в историю'}).click();
await win.waitForFunction(() => document.querySelector('.signaly-app-message')?.textContent.includes('Загружено'), null, {timeout: 15000});
await win.waitForTimeout(2500);
check('пакет загружен, заданий столько же', taskLines().length === packTasks, String(taskLines().length));
await closeDialogs();

const lines = tag => [...passageText('Приложение').matchAll(new RegExp(`<<app-${tag}>>(.*?)<</app-${tag}>>`, 'g'))].map(m => JSON.parse(m[1]));
const tab = name => appWin().getByRole('tab', {name, exact: true}).click();
const press = name => appWin().getByRole('button', {name, exact: true}).click();

// 2. Планшеты: кто чинит «допросом», фразы.
const cascade0 = general().cascade?.rows?.length ?? 0;
const fixers0 = general().tablets?.fixers?.length ?? 0;

await tool('Приложение');
await tab('Сцены');
await tab('Планшеты');
await press('+ Кто чинит');
const fixer = appWin().locator('fieldset').last();
await fixer.getByLabel('Персонаж', {exact: true}).selectOption({index: 1});
await fixer.getByLabel('Как', {exact: true}).selectOption('talk');
await field('Фразы').fill('Раз\nДва\nТри');
await win.screenshot({path: shot('tablets')});

// 3. Каскад: система, подсказки событий; предмет на бейдж.
await tab('Каскад поломок');
await press('+ Система');
const system = appWin().locator('fieldset').last();
await system.getByLabel('Система: название', {exact: true}).fill('Проба системы');
await system.getByLabel('Система: событие ремонта', {exact: true}).fill('proba-fix');
await win.screenshot({path: shot('cascade')});
await tab('Предмет на бейдж');
await field('Предмет').selectOption({index: 1});
await field('Сколько минут').fill('2');
await win.screenshot({path: shot('flowers')});
await tab('Общее');
await field('Запретить снимки и запись экрана').uncheck();
await save();

const g = general();

check('планшеты: кто чинит и фразы', g.tablets?.fixers?.length === fixers0 + 1 && g.tablets.fixers.at(-1).way === 'talk' && !!g.tablets.fixers.at(-1).acc && g.tablets.phrases === 'Раз\nДва\nТри', JSON.stringify(g.tablets));
check('каскад: система с кодом и событием', g.cascade?.rows?.length === cascade0 + 1 && g.cascade.rows.at(-1).name === 'Проба системы' && g.cascade.rows.at(-1).event === 'proba-fix' && /^\d{6}$/.test(g.cascade.rows.at(-1).code), JSON.stringify(g.cascade));
check('предмет на бейдж и запрет снимков', !!g.flowers?.app && g.flowers.min === 2 && g.protect?.shots === false, JSON.stringify([g.flowers, g.protect]));

// 4. Подсказки событий: правило «когда: событие».
await tab('Сеть и события');
const hints = await appWin().locator('datalist option').evaluateAll(list => list.map(o => o.value)).catch(() => []);
check('подсказки событий — в форме правила (или правил нет)', hints.length === 0 || hints.includes('tablet-fixed'), hints.slice(0, 5).join());

// 5. Ознакомительный пакет.
await tab('Пакет');
await appWin().getByRole('button', {name: /^Собрать: №/}).first().click();
await win.waitForFunction(() => /Ознакомительный пакет:/.test(document.querySelector('.signaly-app-window')?.textContent || ''), null, {timeout: 15000}).catch(() => {});
await win.waitForTimeout(500);
const found = [];
const walk = dir => fs.readdirSync(dir, {withFileTypes: true}).forEach(e => (e.isDirectory() ? walk(path.join(dir, e.name)) : /до-игры\.sgpack$/.test(e.name) && found.push(path.join(dir, e.name))));
walk(game);
const intro = found[0] ? JSON.parse(strFromU8(unzipSync(fs.readFileSync(found[0]))['game.json'])) : {};
check('ознакомительный пакет — в папке игры, один персонаж, без кодов', found.length === 1 && !!intro.intro?.acc && intro.accounts?.length === 1 && intro.codes?.length === 0, JSON.stringify([found, Object.keys(intro)]));
await win.screenshot({path: shot('intro')});
await appWin().getByRole('button', {name: 'Закрыть', exact: true}).click();
await win.waitForTimeout(400);

// 6. Музыка: голосование.
await tool('Музыка');
const mus = win.locator('[role=dialog][aria-label="Музыка"]');
await mus.getByLabel('Голосование по окончании плейлиста: вариантов', {exact: true}).first().fill('4');
await mus.getByLabel('В каких главах', {exact: true}).fill('1, 2');
await win.screenshot({path: shot('music')});
await mus.getByRole('button', {name: 'Сохранить'}).click();
await win.waitForTimeout(2500);
check('музыка: голосование — в первой команде', /<<sg-music volume \d+ spin [\d.]+( auto)? vote 4 votech "1, 2">>/.test(passageText('Музыка')), passageText('Музыка').slice(0, 600));

await app.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);

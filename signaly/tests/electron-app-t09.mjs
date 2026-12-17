// Проверка программы (Electron), Терминал-09 (блок К6-а; Т74-22 а): окно «Задания» — задания ЗДН по «Полям для Twine»
// (app/05, П-138). Пакет с заданиями → история (строки <<app-task>>); окно «Задания»: список, новое задание, действие
// награды «Задание»; «Сохранить»; «Проверка истории» — «нечем выполнить»; «Опубликовать пакет» — задания в game.json;
// окно «Приложение» после «Сохранить» задания не теряет. Формы по полям — jest (signaly-tasks-window).
// Запуск: TWEE=<шаблон> SHOT=<снимок.png> [PACKS=<папка с test-net-pack.sgpack>]
//   xvfb-run -a -s "-screen 0 1600x1000x24" node signaly/tests/electron-app-t09.mjs <playwright>
import {execFileSync} from 'child_process';
import {createRequire} from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';

const require = createRequire(path.resolve('package.json'));
const {_electron: electron} = require(process.argv[2] || 'playwright');
const {unzipSync, zipSync, strFromU8, strToU8} = require('fflate');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'signaly-t09-'));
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

// 1. Пакет — в историю: задания — строками <<app-task>>, не в общих настройках.
await tool('Приложение');
await appWin().locator('input[type=file]').setInputFiles(packPath);
await appWin().locator('.signaly-app-pending').waitFor({timeout: 15000});
await appWin().getByRole('button', {name: 'Загрузить в историю'}).click();
await win.waitForFunction(() => document.querySelector('.signaly-app-message')?.textContent.includes('Загружено'), null, {timeout: 15000});
await win.waitForTimeout(2500);
check('пакет загружен: задания — строками <<app-task>>', packTasks >= 3 && taskLines().length === packTasks && !('tasks' in general()),
	`${packTasks} / ${taskLines().length}`);
await closeDialogs();

// 2. Окно «Задания»: список пакета, новое задание с наградой-действием «Задание».
await tool('Задания');
await tasksWin().waitFor({timeout: 10000});
check('окно «Задания»: задания пакета в списке', (await tasksWin().locator('.signaly-kinds-item').count()) === packTasks,
	await tasksWin().innerText().catch(() => ''));
await tasksWin().getByRole('button', {name: '+ Добавить', exact: true}).click();
await win.waitForTimeout(500);
await field('Название (видно игроку на плашке)', tasksWin()).fill('Т09 Новое');
await field('Кому', tasksWin()).selectOption('team');
await field('Когда открывается', tasksWin()).selectOption('event');
await field('Событие', tasksWin()).fill('т09 событие');
await field('Не позже, минут от начала главы (0 — нет)', tasksWin()).fill('30');
const firstId = source.tasks[0].id;

await tasksWin().getByRole('group', {name: 'После заданий (открывается, когда выполнены все отмеченные)'}).getByText(new RegExp(source.tasks[0].title)).click();
await field('Добавить действие телефона', tasksWin()).last().selectOption('task');
await win.waitForTimeout(500);
await field('Задание', tasksWin()).selectOption(firstId);
await field('Что сделать', tasksWin()).last().selectOption('open');
await win.screenshot({path: shot('tasks')});
await tasksWin().getByRole('button', {name: 'Сохранить', exact: true}).click();
await win.waitForTimeout(2500);
const added = taskLines().find(t => t.title === 'Т09 Новое') || {};

check('«Сохранить»: новое задание в истории со всеми полями', taskLines().length === packTasks + 1 && added.mode === 'team' && added.open === 'event' &&
	added.openEvent === 'т09 событие' && added.openMin === 30 && JSON.stringify(added.after) === JSON.stringify([firstId]) &&
	JSON.stringify(added.actions) === JSON.stringify([{type: 'task', op: 'open', task: firstId}]) && added.view === 'open' && added.chapter === 1, JSON.stringify(added));
await tasksWin().getByRole('button', {name: 'Закрыть', exact: true}).click();
await win.waitForTimeout(500);

// 3. «Проверка истории»: новое задание нечем выполнить — предупреждение.
await tool('Проверить историю');
await win.waitForFunction(() => !/Проверяю…/.test(document.querySelector('.signaly-check-window')?.textContent || 'Проверяю…'), null, {timeout: 20000});
const checkText = await win.locator('.signaly-check-window').first().innerText();

check('«Проверка»: «Задание «Т09 Новое»: его нечем выполнить»', checkText.includes('Задание «Т09 Новое»: его нечем выполнить'), checkText.slice(0, 1500));
await closeDialogs();

// 4. Окно «Приложение» — «Сохранить» (правка общих настроек) задания не теряет; «Опубликовать пакет» — задания в game.json.
await tool('Приложение');
await appWin().getByRole('tab', {name: 'Общее', exact: true}).click().catch(() => {});
await win.waitForTimeout(500);
let savedName = false;
const nameField = appWin().getByLabel('Название (видно на экране входа)', {exact: true});

if (await nameField.count()) {
	savedName = true;
	await nameField.fill('СЕТЬ Т09');
	await save();
}
check('окно «Приложение» после «Сохранить»: заданий столько же', savedName && general().title === 'СЕТЬ Т09' && taskLines().length === packTasks + 1, `${savedName} ${general().title} ${taskLines().length}`);
await appWin().getByRole('button', {name: 'Опубликовать пакет (.sgpack)'}).click();
await win.waitForTimeout(3000);
if (await appWin().getByRole('button', {name: 'Собрать всё равно'}).count()) {
	await appWin().getByRole('button', {name: 'Собрать всё равно'}).click();
}
await win.waitForFunction(() => /\.sgpack/.test(document.querySelector('.signaly-app-message')?.textContent || ''), null, {timeout: 20000});
const built = fs.readdirSync(game).filter(f => f.endsWith('.sgpack')).sort().pop();
const pack = JSON.parse(strFromU8(unzipSync(fs.readFileSync(path.join(game, built)))['game.json']));
const inPack = (pack.tasks || []).find(t => t.title === 'Т09 Новое') || {};

check('в пакете: все задания, новое — с действием «Задание»', (pack.tasks || []).length === packTasks + 1 && inPack.openEvent === 'т09 событие' &&
	(inPack.actions || [])[0]?.type === 'task', JSON.stringify(pack.tasks).slice(0, 800));
check('в пакете: действия «Задание» у кодов пакета — как были', JSON.stringify(pack.codes).split('"type":"task"').length === JSON.stringify(source.codes).split('"type":"task"').length);
await win.screenshot({path: shot('publish')});

await app.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);

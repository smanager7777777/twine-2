// Проверка программы (Electron), Терминал-10 (блок К6, часть К6-б — терминальная; «Поля для Twine» — app/05, П-140;
// Т79-5 б, Т79-7 а): окно «Задания» — карточка «Назначение и влияние» (назначающий пакета, числа влияния), список группами
// по главам, «Копировать» (копия следом, новый id, «Кто» и «после» — как у исходного), у задания «одному» — «Сколько
// назначить» и галочка «Всем участникам задания» у награды; «Сохранить» и «Опубликовать пакет» — поля в game.json.
// Запуск: TWEE=<шаблон> SHOT=<снимок.png> [PACKS=<папка с test-net-pack.sgpack>]
//   xvfb-run -a -s "-screen 0 1600x1000x24" node signaly/tests/electron-app-t10.mjs <playwright>
import {execFileSync} from 'child_process';
import {createRequire} from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';

const require = createRequire(path.resolve('package.json'));
const {_electron: electron} = require(process.argv[2] || 'playwright');
const {unzipSync, zipSync, strFromU8, strToU8} = require('fflate');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'signaly-t10-'));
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
const boss = source.taskBoss || '';

// 1. Пакет (назначающий — тестировщик) — в историю.
await tool('Приложение');
await appWin().locator('input[type=file]').setInputFiles(packPath);
await appWin().locator('.signaly-app-pending').waitFor({timeout: 15000});
await appWin().getByRole('button', {name: 'Загрузить в историю'}).click();
await win.waitForFunction(() => document.querySelector('.signaly-app-message')?.textContent.includes('Загружено'), null, {timeout: 15000});
await win.waitForTimeout(2500);
check('пакет загружен: назначающий — в общих настройках', boss && general().taskBoss === boss, `${boss} / ${general().taskBoss}`);
await closeDialogs();

// 2. Окно «Задания»: карточка, группы, копия, «Сколько назначить», «всем участникам», число влияния.
await tool('Задания');
await tasksWin().waitFor({timeout: 10000});
const heads = await tasksWin().locator('.signaly-tasks-group').allInnerTexts();
const chapters = [...new Set(source.tasks.map(t => Math.max(1, parseInt(t.chapter, 10) || 1)))];

check('Т79-5 б: заголовки глав — по одному на главу заданий', heads.length === chapters.length && heads.every(h => /^Глава \d/.test(h)), heads.join(' | '));
// Терминал-11 (Т81-1 а): карточка свёрнута в строку — раскрыть.
await tasksWin().getByRole('button', {name: /Назначение и влияние — назначает:/}).click();
check('«Назначение и влияние»: назначающий пакета выбран', (await field('Кто назначает задания «одному» (запрос с выбором кандидата)', tasksWin()).inputValue()) === boss);
const first = source.tasks[0];

await tasksWin().locator('.signaly-kinds-item', {hasText: first.title}).first().click();
await tasksWin().getByRole('button', {name: 'Копировать', exact: true}).click();
await win.waitForTimeout(500);
check('Т79-7 а: «Копировать» — открыта копия', (await field('Название (видно игроку на плашке)', tasksWin()).inputValue()) === `${first.title} (копия)`);
await field('Кому', tasksWin()).first().selectOption('one');
await field('Сколько назначить', tasksWin()).fill('2');
await field('Влияние за назначение', tasksWin()).selectOption('dispute');
await field('Добавить действие телефона', tasksWin()).last().selectOption('task');
await win.waitForTimeout(500);
await field('Всем участникам задания (иначе — только выполнившему)', tasksWin()).last().check();
await field('За задание, очков', tasksWin()).fill('3');
await win.screenshot({path: shot('tasks')});
await tasksWin().getByRole('button', {name: 'Сохранить', exact: true}).click();
await win.waitForTimeout(2500);

const lines = taskLines();
const k = lines.findIndex(t => t.title === `${first.title} (копия)`);
const copy = lines[k] || {};

check('«Сохранить»: копия — следом за исходным, новый id, «Кто» и «после» — как у исходного', k > 0 && lines[k - 1].id === first.id && copy.id !== first.id &&
	JSON.stringify(copy.who || []) === JSON.stringify(first.who || []) && JSON.stringify(copy.after || []) === JSON.stringify(first.after || []), JSON.stringify(copy));
check('«Сохранить»: «одному», назначить 2, спор, действие «всем участникам»', copy.mode === 'one' && copy.picks === 2 && copy.infKind === 'dispute' &&
	(copy.actions || []).some(a => a.type === 'task' && a.co === true), JSON.stringify(copy));
check('«Сохранить»: числа влияния — в общих настройках', general().influence?.task === 3 && general().influence?.share === 60 && general().taskBoss === boss,
	JSON.stringify(general().influence));
await tasksWin().getByRole('button', {name: 'Закрыть', exact: true}).click();
await win.waitForTimeout(500);

// 3. «Опубликовать пакет» — поля в game.json.
await tool('Приложение');
await appWin().getByRole('button', {name: 'Опубликовать пакет (.sgpack)'}).click();
await win.waitForTimeout(3000);
if (await appWin().getByRole('button', {name: 'Собрать всё равно'}).count()) {
	await appWin().getByRole('button', {name: 'Собрать всё равно'}).click();
}
await win.waitForFunction(() => /\.sgpack/.test(document.querySelector('.signaly-app-message')?.textContent || ''), null, {timeout: 20000});
const built = fs.readdirSync(game).filter(f => f.endsWith('.sgpack')).sort().pop();
const pack = JSON.parse(strFromU8(unzipSync(fs.readFileSync(path.join(game, built)))['game.json']));
const inPack = (pack.tasks || []).find(t => t.title === `${first.title} (копия)`) || {};

check('в пакете: назначающий, влияние, копия с назначением двоих', pack.taskBoss === boss && pack.influence?.task === 3 && inPack.picks === 2 &&
	inPack.infKind === 'dispute' && (pack.tasks || []).length === source.tasks.length + 1, JSON.stringify({b: pack.taskBoss, i: pack.influence, t: inPack}).slice(0, 800));
await win.screenshot({path: shot('publish')});

await app.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);

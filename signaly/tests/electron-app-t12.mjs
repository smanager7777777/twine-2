// Проверка программы (Electron), Терминал-12 (поля П52 — app/05, П-146; Т85-18…25 — twine2/05, 38; движок 41): окно «Задания» —
// «Чьё», срок «не позже» для главы, «Действует до главы», «Случайное» у награды, «Благодарность» за задание; «Строка событий» —
// сигнал и фраза; пакет — срок подставлен заданию, обратная загрузка его снимает.
// Запуск: TWEE=<шаблон> SHOT=<снимок.png> [PACKS=<папка с test-net-pack.sgpack>]
//   xvfb-run -a -s "-screen 0 1600x1000x24" node signaly/tests/electron-app-t12.mjs <playwright>
import {execFileSync} from 'child_process';
import {createRequire} from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';

const require = createRequire(path.resolve('package.json'));
const {_electron: electron} = require(process.argv[2] || 'playwright');
const {unzipSync, zipSync, strFromU8, strToU8} = require('fflate');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'signaly-t12-'));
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

// 2. Окно «Задания»: «Чьё», срок главы, «Действует до главы», «Случайное», «Благодарность» за задание.
await tool('Задания');
await tasksWin().waitFor({timeout: 10000});
const items = () => tasksWin().locator('.signaly-tasks-list .signaly-kinds-item').allInnerTexts();
const total = (await items()).length;
const person = source.accounts[0];

await field('Чьё', tasksWin()).selectOption({label: person.name});
await win.waitForTimeout(300);
const his = source.tasks.filter(t => !(t.who || []).length || t.who.includes(person.id)).length;
check('Т85-25 б: «Чьё» — задания персонажа и общие', (await items()).length === his, `${(await items()).length}, ждали ${his} из ${total}`);
await tasksWin().getByRole('button', {name: '+ Добавить', exact: true}).first().click();
await win.waitForTimeout(300);
check('добавили — видны все', (await items()).length === total + 1 && (await field('Чьё', tasksWin()).inputValue()) === '');
await field('Название (видно игроку на плашке)', tasksWin()).fill('Проверка Т12');
await field('Глава', tasksWin()).first().selectOption({index: 0});
await field('Кому', tasksWin()).first().selectOption('each');
await field('Когда открывается', tasksWin()).selectOption('manual');
await field('Действует до главы (0 — только в своей)', tasksWin()).fill('2');
await field('Особое (идеологическое): награда — ниже, у самого задания', tasksWin()).check();
await win.waitForTimeout(300);
const line = () => tasksWin().locator('.signaly-kinds-item', {hasText: 'Проверка Т12'}).innerText();
check('без срока — «!» в списке', (await line()).startsWith('!'), await line());
await tasksWin().getByRole('button', {name: /Срок «не позже» по главам/}).click();
await field('Глава 1, минут от начала (0 — нет)', tasksWin()).fill('45');
await win.waitForTimeout(300);
check('Т85-24 в: срок главы — ошибки нет, у поля — подсказка', !(await line()).startsWith('!') && (await tasksWin().innerText()).includes('берётся срок главы (в цепочке — позже): 45 мин'), await line());
const reward = tasksWin().locator('fieldset.signaly-block-row', {hasText: 'Награда — действия (выполняет телефон исполнителя один раз)'}).last();

for (let i = 0; i < 2; i++) {
	await reward.getByLabel('Добавить действие телефона', {exact: true}).last().selectOption('app');
	await win.waitForTimeout(300);
	await reward.getByLabel('Случайное: из отмеченных так действий награды выполняется одно', {exact: true}).nth(i).check();
}
await win.screenshot({path: shot('task')});
await tasksWin().getByRole('button', {name: /Особые задания: \d+, /}).click();
check('прежних наград в пакете нет — нет и в карточке', !(await tasksWin().locator('.signaly-tasks-ideo').innerText()).includes('Прежние награды') || !!(source.ideo?.first?.length || source.ideo?.restText || source.ideo?.rest?.length));
if (!(await field('Включить', tasksWin()).isChecked())) {
	await field('Включить', tasksWin()).check();
}
await field('За какое задание', tasksWin()).selectOption({label: 'гл.1 · Проверка Т12'});
await field('Текст «Благодарности»', tasksWin()).fill('Проверка текста');
check('строка карточки — за какое задание', (await tasksWin().getByRole('button', {name: /«Благодарность» — «Проверка Т12»/}).count()) === 1);
await win.screenshot({path: shot('ideo')});
await tasksWin().getByRole('button', {name: 'Сохранить', exact: true}).click();
await win.waitForTimeout(2500);

const mine = taskLines().find(t => t.title === 'Проверка Т12') || {};

check('«Сохранить»: поля задания; срок главы — в общих настройках, не в задании', mine.till === 2 && mine.openMin === 0 && mine.actions?.filter(a => a.rnd === true).length === 2 &&
	general().taskMins?.['1'] === 45 && general().ideo?.thanks?.task === mine.id, JSON.stringify({mine, i: general().ideo, m: general().taskMins}));
await tasksWin().getByRole('button', {name: 'Закрыть', exact: true}).click();
await win.waitForTimeout(500);

// 3. «Строка событий» → «С телефонов»: фраза под снимком.
await tool('Строка событий');
const strip = () => win.locator('.signaly-ticker-window').first();

await strip().getByRole('tab', {name: 'С телефонов'}).click();
check('поле «Сигнал при появлении»', (await field('Сигнал при появлении (на любом экране)', strip()).count()) === 1);
await field('Фраза под снимком', strip()).fill('Проверка фразы');
await win.waitForTimeout(3500);
await strip().getByRole('button', {name: 'Показать окно в предпросмотре'}).click();
await win.waitForTimeout(1500);
let demo = '';

for (const f of win.frames()) {
	demo = demo || (await f.evaluate(() => (document.querySelector('.sg-thanks-phrase')?.textContent || '') + (document.querySelector('.sg-thanks-close')?.disabled === false ? '|кнопка' : '')).catch(() => ''));
}
check('образец окна: фраза и кнопка (звука в образце нет)', demo === 'Проверка фразы|кнопка', demo);
await win.screenshot({path: shot('strip')});
await strip().getByRole('button', {name: 'Сохранить', exact: true}).click();
await win.waitForTimeout(2500);
check('«Сохранить»: phrase в команде', /<<sg-phones [^>]*phrase "Проверка фразы">>/.test(storyFile()));
await strip().getByRole('button', {name: 'Закрыть', exact: true}).click();
await win.waitForTimeout(500);

// 4. «Опубликовать пакет» — срок главы подставлен заданию; надписи и поля П52 — в пакете.
await tool('Приложение');
await appWin().getByRole('button', {name: 'Опубликовать пакет (.sgpack)'}).click();
await win.waitForTimeout(3000);
if (await appWin().getByRole('button', {name: 'Собрать всё равно'}).count()) {
	await appWin().getByRole('button', {name: 'Собрать всё равно'}).click();
}
await win.waitForFunction(() => /\.sgpack/.test(document.querySelector('.signaly-app-message')?.textContent || ''), null, {timeout: 20000});
const built = fs.readdirSync(game).filter(f => f.endsWith('.sgpack')).sort().pop();
const pack = JSON.parse(strFromU8(unzipSync(fs.readFileSync(path.join(game, built)))['game.json']));
const inPack = (pack.tasks || []).find(t => t.title === 'Проверка Т12') || {};

check('в пакете: срок главы — у задания, «действует до», «случайное», «Благодарность» за задание', inPack.openMin === 45 && inPack.till === 2 && inPack.actions?.every(a => a.rnd) && pack.ideo?.thanks?.task === inPack.id, JSON.stringify({t: inPack, i: pack.ideo}).slice(0, 900));

// 5. Тот же пакет — обратно в историю: срок снова только у главы.
await appWin().locator('input[type=file]').setInputFiles({name: built, mimeType: 'application/zip', buffer: fs.readFileSync(path.join(game, built))});
await appWin().locator('.signaly-app-pending').waitFor({timeout: 15000});
const diffText = await appWin().locator('.signaly-app-pending').innerText();
check('тот же пакет — без отличий от истории', diffText.includes('Пакет совпадает'), diffText);
await appWin().locator('.signaly-app-pending button.primary').click();
await win.waitForTimeout(3500);
const again = taskLines().find(t => t.title === 'Проверка Т12') || {};

check('пакет загружен обратно: у задания своего срока нет, у главы — есть', again.openMin === 0 && !('openDef' in again) && general().taskMins?.['1'] === 45, JSON.stringify(again));

await app.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);

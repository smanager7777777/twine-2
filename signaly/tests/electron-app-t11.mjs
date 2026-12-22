// Проверка программы (Electron), Терминал-11 (поля П49–П51 — app/05, П-142…П-144; ответы Т81-1…6 — twine2/05, 36; движок 40):
// окно «Задания» — свёрнутые карточки, «Найти», «!» и ошибка над формой, новые поля задания, «Особые задания»; блок «до игры»,
// «не позже» и «необязательный» у файла; «Строка событий» → «С телефонов» и образец окна; «Опубликовать пакет» — поля в game.json.
// Запуск: TWEE=<шаблон> SHOT=<снимок.png> [PACKS=<папка с test-net-pack.sgpack>]
//   xvfb-run -a -s "-screen 0 1600x1000x24" node signaly/tests/electron-app-t11.mjs <playwright>
import {execFileSync} from 'child_process';
import {createRequire} from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';

const require = createRequire(path.resolve('package.json'));
const {_electron: electron} = require(process.argv[2] || 'playwright');
const {unzipSync, zipSync, strFromU8, strToU8} = require('fflate');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'signaly-t11-'));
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

// 2. Окно «Задания».
await tool('Задания');
await tasksWin().waitFor({timeout: 10000});
check('Т81-1 а: карточки свёрнуты в строки', (await tasksWin().getByRole('button', {name: /Назначение и влияние — назначает: .+, ждать \d+ мин/}).count()) === 1 &&
	(await tasksWin().getByRole('button', {name: /Особые задания: наград за первое/}).count()) === 1 && (await tasksWin().locator('.signaly-tasks-boss').count()) === 0);
const total = await tasksWin().locator('.signaly-tasks-list .signaly-kinds-item').count();
const one = source.tasks[0];

await field('Найти (название, текст)', tasksWin()).fill(one.title.toUpperCase());
await win.waitForTimeout(300);
const found = await tasksWin().locator('.signaly-tasks-list .signaly-kinds-item').allInnerTexts();
check('Т81-3 а: «Найти» — без регистра', found.length >= 1 && found.length < total && found.some(t => t.includes(one.title)), `${found.length} из ${total}`);
await field('Найти (название, текст)', tasksWin()).fill('');
await tasksWin().getByRole('button', {name: '+ Добавить', exact: true}).first().click();
await win.waitForTimeout(300);
await field('Название (видно игроку на плашке)', tasksWin()).fill('Проверка Т11');
await field('Кому', tasksWin()).first().selectOption('each');
await field('Когда открывается', tasksWin()).selectOption('manual');
await win.waitForTimeout(400);
check('Т81-5 а: «!» в списке и ошибка над формой', (await tasksWin().locator('.signaly-kinds-item', {hasText: 'Проверка Т11'}).innerText()).startsWith('!') &&
	(await tasksWin().locator('.signaly-tasks-problems').innerText()).includes('«не позже» не задано'));
await win.screenshot({path: shot('bad')});
await field('Необязательное: не держит «конец дня»', tasksWin()).check();
await field('Особое: награды — в карточке «Особые задания» вверху окна', tasksWin()).check();
await field('При перекосе влияния — только «нижним» (видят только «нижние» из «Кто»)', tasksWin()).check();
await field('В конце главы (не выполнено)', tasksWin()).selectOption('drop');
await tasksWin().locator('.signaly-tasks-get').getByLabel('Добавить действие телефона', {exact: true}).selectOption('app');
await win.waitForTimeout(300);
check('ошибки больше нет', !(await tasksWin().locator('.signaly-kinds-item', {hasText: 'Проверка Т11'}).innerText()).startsWith('!'));
await tasksWin().getByRole('button', {name: /Особые задания: наград за первое/}).click();
const rows = await tasksWin().locator('.signaly-tasks-ideo').getByLabel('Что получит (текст)', {exact: true}).count();
await tasksWin().getByRole('button', {name: '+ Награда за первое', exact: true}).click();
await field('Что получит (текст)', tasksWin()).last().fill('Паёк');
await field('Текст за следующее (пусто — ничего)', tasksWin()).fill('Хорошо');
if (!(await field('Включить: первому, кто выполнит особое задание главы', tasksWin()).isChecked())) {
	await field('Включить: первому, кто выполнит особое задание главы', tasksWin()).check();
}
await field('Текст «Благодарности»', tasksWin()).fill('Образцовая работа');
await win.screenshot({path: shot('ideo')});
await tasksWin().getByRole('button', {name: 'Сохранить', exact: true}).click();
await win.waitForTimeout(2500);

const mine = taskLines().find(t => t.title === 'Проверка Т11') || {};

check('«Сохранить»: новые поля задания', mine.opt === true && mine.ideo === true && mine.low === true && mine.endMode === 'drop' && (mine.getActions || []).length === 1, JSON.stringify(mine));
check('«Сохранить»: особые задания — в общих настройках', general().ideo?.first?.length === rows + 1 && general().ideo.first[rows].text === 'Паёк' && general().ideo.restText === 'Хорошо' &&
	general().ideo.thanks.on === true && general().ideo.thanks.text === 'Образцовая работа', JSON.stringify(general().ideo));
await tasksWin().getByRole('button', {name: 'Закрыть', exact: true}).click();
await win.waitForTimeout(500);

// 3. «Строка событий» → «С телефонов».
await tool('Строка событий');
const strip = () => win.locator('.signaly-ticker-window').first();

await strip().getByRole('tab', {name: 'С телефонов'}).click();
await field('Слово перед номерами', strip()).fill('ОСТАЛИСЬ:');
await field('Заголовок окна', strip()).fill('СЛАВА');
await win.waitForTimeout(3500);
await strip().getByRole('button', {name: 'Показать окно в предпросмотре'}).click();
await win.waitForTimeout(1500);
const frames = win.frames();
let demo = '';

for (const f of frames) {
	demo = demo || (await f.evaluate(() => document.querySelector('.sg-thanks-title')?.textContent || '').catch(() => ''));
}
check('образец окна — в предпросмотре, со своим заголовком', demo === 'СЛАВА', demo);
await win.screenshot({path: shot('strip')});
await strip().getByRole('button', {name: 'Сохранить', exact: true}).click();
await win.waitForTimeout(2500);
check('«Сохранить»: команда sg-phones, движок 40', /<<sg-phones wait "ОСТАЛИСЬ:" title "СЛАВА">>/.test(storyFile()) && storyFile().includes('Версия движка: 40'));
await strip().getByRole('button', {name: 'Закрыть', exact: true}).click();
await win.waitForTimeout(500);

// 4. «Опубликовать пакет» — поля в game.json.
await tool('Приложение');
await appWin().getByRole('button', {name: 'Опубликовать пакет (.sgpack)'}).click();
await win.waitForTimeout(3000);
if (await appWin().getByRole('button', {name: 'Собрать всё равно'}).count()) {
	await appWin().getByRole('button', {name: 'Собрать всё равно'}).click();
}
await win.waitForFunction(() => /\.sgpack/.test(document.querySelector('.signaly-app-message')?.textContent || ''), null, {timeout: 20000});
const built = fs.readdirSync(game).filter(f => f.endsWith('.sgpack')).sort().pop();
const pack = JSON.parse(strFromU8(unzipSync(fs.readFileSync(path.join(game, built)))['game.json']));
const inPack = (pack.tasks || []).find(t => t.title === 'Проверка Т11') || {};
const zero = source.blocks.filter(b => b.chapter === 0).length;

check('в пакете: поля задания и особые задания', inPack.opt === true && inPack.ideo === true && inPack.endMode === 'drop' && pack.ideo?.thanks?.text === 'Образцовая работа', JSON.stringify({t: inPack, i: pack.ideo}).slice(0, 900));
check(`в пакете: блоки «до игры» остались главой 0 (${zero})`, pack.blocks.filter(b => b.chapter === 0).length === zero);

await app.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);

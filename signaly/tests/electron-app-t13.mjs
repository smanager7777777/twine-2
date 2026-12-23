// Проверка программы (Electron), Терминал-13 (К4-а — app/05, П-133; Т87-1…6 «как рекомендовано»; движок 42): «Где вводится» — три
// основных предмета ИНВ; иконки предметов и приборов; сроки глав для заданий и файлов, цепочка; снимок «Благодарности».
// Запуск: TWEE=<шаблон> SHOT=<снимок.png> [PACKS=<папка с test-net-pack.sgpack>]
//   xvfb-run -a -s "-screen 0 1600x1000x24" node signaly/tests/electron-app-t13.mjs <playwright>
import {execFileSync} from 'child_process';
import {createRequire} from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';

const require = createRequire(path.resolve('package.json'));
const {_electron: electron} = require(process.argv[2] || 'playwright');
const {unzipSync, zipSync, strFromU8, strToU8} = require('fflate');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'signaly-t13-'));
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

const phoneOf = code => {
	const m = new RegExp(`<<sg-entry "${code}"[^>]*>>[\\s\\S]*?<<sg-phone>>(.*)`).exec(passageText('Коды'));

	return m ? JSON.parse(m[1]) : {};
};

// 2. Форма кода: «Где вводится» — КОД, три основных предмета ИНВ и приборы (К4-а; app/05, П-133).
await tool('Коды');
const codesWin = win.locator('.signaly-sounds-window');

await codesWin.getByRole('button', {name: 'Добавить код'}).click();
await field('Код', codesWin).first().fill('QR-T13');
await field('Где срабатывает код', codesWin).selectOption({label: 'на телефонах (приложение)'});
if (await codesWin.getByRole('tab', {name: 'На телефоне'}).count()) await codesWin.getByRole('tab', {name: 'На телефоне'}).click();
const where = field('Где вводится', codesWin).first();
const options = await where.locator('option').allInnerTexts();

check('«Где вводится»: КОД, три предмета, приборы пакета', options[0].startsWith('КОД') && options.slice(1, 4).join('|') === 'только предмет «Осмотреть»|только предмет «Использовать»|только предмет «Особое»' &&
	options.length === 4 + source.apps.length, options.join(' | '));
await where.selectOption({label: 'только предмет «Осмотреть»'});
await win.waitForTimeout(300);
check('выбран предмет — подсказка про камеру, фразы голосом нет', (await codesWin.innerText()).includes('Только камерой этого предмета ИНВ') && !(await codesWin.innerText()).includes('Фраза голосом'));
await win.screenshot({path: shot('code')});
await codesWin.getByRole('button', {name: 'Сохранить', exact: true}).click();
await win.waitForTimeout(2500);
check('«Сохранить»: app: look', phoneOf('QR-T13').app === 'look', JSON.stringify(phoneOf('QR-T13')));
await codesWin.getByRole('button', {name: 'Закрыть', exact: true}).click();
await win.waitForTimeout(500);

// 3. «Приложение» → «Меню»: иконки предметов ИНВ и приборов.
const icon = k => appWin().locator(`.signaly-app-icon[data-icon="${k}"]`);
const pressed = async k => (await icon(k).locator('.signaly-app-icon-grid button').evaluateAll(bs => bs.map(b => (b.getAttribute('aria-pressed') === 'true' ? '1' : '0')).join('')));
const dev = source.apps[0];

await tool('Приложение');
await appWin().getByRole('tab', {name: 'Меню', exact: true}).click();
await win.waitForTimeout(400);
const keys = await appWin().locator('.signaly-app-icon').evaluateAll(xs => xs.map(x => x.dataset.icon));

check('иконки: предметы ИНВ и свой квадрат у каждого прибора; «СКАНЕРА» нет', ['look', 'use', 'spec', 'photo', 'apps', 'tab', 'cfg', ...source.apps.map(a => `app-${a.id}`)].every(k => keys.includes(k)) && !keys.includes('scan'), keys.join());
check('у прибора без своей — общая иконка приборов', (await pressed(`app-${dev.id}`)) === (await pressed('apps')) && (await icon(`app-${dev.id}`).locator('legend').innerText()).includes(dev.name));
await icon(`app-${dev.id}`).getByLabel('Скопировать иконку', {exact: true}).selectOption({label: 'ОСОБОЕ'});
await win.waitForTimeout(200);
await icon('look').getByRole('button', {name: 'Инвертировать'}).click();
await icon(`app-${dev.id}`).scrollIntoViewIfNeeded();
await win.screenshot({path: shot('icons')});
await save();
const icons = general().menuIcons || {};

check('«Сохранить»: menuIcons — look и app-<id>', Array.isArray(icons.look) && icons[`app-${dev.id}`]?.join('') === (await pressed('spec')), JSON.stringify(icons).slice(0, 400));
await appWin().getByRole('button', {name: 'Закрыть', exact: true}).first().click();
await win.waitForTimeout(500);

// 4. «Задания»: сроки глав для заданий и для файлов, цепочка.
await tool('Задания');
await tasksWin().waitFor({timeout: 10000});
const card = tasksWin().getByRole('button', {name: /Срок «не позже» по главам/});

check('пакет без сроков — сроков нет: игра не меняется от загрузки', (await card.innerText()).includes('задания нет; файлы нет'), await card.innerText());
await card.click();
await tasksWin().getByRole('button', {name: 'Поставить обычные сроки', exact: true}).click();
await win.waitForTimeout(300);
check('«Поставить обычные сроки»: 150, 105 и 120, 75', (await card.innerText()).includes('гл.1 — 150 мин, гл.2 — 105 мин') && (await card.innerText()).includes('гл.1 — 120 мин, гл.2 — 75 мин'), await card.innerText());
await field('Глава 1, минут от начала (0 — нет)', tasksWin()).fill('45');
await field('Файлы главы 1, минут от начала (0 — нет)', tasksWin()).fill('30');
for (const [name, after] of [['Цепь 1', ''], ['Цепь 2', 'Цепь 1']]) {
	await tasksWin().getByRole('button', {name: '+ Добавить', exact: true}).first().click();
	await win.waitForTimeout(300);
	await field('Название (видно игроку на плашке)', tasksWin()).fill(name);
	await field('Глава', tasksWin()).first().selectOption({index: 0});
	await field('Кому', tasksWin()).first().selectOption('each');
	if (after) {
		await tasksWin().getByLabel(new RegExp(`${after}$`)).first().check();
	} else {
		await field('Когда открывается', tasksWin()).selectOption('manual');
	}
	await win.waitForTimeout(300);
}
check('подсказка у второго в цепочке — на 15 минут позже', (await tasksWin().innerText()).includes('берётся срок главы (в цепочке — позже): 60 мин'));
await win.screenshot({path: shot('mins')});
await tasksWin().getByRole('button', {name: 'Сохранить', exact: true}).click();
await win.waitForTimeout(2500);
check('«Сохранить»: сроки заданий и файлов — в общих настройках', general().taskMins?.['1'] === 45 && general().fileMins?.['1'] === 30 && general().fileMins?.['2'] === 75, JSON.stringify([general().taskMins, general().fileMins]));
await tasksWin().getByRole('button', {name: 'Закрыть', exact: true}).click();
await win.waitForTimeout(500);

// 5. «Строка событий» → «С телефонов»: снимок и «открыть через».
await tool('Строка событий');
const strip = () => win.locator('.signaly-ticker-window').first();

await strip().getByRole('tab', {name: 'С телефонов'}).click();
check('снимок по умолчанию — чёрно-белый; «открыть через» — 60 с', (await field('Снимок', strip()).inputValue()) === 'mono' && (await strip().getByLabel(/^Глава сменилась, а окно не открыли/).last().inputValue()) === '60');
await field('Снимок', strip()).selectOption('color');
await strip().getByRole('button', {name: 'Сохранить', exact: true}).click();
await win.waitForTimeout(2500);
check('«Сохранить»: photo color, late по умолчанию не пишется', /<<sg-phones [^>]*photo color/.test(storyFile()) && !/<<sg-phones [^>]*late /.test(storyFile()));
await strip().getByRole('button', {name: 'Закрыть', exact: true}).click();
await win.waitForTimeout(500);

// 6. «Опубликовать пакет»: предмет, иконки, сроки цепочки.
await tool('Приложение');
await appWin().getByRole('button', {name: 'Опубликовать пакет (.sgpack)'}).click();
await win.waitForTimeout(3000);
if (await appWin().getByRole('button', {name: 'Собрать всё равно'}).count()) {
	await appWin().getByRole('button', {name: 'Собрать всё равно'}).click();
}
await win.waitForFunction(() => /\.sgpack/.test(document.querySelector('.signaly-app-message')?.textContent || ''), null, {timeout: 20000});
const built = fs.readdirSync(game).filter(f => f.endsWith('.sgpack')).sort().pop();
const pack = JSON.parse(strFromU8(unzipSync(fs.readFileSync(path.join(game, built)))['game.json']));
const minOf = t => pack.tasks.find(x => x.title === t)?.openMin;

check('в пакете: код у «осмотреть», иконки, сроки 45 и 60', pack.codes.some(c => c.code === 'QR-T13' && c.app === 'look') && !!pack.menuIcons?.look && !!pack.menuIcons?.[`app-${dev.id}`] && minOf('Цепь 1') === 45 && minOf('Цепь 2') === 60,
	JSON.stringify([minOf('Цепь 1'), minOf('Цепь 2'), Object.keys(pack.menuIcons || {})]));
check('после публикации: в истории — новый номер версии, подставленных сроков у заданий нет', general().version === pack.version && taskLines().every(t => !('openDef' in t)) && taskLines().find(t => t.title === 'Цепь 2')?.openMin === 0, String(general().version));
await appWin().locator('input[type=file]').setInputFiles({name: built, mimeType: 'application/zip', buffer: fs.readFileSync(path.join(game, built))});
await appWin().locator('.signaly-app-pending').waitFor({timeout: 15000});
const diffText = await appWin().locator('.signaly-app-pending').innerText();

check('тот же пакет — без отличий от истории', diffText.includes('Пакет совпадает'), diffText);

await app.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);

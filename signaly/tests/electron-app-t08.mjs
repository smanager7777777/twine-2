// Проверка программы (Electron), Терминал-08 (06, 860 — меняет 838; 836): у сюжетного файла — «Раздел» (docSec) и «Имя на
// экранах» (showName): пакет → история → пакет; форма «Блок приложения» пишет оба поля; блок экрана «Раскрытие» в
// предпросмотре — по разделам (порядок 860), с именами на экранах, без персонажей; «Проверка» — файлы без имени одной строкой.
// Формы по полям — jest (signaly-app-t08-form). Пакет — test-net-pack.sgpack последнего релиза signaly-app (app-pack.mjs).
// Запуск: TWEE=<шаблон> SHOT=<снимок.png> [PACKS=<папка с test-net-pack.sgpack>]
//   xvfb-run -a -s "-screen 0 1600x1000x24" node signaly/tests/electron-app-t08.mjs <playwright>
import {execFileSync} from 'child_process';
import {createRequire} from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';

const require = createRequire(path.resolve('package.json'));
const {_electron: electron} = require(process.argv[2] || 'playwright');
const {unzipSync, zipSync, strFromU8, strToU8} = require('fflate');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'signaly-t08-'));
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

// Пакет: у первого сюжетного файла — свой раздел и имя; остальные — по умолчанию.
const zip0 = unzipSync(fs.readFileSync(packPath));
const source = JSON.parse(strFromU8(zip0['game.json']));
const stories = source.blocks.filter(b => b.story && !b.mOf && !(b.garble > 1));
const mFile = source.blocks.find(b => b.story && b.mOf);

stories[0].docSec = 'Найденное';
stories[0].showName = '+1 год. Т08 Первый';
zip0['game.json'] = strToU8(JSON.stringify(source));
const packT08 = zipSync(zip0);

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

// 1. Пакет — в историю: поля в слове more блока.
await tool('Приложение');
await appWin().locator('input[type=file]').setInputFiles({name: 'СЕТЬ-Т08.sgpack', mimeType: 'application/zip', buffer: Buffer.from(packT08)});
await appWin().locator('.signaly-app-pending').waitFor({timeout: 15000});
await appWin().getByRole('button', {name: 'Загрузить в историю'}).click();
await win.waitForFunction(() => document.querySelector('.signaly-app-message')?.textContent.includes('Загружено'), null, {timeout: 15000});
await win.waitForTimeout(2500);
check('пакет загружен, движок 39', passageText('Приложение').includes('<<app-general>>') && storyFile().includes('Версия движка: 39'));
check('в истории: раздел и имя первого файла', blockMore(stories[0].title).docSec === 'Найденное' && blockMore(stories[0].title).showName === '+1 год. Т08 Первый',
	JSON.stringify(blockMore(stories[0].title)));
await closeDialogs();

// 2. Форма «Блок приложения» у второго файла: «Раздел» — «Плакаты», «Имя на экранах».
const second = stories[1].title;
const card = win.locator('.passage-card').filter({has: win.locator('h2', {hasText: new RegExp(`${second}$`)})}).first();

await card.dblclick();
await win.waitForSelector('.signaly-format-toolbar');
await win.waitForTimeout(800);
await win.evaluate(() => {
	const cm = document.querySelector('.passage-edit-contents .CodeMirror').CodeMirror;

	cm.focus();
	cm.setCursor({line: 1, ch: 0});
});
await win.locator('.signaly-format-toolbar').getByRole('button', {name: 'Блок приложения'}).click();
await win.waitForTimeout(800);
const panel = () => win.locator('.signaly-block-panel');

check('форма: «Раздел» — по умолчанию «Архив»', (await panel().getByLabel('Раздел', {exact: true}).inputValue()) === '' &&
	(await panel().getByLabel('Раздел', {exact: true}).locator('option').first().textContent()) === 'По умолчанию — «Архив»', await panel().innerText().catch(() => ''));
await panel().getByLabel('Раздел', {exact: true}).selectOption('Плакаты');
await win.waitForTimeout(1200);
await panel().getByLabel('Имя на экранах', {exact: true}).fill('−2 недели. Т08 Второй');
await win.waitForTimeout(1500);
await win.screenshot({path: shot('form')});
await panel().getByRole('button', {name: 'Готово'}).click().catch(() => {});
await win.waitForTimeout(2000);
await closeDialogs();
check('форма записала раздел и имя', blockMore(second).docSec === 'Плакаты' && blockMore(second).showName === '−2 недели. Т08 Второй', JSON.stringify(blockMore(second)));

// 3. «Опубликовать пакет»: поля в пакете.
await tool('Приложение');
await appWin().getByRole('button', {name: 'Опубликовать пакет (.sgpack)'}).click();
await win.waitForTimeout(3000);
let warnText = '';

if (await appWin().getByRole('button', {name: 'Собрать всё равно'}).count()) {
	warnText = await appWin().locator('.signaly-app-publish').innerText();
	await appWin().getByRole('button', {name: 'Собрать всё равно'}).click();
}
await win.waitForFunction(() => /\.sgpack/.test(document.querySelector('.signaly-app-message')?.textContent || ''), null, {timeout: 20000});
const built = fs.readdirSync(game).filter(f => f.endsWith('.sgpack')).sort().pop();
const pack = JSON.parse(strFromU8(unzipSync(fs.readFileSync(path.join(game, built)))['game.json']));
const byId = id => pack.blocks.find(b => b.id === id) || {};

check('в пакете: раздел и имя у обоих файлов', byId(stories[0].id).docSec === 'Найденное' && byId(stories[1].id).showName === '−2 недели. Т08 Второй' &&
	byId(stories[1].id).docSec === 'Плакаты', JSON.stringify(pack.blocks.map(b => [b.id, b.docSec, b.showName])));
const message = warnText + (await appWin().locator('.signaly-app-message').innerText());

await closeDialogs();
await tool('Проверить историю');
await win.waitForFunction(() => !/Проверяю…/.test(document.querySelector('.signaly-check-window')?.textContent || 'Проверяю…'), null, {timeout: 20000});
const checkText = await win.locator('.signaly-check-window').first().innerText();

check('«Проверка»: файлы без имени на экранах — одной строкой', (checkText.match(/Сюжетные файлы без «Имени на экранах»: \d+/g) || []).length === 1,
	checkText.slice(0, 1500) + ' | ' + message.slice(0, 300));
await closeDialogs();

// 4. Блок экрана «Раскрытие» в предпросмотре: разделы по порядку 860, имена, без персонажей.
await win.locator('.passage-card').filter({has: win.locator('h2', {hasText: /^Admin$/})}).dblclick();
await win.waitForTimeout(800);
await win.evaluate(() => {
	const cm = document.querySelector('.passage-edit-contents .CodeMirror').CodeMirror;

	cm.setValue(cm.getValue() + '\n<<sg-published headings>>\n');
});
await win.waitForTimeout(1500);
await win.getByRole('button', {name: 'Предпросмотр'}).click();
await win.waitForTimeout(3000);
const frame = win.frameLocator('.signaly-passage-preview iframe');
const heads = await frame.locator('.sg-published .sg-art-heading').allTextContents();
const names = await frame.locator('.sg-published .sg-published-item').allTextContents();
const order = ['Земуслуги', 'Новости', 'Плакаты', 'Видео', 'Архив', 'Записи экипажа', 'Световолновая связь', 'Найденное', 'Мусоросжигатель'];

check('предпросмотр: разделы — по порядку 860, «Плакаты» и «Найденное» есть', heads.includes('Плакаты') && heads.includes('Найденное') &&
	heads.every((h, i) => i === 0 || order.indexOf(heads[i - 1]) < order.indexOf(h)), JSON.stringify(heads));
check('предпросмотр: имена на экранах; «М» — в «Записях экипажа»', names.includes('−2 недели. Т08 Второй') && names.includes('+1 год. Т08 Первый') &&
	(!mFile || heads.includes('Записи экипажа')), JSON.stringify(names));
check('предпросмотр: без номеров персонажей', !(await frame.locator('.sg-published').innerText()).includes('№'));
await frame.locator('.sg-published-item a', {hasText: '−2 недели. Т08 Второй'}).click();
await win.waitForTimeout(800);
check('окно файла — заголовок — имя на экранах', (await frame.locator('#ui-dialog-title').textContent()) === '−2 недели. Т08 Второй');
await win.screenshot({path: shot('preview')});

await app.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);

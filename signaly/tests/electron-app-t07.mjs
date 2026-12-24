// Проверка программы (Electron), Терминал-07: (1) поля П45 приложения (app/05, П-131) и 06, 833 проходят пакет → история →
// пакет: отметка публикации сюжетного файла (pub: now / no; «М» — без отметки), «объявление цикла» и «редакция того же»
// у блока и события; «Раскрытие» во вкладке «Сюжетные файлы» (revealMin, revealTitle, revealHint) — в пакете;
// (2) блок экрана «Раскрытие» (<<sg-published>>; К11, движок 38): пункт меню «Добавить блок» (21 пункт виден), форма,
// предпросмотр — образец из сюжетных файлов (без снятой отметки). Формы по полям — jest (signaly-app-t07-form).
// Пакет — test-net-pack.sgpack последнего релиза signaly-app (node signaly/tools/app-pack.mjs; ответ Ф-13 б).
// Запуск: TWEE=<шаблон> SHOT=<снимок.png> [PACKS=<папка с test-net-pack.sgpack>]
//   xvfb-run -a -s "-screen 0 1600x1000x24" node signaly/tests/electron-app-t07.mjs <playwright>
import {execFileSync} from 'child_process';
import {createRequire} from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';

const require = createRequire(path.resolve('package.json'));
const {_electron: electron} = require(process.argv[2] || 'playwright');
const {unzipSync, zipSync, strFromU8, strToU8} = require('fflate');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'signaly-t07-'));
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

// Пакет с новыми полями: «ОпубСраз» у первого сюжетного файла, снятая отметка — у второго, «М» — без отметки;
// «объявление цикла» и «редакция того же» — у обычного блока и у события.
const zip0 = unzipSync(fs.readFileSync(packPath));
const source = JSON.parse(strFromU8(zip0['game.json']));
const stories = source.blocks.filter(b => b.story && !b.mOf);
const plain = source.blocks.filter(b => !b.story);

stories[0].pub = 'now';
stories[1].pub = 'no';
plain[0].cycle = true;
plain[1].revOf = plain[0].id;
source.notices[0].cycle = true;
source.notices[1].revOf = plain[0].id;
zip0['game.json'] = strToU8(JSON.stringify(source));
const packT07 = zipSync(zip0);
// Терминал-08: искажённые (836: garble — до главы N) в предпросмотре (глава 1) не видны.
const demo = source.blocks.filter(b => b.story && (b.mOf || b.pub !== 'no') && !(b.garble > 1)).map(b => b.title).sort();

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

// 1. Пакет — в историю: поля в слове more блока и в событиях.
await tool('Приложение');
await appWin().locator('input[type=file]').setInputFiles({name: 'СЕТЬ-Т07.sgpack', mimeType: 'application/zip', buffer: Buffer.from(packT07)});
await appWin().locator('.signaly-app-pending').waitFor({timeout: 15000});
await appWin().getByRole('button', {name: 'Загрузить в историю'}).click();
await win.waitForFunction(() => document.querySelector('.signaly-app-message')?.textContent.includes('Загружено'), null, {timeout: 15000});
await win.waitForTimeout(2500);
check('пакет загружен, движок 61', passageText('Приложение').includes('<<app-general>>') && storyFile().includes('Версия движка: 61'));
check('в истории: «ОпубСраз», снятая отметка, «объявление цикла», «редакция того же»',
	blockMore(stories[0].title).pub === 'now' && blockMore(stories[1].title).pub === 'no' && blockMore(plain[0].title).cycle === true &&
	blockMore(plain[1].title).revOf === plain[0].id,
	JSON.stringify([blockMore(stories[0].title), blockMore(stories[1].title), blockMore(plain[0].title), blockMore(plain[1].title)]));

// 2. «Сюжетные файлы» → «Раскрытие».
await appWin().getByRole('tab', {name: 'Сюжетные файлы'}).click();
await win.waitForTimeout(400);
check('«Раскрытие»: значения по умолчанию', (await field('Можно раскрыть через, мин').inputValue()) === '15' && (await field('Заголовок подсказки').inputValue()) === 'СИСТЕМА',
	await appWin().innerText());
await field('Можно раскрыть через, мин').fill('20');
await field('Заголовок подсказки').fill('ЗАГОЛОВОК Т07');
await field('Текст подсказки').fill('Текст Т07');
await win.screenshot({path: shot('story')});
await save();

// 3. «Опубликовать пакет»: всё на месте.
await appWin().getByRole('button', {name: 'Опубликовать пакет (.sgpack)'}).click();
await win.waitForTimeout(3000);
if (await appWin().getByRole('button', {name: 'Собрать всё равно'}).count()) {
	console.log('проверка: ' + (await appWin().locator('.signaly-app-publish').innerText()).slice(0, 600));
	await appWin().getByRole('button', {name: 'Собрать всё равно'}).click();
}
await win.waitForFunction(() => /\.sgpack/.test(document.querySelector('.signaly-app-message')?.textContent || ''), null, {timeout: 20000});
const built = fs.readdirSync(game).filter(f => f.endsWith('.sgpack')).sort().pop();
const pack = JSON.parse(strFromU8(unzipSync(fs.readFileSync(path.join(game, built)))['game.json']));
const byId = id => pack.blocks.find(b => b.id === id) || {};

check('в пакете: «Раскрытие» — 20 мин, свой заголовок и текст', pack.story.revealMin === 20 && pack.story.revealTitle === 'ЗАГОЛОВОК Т07' && pack.story.revealHint === 'Текст Т07',
	JSON.stringify(pack.story));
check('в пакете: pub у сюжетных файлов, у «М» — нет', byId(stories[0].id).pub === 'now' && byId(stories[1].id).pub === 'no' &&
	pack.blocks.filter(b => b.mOf).every(b => !('pub' in b)), JSON.stringify(pack.blocks.map(b => [b.id, b.pub])));
check('в пакете: cycle и revOf у блоков и событий', byId(plain[0].id).cycle === true && byId(plain[1].id).revOf === plain[0].id &&
	pack.notices[0].cycle === true && pack.notices[1].revOf === plain[0].id, JSON.stringify(pack.notices.slice(0, 2)));
await closeDialogs();

// 4. Блок экрана «Раскрытие»: меню, форма, предпросмотр.
const openPassage = async name => {
	await closeDialogs();
	await win.locator('.passage-card').filter({has: win.locator('h2', {hasText: new RegExp(`^${name}$`)})}).dblclick();
	await win.waitForTimeout(800);
};
const panel = () => win.locator('.signaly-block-panel');

await openPassage('Admin');
await win.evaluate(() => {
	const cm = document.querySelector('.CodeMirror').CodeMirror;

	cm.setValue(cm.getValue() + '\n');
	cm.setCursor(cm.posFromIndex(cm.getValue().length));
	cm.focus();
});
await win.waitForTimeout(1500);
await win.locator('.signaly-format-toolbar').getByRole('button', {name: /Добавить блок/}).click();
await win.waitForTimeout(500);
const items = win.locator('.menu-button-menu button');
const visible = await items.evaluateAll(list => list.map(el => {
	const r = el.getBoundingClientRect();
	const at = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);

	return r.top >= 0 && r.bottom <= innerHeight && !!at && el.contains(at);
}));

await win.screenshot({path: shot('menu')});
check('меню «Добавить блок»: 30 пунктов, все видны и нажимаются', visible.length === 30 && visible.every(Boolean), JSON.stringify(visible));
await win.locator('.menu-button-menu').getByText('Раскрытие (опубликованные файлы)', {exact: true}).click();   // Терминал-08: не по персонажам (860)
await win.waitForTimeout(1800);
check('блок вставлен', passageText('Admin').includes('<<sg-published columns 1 headings>>'), passageText('Admin').slice(-300));
check('форма блока открыта', (await panel().getByText('Раскрытие', {exact: true}).count()) >= 1 && (await panel().getByLabel('Все разделы', {exact: true}).isChecked()),
	await panel().innerText().catch(() => ''));
await win.evaluate(() => document.activeElement.blur());
await panel().getByLabel('Записи и видео играют, когда', {exact: true}).fill('$t07 is true');
await win.waitForTimeout(1500);
check('условие записей записано', passageText('Admin').includes('<<sg-published audio "$t07 is true" columns 1 headings>>'), passageText('Admin').slice(-300));
await win.screenshot({path: shot('form')});
await closeDialogs();
await openPassage('Admin');
await win.getByRole('button', {name: 'Предпросмотр'}).click();
await win.waitForTimeout(3000);
const frame = win.frameLocator('.signaly-passage-preview iframe');
const shown = (await frame.locator('.sg-published-item').allTextContents()).sort();

check('предпросмотр: образец — сюжетные файлы без снятой отметки', JSON.stringify(shown) === JSON.stringify(demo), JSON.stringify({shown, demo}));
await frame.locator('.sg-published-item a').first().click();
await win.waitForTimeout(800);
check('предпросмотр: окно файла с текстом', (await frame.locator('#ui-dialog-body .sg-published-text').count()) > 0, await frame.locator('#ui-dialog-body').innerText().catch(() => ''));
await win.screenshot({path: shot('preview')});

await app.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);

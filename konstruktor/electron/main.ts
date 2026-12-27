// «Конструктор СИГНАЛЫ»: главный процесс — окно, файл истории, копии.
// Отдельная от «Twine СИГНАЛЫ 2» программа со своими настройками. Общее (папка игры, картинки,
// звуки, пакет для телефонов) — те же функции, что у Twine: src/electron/main-process.

import {app, BrowserWindow, dialog, ipcMain, Menu, shell} from 'electron';
import {createHash} from 'crypto';
import {copyFile, mkdirp, readdir, readFile, rename, stat, unlink, utimes, writeFile} from 'fs-extra';
import {basename, dirname, extname, isAbsolute, join, resolve} from 'path';
import {initIpc} from '../../src/electron/main-process/ipc';
import {loadJsonFile, saveJsonFile} from '../../src/electron/main-process/json-file';
import {initLocales} from '../../src/electron/main-process/locales';
import {openInChrome} from '../../src/electron/main-process/signaly-game-folder';

const appName = 'Конструктор СИГНАЛЫ';
const copiesKept = 60;

app.setName(appName);
app.setPath('userData', join(app.getPath('appData'), appName));

let win: BrowserWindow | null = null;
/** Есть ли несохранённое — спросить перед закрытием. */
let dirty = false;

const hash = (text: string) => createHash('sha256').update(text).digest('hex');
const copiesFolder = (file: string) => join(app.getPath('documents'), appName, 'Копии', basename(file).replace(/\.[^.]+$/, ''));

/** Копия файла как он есть сейчас: «2026-12-26 14-05-09.twee». Одинаковую подряд не пишем. */
async function keepCopy(file: string, text: string, note = '') {
	const folder = copiesFolder(file);

	await mkdirp(folder);

	const names = (await readdir(folder)).filter(n => n.endsWith('.twee')).sort();
	const last = names[names.length - 1];

	if (last && (await readFile(join(folder, last), 'utf8')) === text) {
		return;
	}

	const d = new Date();
	const two = (n: number) => String(n).padStart(2, '0');
	const stamp = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}-${two(d.getMinutes())}-${two(d.getSeconds())}`;

	await writeFile(join(folder, `${stamp}${note ? ` ${note}` : ''}.twee`), text, 'utf8');
	for (const old of names.slice(0, Math.max(0, names.length + 1 - copiesKept))) {
		await unlink(join(folder, old));
	}
}

async function readStory(file: string) {
	const text = await readFile(file, 'utf8');

	return {path: file, text, hash: hash(text)};
}

async function remember(file: string) {
	const recent = await recentFiles();

	await saveJsonFile('recent.json', [file, ...recent.filter(f => f !== file)].slice(0, 8));
}

async function recentFiles(): Promise<string[]> {
	try {
		const list = await loadJsonFile('recent.json');

		return Array.isArray(list) ? list.filter(f => typeof f === 'string') : [];
	} catch {
		return [];
	}
}

/** Запись через временный файл: оборвётся — старый файл цел. */
async function safeWrite(file: string, data: string | Uint8Array) {
	const temp = join(dirname(file), `.${basename(file)}.новый`);

	await writeFile(temp, data);
	// Windows не даёт заменить файл, пока его читает кто-то ещё (антивирус, другая программа): ждём.
	for (let n = 0; ; n++) {
		try {
			await rename(temp, file);
			return;
		} catch (error) {
			if (n >= 20 || !/^(EPERM|EACCES|EBUSY)$/.test((error as NodeJS.ErrnoException).code ?? '')) {
				await unlink(temp).catch(() => {});
				throw error;
			}
			await new Promise(done => setTimeout(done, 100));
		}
	}
}

/* ----- Собранная игра (КН-10) ----- */

/** Что программа кладёт в папку игры: терминал, пакет телефонов, листы и картинки QR. */
const gameFile = /^(?:(?:До игры\/)?[^\\/:*?"<>|]+\.sgpack|[^\\/:*?"<>|]+\.html|QR\/[^\\/:*?"<>|]+\.(?:jpg|pdf))$/i;

async function writeGame(folder: string, files: Array<{name: string; data: string | Uint8Array}>) {
	if (typeof folder !== 'string' || !isAbsolute(folder)) {
		throw new Error('Папка не выбрана.');
	}

	const out: string[] = [];

	for (const f of files) {
		if (!gameFile.test(f.name)) {
			throw new Error(`Такой файл в папку игры не пишется: ${f.name}`);
		}

		const path = join(folder, ...f.name.split('/'));

		await mkdirp(dirname(path));
		await safeWrite(path, f.data);
		out.push(path);
	}
	return out;
}

/** Прежние номера того же пакета — в подпапку: на телефон не попадёт старый (КН-В18 а). Вернёт, сколько убрано. */
async function retirePacks(folder: string, keep: string): Promise<number> {
	const base = /^(.+-v)\d+\.sgpack$/i.exec(keep)?.[1];
	const old = 'Прежние пакеты';

	if (!base || typeof folder !== 'string' || !isAbsolute(folder)) {
		return 0;
	}

	const names = (await readdir(folder)).filter(n => n !== keep && n.startsWith(base) && /^\d+\.sgpack$/i.test(n.slice(base.length)));

	for (const name of names) {
		await mkdirp(join(folder, old));
		// Файл на Windows бывает занят (проверяет антивирус, открыт проводником) — пробуем ещё.
		for (let n = 0; ; n++) {
			try {
				await rename(join(folder, name), join(folder, old, name));
				break;
			} catch (error) {
				if (n >= 20 || !/^(EPERM|EACCES|EBUSY)$/.test((error as NodeJS.ErrnoException).code ?? '')) {
					throw error;
				}
				await new Promise(done => setTimeout(done, 100));
			}
		}
	}
	return names.length;
}

/** Папка media — в другую папку: новое и изменённое; описания .txt остаются дома. */
async function copyMedia(from: string, to: string) {
	const count = {copied: 0, same: 0};
	const walk = async (inside: string) => {
		for (const entry of await readdir(join(from, inside), {withFileTypes: true})) {
			const path = join(inside, entry.name);

			if (entry.isDirectory()) {
				await walk(path);
			} else if (entry.isFile() && extname(entry.name).toLowerCase() !== '.txt') {
				const info = await stat(join(from, path));
				const old = await stat(join(to, path)).catch(() => undefined);

				if (old && old.size === info.size && Math.abs(old.mtimeMs - info.mtimeMs) < 2000) {
					count.same++;
					continue;
				}
				await mkdirp(dirname(join(to, path)));
				await copyFile(join(from, path), join(to, path));
				await utimes(join(to, path), info.atime, info.mtime);
				count.copied++;
			}
		}
	};

	if (!isAbsolute(from) || !isAbsolute(to) || resolve(from) === resolve(to)) {
		throw new Error('Для копии нужна другая папка.');
	}
	if (await stat(join(from, 'media')).catch(() => undefined)) {
		await walk('media');
	}
	return count;
}

/* ----- Новая игра и свои детали (КН-12) ----- */

const ownFolder = () => join(app.getPath('documents'), appName);
const ownPartsFile = () => join(ownFolder(), 'Свои детали.json');
/** Имя папки и файла: без знаков, которых не любит Windows, без точек и пробелов по краям. */
const fileName = (name: string) => {
	const clean = name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '').slice(0, 80).trim();

	return !clean || /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(clean) ? 'Новая игра' : clean;
};

/** Папка игры: файл истории и место для картинок, звуков и видео. */
async function createGame(parent: string, name: string, text: string) {
	if (typeof parent !== 'string' || !isAbsolute(parent) || typeof text !== 'string') {
		throw new Error('Папка не выбрана.');
	}

	const title = fileName(String(name));
	let folder = join(parent, title);

	// Такая папка уже есть и в ней что-то лежит — рядом, с номером: чужое не трогаем.
	for (let n = 2; ((await readdir(folder).catch(() => [])) as string[]).length; n++) {
		folder = join(parent, `${title} ${n}`);
	}
	for (const kind of ['app', 'audio', 'fonts', 'img', 'video']) {
		await mkdirp(join(folder, 'media', kind));
	}

	// Цифры таймера — шрифтом DSEG7 (SIL OFL): без него табло обычным шрифтом, а «Проверка» просила бы файл.
	for (const name of ['DSEG7Classic-Regular.woff2', 'DSEG-LICENSE.txt']) {
		await writeFile(join(folder, 'media', 'fonts', name), await readFile(resolve(__dirname, 'fonts', name)));
	}

	const path = join(folder, `${title}.twee`);

	await safeWrite(path, text);
	return {folder, path};
}

function initNewIpc() {
	ipcMain.handle('k-games-folder', () => join(ownFolder(), 'Игры'));
	ipcMain.handle('k-choose-folder', async (event, start?: string) => {
		const result = await dialog.showOpenDialog(win!, {defaultPath: typeof start === 'string' ? start : undefined, properties: ['openDirectory', 'createDirectory'], title: 'Где хранить игру'});

		return result.canceled ? undefined : result.filePaths[0];
	});
	ipcMain.handle('k-new-game', (event, parent: string, name: string, text: string) => createGame(parent, name, text));
	// Кусок окна картинкой — «Сохранить как свою».
	ipcMain.handle('k-capture', async (event, rect: {height: number; width: number; x: number; y: number}) => {
		const r = Object.fromEntries((['height', 'width', 'x', 'y'] as const).map(k => [k, Math.max(0, Math.round(Number(rect?.[k]) || 0))])) as typeof rect;

		if (!win || r.width < 2 || r.height < 2) {
			return undefined;
		}

		// Вид → «Крупнее»: точки окна и точки страницы тогда разные.
		const zoom = win.webContents.getZoomFactor();
		const image = await win.webContents.capturePage(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Math.round(v * zoom)])) as typeof r);
		const size = image.getSize();
		const k = Math.min(1, 360 / Math.max(1, size.width), 260 / Math.max(1, size.height));

		return image.isEmpty() ? undefined : `data:image/jpeg;base64,${image.resize({quality: 'best', width: Math.max(1, Math.round(size.width * k))}).toJPEG(82).toString('base64')}`;
	});
	ipcMain.handle('k-own-read', () => readFile(ownPartsFile(), 'utf8').catch(() => ''));
	ipcMain.handle('k-own-write', async (event, text: string) => {
		await mkdirp(ownFolder());
		await safeWrite(ownPartsFile(), String(text));
	});

	const filters = [{extensions: ['json'], name: 'Свои детали (.json)'}];

	ipcMain.handle('k-own-export', async (event, text: string) => {
		const result = await dialog.showSaveDialog(win!, {defaultPath: join(app.getPath('documents'), 'Детали для другой игры.json'), filters, title: 'Сохранить свои детали в файл'});

		if (result.canceled || !result.filePath) {
			return undefined;
		}
		await safeWrite(result.filePath, String(text));
		return result.filePath;
	});
	ipcMain.handle('k-own-import', async () => {
		const result = await dialog.showOpenDialog(win!, {filters, properties: ['openFile'], title: 'Взять свои детали из файла'});

		return result.canceled || !result.filePaths[0] ? undefined : readFile(result.filePaths[0], 'utf8');
	});
}

/** Лист для печати: страница без окна → PDF. */
async function makePdf(folder: string, name: string, html: string) {
	const page = new BrowserWindow({show: false, webPreferences: {javascript: false, sandbox: true}});
	const temp = join(app.getPath('temp'), `${appName}-лист-${process.pid}.html`);

	try {
		await writeFile(temp, html, 'utf8');
		await page.loadFile(temp);

		const [path] = await writeGame(folder, [{data: await page.webContents.printToPDF({preferCSSPageSize: true, printBackground: true}), name}]);

		return path;
	} finally {
		page.destroy();
		await unlink(temp).catch(() => {});
	}
}

function initGameIpc() {
	ipcMain.handle('k-write-game', (event, folder: string, files: Array<{name: string; data: string | Uint8Array}>) => writeGame(folder, files));
	ipcMain.handle('k-retire-packs', (event, folder: string, keep: string) => retirePacks(folder, keep));
	ipcMain.handle('k-copy-media', (event, from: string, to: string) => copyMedia(from, to));
	ipcMain.handle('k-pdf', (event, folder: string, name: string, html: string) => makePdf(folder, name, html));
	ipcMain.on('k-open-file', async (event, path: string) => {
		if (typeof path !== 'string' || !isAbsolute(path) || !(await stat(path).catch(() => undefined))) {
			return;
		}
		if (extname(path).toLowerCase() === '.html') {
			openInChrome(path);
		} else {
			shell.openPath(path);
		}
	});
}

function initStoryIpc() {
	const filters = [{name: 'История Twine (.twee)', extensions: ['twee', 'tw']}];

	ipcMain.handle('k-recent', async () => {
		const list = await Promise.all((await recentFiles()).map(async path => ({path, ok: await stat(path).then(() => true, () => false)})));

		return list.filter(f => f.ok).map(f => f.path);
	});
	ipcMain.handle('k-open', async (event, path?: string) => {
		let file = path;

		if (!file) {
			const result = await dialog.showOpenDialog(win!, {filters, properties: ['openFile'], title: 'Открыть историю'});

			file = result.canceled ? undefined : result.filePaths[0];
		}
		if (!file) {
			return undefined;
		}

		const story = await readStory(file);

		await keepCopy(file, story.text);
		await remember(file);
		return story;
	});
	// known — отпечаток файла, каким его видел конструктор: другой — файл поменяла другая программа.
	ipcMain.handle('k-save', async (event, path: string, text: string, known: string, force: boolean) => {
		const now = await readStory(path).catch(() => undefined);

		if (now && now.hash !== known) {
			if (!force) {
				return {changed: true};
			}
			await keepCopy(path, now.text, 'чужая правка');
		}
		await safeWrite(path, text);
		return {hash: hash(text)};
	});
	ipcMain.handle('k-save-as', async (event, path: string, text: string) => {
		const result = await dialog.showSaveDialog(win!, {defaultPath: path, filters, title: 'Сохранить историю как'});

		if (result.canceled || !result.filePath) {
			return undefined;
		}
		await safeWrite(result.filePath, text);
		await remember(result.filePath);
		return {path: result.filePath, hash: hash(text)};
	});
	ipcMain.handle('k-copy', (event, path: string, text: string) => keepCopy(path, text));
	// Файл агента: только прочитать, открытая история остаётся.
	ipcMain.handle('k-pick', async () => {
		const result = await dialog.showOpenDialog(win!, {filters, properties: ['openFile'], title: 'Файл от агента'});

		return result.canceled || !result.filePaths[0] ? undefined : {path: result.filePaths[0], text: await readFile(result.filePaths[0], 'utf8')};
	});
	ipcMain.on('k-show-copies', async (event, path: string) => {
		await mkdirp(copiesFolder(path));
		shell.openPath(copiesFolder(path));
	});
	// КН-06: приложение игрока для «Попробовать» — текстом: страницу рядом (file://) окну не прочитать.
	ipcMain.handle('k-player', () => readFile(resolve(__dirname, '../../../renderer/signaly-app/player.html'), 'utf8'));
	ipcMain.on('k-mute', (event, value: boolean) => win?.webContents.setAudioMuted(value));
	ipcMain.on('k-dirty', (event, value: boolean) => {
		dirty = value;
	});
}

function createWindow() {
	win = new BrowserWindow({
		height: 940,
		minHeight: 640,
		minWidth: 1100,
		show: false,
		title: appName,
		webPreferences: {preload: resolve(__dirname, './preload.js'), sandbox: true},
		width: 1600
	});
	win.loadURL(`file://${resolve(__dirname, '../../../renderer/index.html')}`);
	win.once('ready-to-show', () => {
		win!.maximize();
		win!.show();
	});
	win.on('page-title-updated', event => event.preventDefault());
	win.on('close', event => {
		if (
			dirty &&
			dialog.showMessageBoxSync(win!, {
				buttons: ['Не закрывать', 'Закрыть без сохранения'],
				cancelId: 0,
				defaultId: 0,
				message: 'Последние правки ещё не записаны в файл.',
				type: 'warning'
			}) === 0
		) {
			event.preventDefault();
		}
	});
	win.on('closed', () => (win = null));
	// Вставка кода в свойствах, поиск и т. п. — только в самой программе; ссылки наружу — в браузере.
	win.webContents.on('will-navigate', (event, url) => {
		event.preventDefault();
		if (/^https?:/.test(url)) {
			shell.openExternal(url);
		}
	});
	win.webContents.setWindowOpenHandler(({url}) => {
		if (/^https?:/.test(url)) {
			shell.openExternal(url);
		}
		return {action: 'deny'};
	});
}

function initMenu() {
	const send = (command: string) => () => win?.webContents.send('k-menu', command);

	Menu.setApplicationMenu(
		Menu.buildFromTemplate([
			{
				label: 'Файл',
				submenu: [
					{accelerator: 'CmdOrCtrl+N', click: send('new'), label: 'Новая игра…'},
					{accelerator: 'CmdOrCtrl+O', click: send('open'), label: 'Открыть историю…'},
					{accelerator: 'CmdOrCtrl+S', click: send('save'), label: 'Сохранить'},
					{click: send('save-as'), label: 'Сохранить как…'},
					{type: 'separator'},
					{click: send('take'), label: 'Взять новое из файла агента…'},
					{click: send('check'), label: 'Проверка…'},
					{click: send('run'), label: 'Прогнать главу…'},
					{accelerator: 'CmdOrCtrl+B', click: send('build'), label: 'Собрать игру…'},
					{click: send('print'), label: 'QR-коды для печати…'},
					{type: 'separator'},
					{click: send('copies'), label: 'Папка с копиями'},
					{type: 'separator'},
					{label: 'Выход', role: 'quit'}
				]
			},
			{
				label: 'Правка',
				submenu: [
					{accelerator: 'CmdOrCtrl+Z', click: send('undo'), label: 'Отменить', registerAccelerator: false},
					{accelerator: 'CmdOrCtrl+Shift+Z', click: send('redo'), label: 'Вернуть', registerAccelerator: false},
					{type: 'separator'},
					{label: 'Вырезать', role: 'cut'},
					{label: 'Копировать', role: 'copy'},
					{label: 'Вставить', role: 'paste'},
					{label: 'Выделить всё', role: 'selectAll'},
					{type: 'separator'},
					{accelerator: 'CmdOrCtrl+F', click: send('find'), label: 'Найти и заменить…'}
				]
			},
			{
				label: 'Справка',
				submenu: [{accelerator: 'F1', click: send('help'), label: 'Справка по этому окну', registerAccelerator: false}]
			},
			{
				label: 'Вид',
				submenu: [
					{label: 'Обычный размер', role: 'resetZoom'},
					{label: 'Крупнее', role: 'zoomIn'},
					{label: 'Мельче', role: 'zoomOut'},
					{label: 'Во весь экран', role: 'togglefullscreen'},
					{type: 'separator'},
					{label: 'Инструменты разработчика', role: 'toggleDevTools'}
				]
			}
		])
	);
}

app.whenReady().then(async () => {
	try {
		await initLocales();
		initIpc();
		// Библиотеки историй, как у Twine, здесь нет: одна история — один файл.
		ipcMain.removeHandler('load-stories');
		ipcMain.handle('load-stories', () => []);
		['save-story-html', 'delete-story', 'rename-story'].forEach(name => ipcMain.removeAllListeners(name));
		initStoryIpc();
		initGameIpc();
		initNewIpc();
		initMenu();
		createWindow();
	} catch (error) {
		dialog.showErrorBox('Программа не запустилась', (error as Error).message);
		app.quit();
	}
});
app.on('window-all-closed', () => app.quit());

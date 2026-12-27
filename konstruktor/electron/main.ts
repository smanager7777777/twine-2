// «Конструктор СИГНАЛЫ»: главный процесс — окно, файл истории, копии.
// Отдельная от «Twine СИГНАЛЫ 2» программа со своими настройками. Общее (папка игры, картинки,
// звуки, пакет для телефонов) — те же функции, что у Twine: src/electron/main-process.

import {app, BrowserWindow, dialog, ipcMain, Menu, shell} from 'electron';
import {createHash} from 'crypto';
import {mkdirp, readdir, readFile, rename, stat, unlink, writeFile} from 'fs-extra';
import {basename, dirname, join, resolve} from 'path';
import {initIpc} from '../../src/electron/main-process/ipc';
import {loadJsonFile, saveJsonFile} from '../../src/electron/main-process/json-file';
import {initLocales} from '../../src/electron/main-process/locales';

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
async function safeWrite(file: string, text: string) {
	const temp = join(dirname(file), `.${basename(file)}.новый`);

	await writeFile(temp, text, 'utf8');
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
					{accelerator: 'CmdOrCtrl+O', click: send('open'), label: 'Открыть историю…'},
					{accelerator: 'CmdOrCtrl+S', click: send('save'), label: 'Сохранить'},
					{click: send('save-as'), label: 'Сохранить как…'},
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
					{label: 'Выделить всё', role: 'selectAll'}
				]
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
		initMenu();
		createWindow();
	} catch (error) {
		dialog.showErrorBox('Программа не запустилась', (error as Error).message);
		app.quit();
	}
});
app.on('window-all-closed', () => app.quit());

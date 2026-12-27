// «Конструктор СИГНАЛЫ»: мост окна и главного процесса — тот же, что у Twine, и свой (файл истории).

import '../../src/electron/main-process/preload';
import {contextBridge, ipcRenderer} from 'electron';

contextBridge.exposeInMainWorld('konstruktor', {
	capture: (rect: {height: number; width: number; x: number; y: number}) => ipcRenderer.invoke('k-capture', rect),
	chooseFolder: (start?: string) => ipcRenderer.invoke('k-choose-folder', start),
	copy: (path: string, text: string) => ipcRenderer.invoke('k-copy', path, text),
	copyMedia: (from: string, to: string) => ipcRenderer.invoke('k-copy-media', from, to),
	dirty: (value: boolean) => ipcRenderer.send('k-dirty', value),
	gamesFolder: () => ipcRenderer.invoke('k-games-folder'),
	mute: (value: boolean) => ipcRenderer.send('k-mute', value),
	newGame: (parent: string, name: string, text: string) => ipcRenderer.invoke('k-new-game', parent, name, text),
	onMenu(callback: (command: string) => void) {
		ipcRenderer.removeAllListeners('k-menu');
		ipcRenderer.on('k-menu', (event, command) => callback(command));
	},
	open: (path?: string) => ipcRenderer.invoke('k-open', path),
	openFile: (path: string) => ipcRenderer.send('k-open-file', path),
	ownExport: (text: string) => ipcRenderer.invoke('k-own-export', text),
	ownImport: () => ipcRenderer.invoke('k-own-import'),
	ownRead: () => ipcRenderer.invoke('k-own-read'),
	ownWrite: (text: string) => ipcRenderer.invoke('k-own-write', text),
	pdf: (folder: string, name: string, html: string) => ipcRenderer.invoke('k-pdf', folder, name, html),
	pick: () => ipcRenderer.invoke('k-pick'),
	player: () => ipcRenderer.invoke('k-player'),
	retirePacks: (folder: string, keep: string) => ipcRenderer.invoke('k-retire-packs', folder, keep),
	recent: () => ipcRenderer.invoke('k-recent'),
	save: (path: string, text: string, known: string, force: boolean) => ipcRenderer.invoke('k-save', path, text, known, force),
	saveAs: (path: string, text: string) => ipcRenderer.invoke('k-save-as', path, text),
	showCopies: (path: string) => ipcRenderer.send('k-show-copies', path),
	writeGame: (folder: string, files: Array<{name: string; data: string | Uint8Array}>) => ipcRenderer.invoke('k-write-game', folder, files)
});

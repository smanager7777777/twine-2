// «Конструктор СИГНАЛЫ»: мост окна и главного процесса — тот же, что у Twine, и свой (файл истории).

import '../../src/electron/main-process/preload';
import {contextBridge, ipcRenderer} from 'electron';

contextBridge.exposeInMainWorld('konstruktor', {
	copy: (path: string, text: string) => ipcRenderer.invoke('k-copy', path, text),
	dirty: (value: boolean) => ipcRenderer.send('k-dirty', value),
	mute: (value: boolean) => ipcRenderer.send('k-mute', value),
	onMenu(callback: (command: string) => void) {
		ipcRenderer.removeAllListeners('k-menu');
		ipcRenderer.on('k-menu', (event, command) => callback(command));
	},
	open: (path?: string) => ipcRenderer.invoke('k-open', path),
	player: () => ipcRenderer.invoke('k-player'),
	recent: () => ipcRenderer.invoke('k-recent'),
	save: (path: string, text: string, known: string, force: boolean) => ipcRenderer.invoke('k-save', path, text, known, force),
	saveAs: (path: string, text: string) => ipcRenderer.invoke('k-save-as', path, text),
	showCopies: (path: string) => ipcRenderer.send('k-show-copies', path)
});

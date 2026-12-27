// Конструктор СИГНАЛЫ: мост к главному процессу (electron/preload.ts).

export interface StoryOnDisk {
	path: string;
	text: string;
	hash: string;
}

/** Файл игры: страница терминала, пакет телефонов, картинка QR. */
export interface GameFile {
	name: string;
	data: string | Uint8Array;
}

export interface Bridge {
	copy(path: string, text: string): Promise<void>;
	/** Скопировать папку media игры: одинаковые файлы второй раз не копируются. */
	copyMedia(from: string, to: string): Promise<{copied: number; same: number}>;
	dirty(value: boolean): void;
	/** Выключить звук всего окна (проба без звука). */
	mute(value: boolean): void;
	onMenu(callback: (command: string) => void): void;
	/** Открыть готовый файл: страницу игры — в Chrome, лист и папку — как обычно. */
	openFile(path: string): void;
	open(path?: string): Promise<StoryOnDisk | undefined>;
	/** Лист для печати: страница → PDF. */
	pdf(folder: string, name: string, html: string): Promise<string>;
	/** Выбрать и прочитать чужой файл истории: открытая история остаётся открытой. */
	pick(): Promise<{path: string; text: string} | undefined>;
	/** Страница приложения игрока. */
	player(): Promise<string>;
	recent(): Promise<string[]>;
	/** Прежние номера пакета — в подпапку «Прежние пакеты»; вернёт, сколько убрано. */
	retirePacks(folder: string, keep: string): Promise<number>;
	/** changed — файл поменяла другая программа; hash — записано. */
	save(path: string, text: string, known: string, force: boolean): Promise<{changed?: boolean; hash?: string}>;
	saveAs(path: string, text: string): Promise<{path: string; hash: string} | undefined>;
	showCopies(path: string): void;
	/** Записать собранное в папку; вернёт полные пути. */
	writeGame(folder: string, files: GameFile[]): Promise<string[]>;
}

export const bridge = () => (window as unknown as {konstruktor: Bridge}).konstruktor;

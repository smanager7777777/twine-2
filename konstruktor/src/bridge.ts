// Конструктор СИГНАЛЫ: мост к главному процессу (electron/preload.ts).

export interface StoryOnDisk {
	path: string;
	text: string;
	hash: string;
}

export interface Bridge {
	copy(path: string, text: string): Promise<void>;
	dirty(value: boolean): void;
	/** Выключить звук всего окна (проба без звука). */
	mute(value: boolean): void;
	onMenu(callback: (command: string) => void): void;
	open(path?: string): Promise<StoryOnDisk | undefined>;
	/** Страница приложения игрока. */
	player(): Promise<string>;
	recent(): Promise<string[]>;
	/** changed — файл поменяла другая программа; hash — записано. */
	save(path: string, text: string, known: string, force: boolean): Promise<{changed?: boolean; hash?: string}>;
	saveAs(path: string, text: string): Promise<{path: string; hash: string} | undefined>;
	showCopies(path: string): void;
}

export const bridge = () => (window as unknown as {konstruktor: Bridge}).konstruktor;

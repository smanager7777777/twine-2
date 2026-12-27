// Конструктор СИГНАЛЫ (КН-06): пакет для телефона пробы — из открытой истории, с тем, что в ней сейчас. Собирается один раз на
// правку; файлы папки игры, которые не менялись, второй раз с диска не читаются — их могут быть сотни мегабайт.

import type {TwineElectronWindow} from '../../src/electron/shared';
import {Story} from '../../src/store/stories';
import {AppFiles, AppGame, storyToGame, writeSgpack} from '../../src/util/signaly/signaly-app';

const read = new Map<string, {data: Uint8Array; stamp: string}>();
let readFrom: string | undefined;

export interface TryPack {
	data: Uint8Array;
	game: AppGame;
	/** Файлы, которых нет в папке игры. */
	missing: string[];
}

export async function tryPack(story: Story, folder: string | undefined): Promise<TryPack> {
	const b = (window as TwineElectronWindow).twineElectron;
	const [appFiles, audio] = folder && b ? await Promise.all([b.signalyListAppFiles(folder), b.signalyListMedia(folder, 'audio')]) : [[], undefined];
	// Описания .txt из папки игры в пакет не идут — как и в сборке (model/assemble.ts).
	const built = storyToGame(story.passages, appFiles.filter(f => !/\.txt$/i.test(f)), audio);
	const stamps = folder && b ? await b.signalyMediaStamps(folder, built.files.map(f => f.path)) : {};
	const files: AppFiles = {};
	const missing: string[] = [];

	if (readFrom !== folder) {
		read.clear();
		readFrom = folder;
	}
	for (const f of built.files) {
		const stamp = stamps[f.path];

		if (!stamp) {
			missing.push(f.path);
			continue;
		}

		let known = read.get(f.path);

		if (known?.stamp !== stamp) {
			try {
				known = {data: await b!.signalyReadMedia(folder!, f.path), stamp};
				read.set(f.path, known);
			} catch {
				missing.push(f.path);
				continue;
			}
		}
		files[f.name] = known.data;
	}
	return {data: writeSgpack(built.game, files), game: built.game, missing};
}

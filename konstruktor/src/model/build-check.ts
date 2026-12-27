// Конструктор СИГНАЛЫ (КН-10): короткая проверка перед сборкой — словами. Ошибки (игра сломается) отдельно, «посмотрите» —
// отдельно, ещё не записанные файлы — одной строкой: собирать они не мешают.

import type {CheckProblem} from '../../../src/util/signaly/signaly-check';
import {appBlockTag, blockIdOf} from '../../../src/util/signaly/signaly-app';
import {isScreen} from './story-file';
import type {Place} from './uses';

export interface BuildNote {
	place?: Place;
	/** Название места: экран, файл телефона. */
	title: string;
	text: string;
}

export interface BuildCheck {
	bad: BuildNote[];
	look: BuildNote[];
	/** Файлов нет в папке игры. */
	files: string[];
}

const noFile = /нет файла «?([^\s»]+)»?|файла «([^»]+)» нет/;

const words: Record<Exclude<CheckProblem['kind'], 'app' | 'media'>, (detail: string) => string> = {
	code: code => `код ${code} ничего не делает: ни действия, ни ответа, ни экрана`,
	phone: what => `телефонам посылается ${what}, а в телефонах такого нет`,
	screen: name => `ведёт на экран «${name}», которого нет`,
	variable: name => `величина ${name.replace('$', '')} нигде не заведена: до первой записи она пустая`
};

export function buildCheck(problems: CheckProblem[], passages: Array<{name: string; tags: string[]; text: string}>): BuildCheck {
	const out: BuildCheck = {bad: [], files: [], look: []};
	const files = new Set<string>();

	problems.forEach(p => {
		const file = p.kind === 'media' ? p.detail : p.kind === 'app' ? noFile.exec(p.detail)?.slice(1).find(Boolean) : undefined;

		if (file) {
			files.add(p.kind === 'app' && !file.startsWith('media/') ? `media/app/${file}` : file);
			return;
		}

		const own = passages.find(x => x.name === p.passage);
		const place: Place | undefined = !own ? undefined : own.tags.includes(appBlockTag) ? {id: blockIdOf(own.text) ?? '', kind: 'file'} : isScreen(own) ? {at: 0, kind: 'screen', name: own.name} : undefined;
		const service: Record<string, string> = {Коды: 'QR-коды и персонажи', Приложение: 'Телефоны'};
		const note = {place, text: p.kind === 'app' ? p.detail : words[p.kind as 'code'](p.detail), title: own && isScreen(own) ? `Экран «${p.passage}»` : service[p.passage] ?? p.passage.split('/').pop()!};

		(p.kind === 'screen' || p.kind === 'phone' || (p.kind === 'app' && p.level === 'error') ? out.bad : out.look).push(note);
	});
	out.files = [...files].sort();
	return out;
}

/** «видео 12, звуки 310, картинки 45» — чего ещё нет. */
export function filesWords(files: string[]): string {
	const kinds: Array<[string, RegExp]> = [
		['видео', /\.(mp4|webm|mov|m4v|ogv)$/i],
		['звуки и голоса', /\.(mp3|wav|ogg|m4a|flac|opus|aac)$/i],
		['картинки', /\.(jpe?g|png|gif|webp|svg|bmp)$/i],
		['остальное', /./]
	];
	const left = files.slice();

	return kinds
		.map(([name, re]) => {
			const n = left.filter(f => re.test(f)).length;

			for (let i = left.length - 1; i >= 0; i--) {
				if (re.test(left[i])) {
					left.splice(i, 1);
				}
			}
			return n ? `${name} — ${n}` : '';
		})
		.filter(Boolean)
		.join(', ');
}

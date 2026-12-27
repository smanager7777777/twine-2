// Конструктор СИГНАЛЫ (КН-12): свои детали этого компьютера — «Документы\Конструктор СИГНАЛЫ\Свои детали.json». Общие для всех
// игр; перед каждой правкой файл читается заново: вторая открытая программа своих не затрёт.

import * as React from 'react';
import {bridge} from './bridge';
import {freeOwnName, mergeOwn, newId, OwnPart, readOwn, writeOwn} from './model/own-parts';

export interface OwnParts {
	list: OwnPart[];
	/** Сохранить деталь; вернёт имя, под которым она легла. */
	add: (part: Omit<OwnPart, 'date' | 'id'>) => Promise<string>;
	rename: (id: string, name: string) => Promise<void>;
	remove: (id: string) => Promise<void>;
	/** Все детали — в файл; вернёт, куда. */
	toFile: () => Promise<string | undefined>;
	/** Детали из файла; вернёт, сколько новых. */
	fromFile: () => Promise<number | undefined>;
}

export function useOwnParts(): OwnParts {
	const [list, setList] = React.useState<OwnPart[]>([]);
	const read = async () => {
		const text = await bridge().ownRead();

		return text.trim() ? readOwn(text) : [];
	};
	const change = async <T,>(edit: (now: OwnPart[]) => {out: T; parts: OwnPart[]}): Promise<T> => {
		const {out, parts} = edit(await read());

		await bridge().ownWrite(writeOwn(parts));
		setList(parts);
		return out;
	};

	React.useEffect(() => {
		read().then(setList, () => undefined);
	}, []); // eslint-disable-line

	return {
		add: part =>
			change(now => {
				const name = freeOwnName(now, part.name);

				return {out: name, parts: [...now, {...part, date: new Date().toISOString().slice(0, 10), id: newId(now), name}]};
			}),
		fromFile: async () => {
			const text = await bridge().ownImport();

			if (text === undefined) {
				return undefined;
			}

			const fresh = readOwn(text);

			return change(now => {
				const {parts, put} = mergeOwn(now, fresh);

				return {out: put, parts};
			});
		},
		list,
		remove: id => change(now => ({out: undefined, parts: now.filter(p => p.id !== id)})),
		rename: (id, name) => change(now => ({out: undefined, parts: now.map(p => (p.id === id ? {...p, name} : p))})),
		toFile: async () => bridge().ownExport(writeOwn(await read()))
	};
}

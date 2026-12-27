// «Twine СИГНАЛЫ 2» / Конструктор (КН-11): у какой записи пакета нашлась ошибка «Проверки». Обходы проверок идут через each —
// пока идёт запись, problemAt() знает её раздел и номер: по ним конструктор открывает ту самую деталь. Тексты проверок те же.

/** Запись пакета: раздел (rules, codes, blocks…), её id и номер в списке. */
export interface ProblemRef {
	kind: string;
	id: string;
	index: number;
}

let now: ProblemRef | undefined;

export const problemAt = () => now;

/** Обойти записи раздела; index — номер в списке пакета (фильтр его не сбивает, если передан of). */
export function each<T>(kind: string, list: T[], run: (item: T, index: number) => void, of: (item: T, index: number) => {id?: unknown; index?: number} = x => x as {id?: unknown}): void {
	const was = now;

	try {
		list.forEach((item, i) => {
			const own = (item && of(item, i)) || {};

			now = {id: String(own.id ?? ''), index: typeof own.index === 'number' ? own.index : i, kind};
			run(item, i);
		});
	} finally {
		now = was;
	}
}

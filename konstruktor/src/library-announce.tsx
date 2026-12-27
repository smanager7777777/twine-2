// Конструктор СИГНАЛЫ (КН-09): окно «Объявления» — список по главам, карточка словами, форма та же, что в Twine; голос
// можно прослушать на месте. Переименовали — действия «Объявление» на экранах и в кодах зовут его новым именем.

import * as React from 'react';
import {AnnounceForm} from '../../src/dialogs/signaly-announce/signaly-announce-form';
import {RangeField} from '../../src/dialogs/signaly-appearance/signaly-appearance-fields';
import {Announce, announceGapDefault, announceShort, newAnnounce, renameAnnounces} from '../../src/util/signaly/signaly-announce';
import {CardPage, chapterTitle, Fact, Group, Pick, Shell, Tools, UseList} from './library';
import {Causes, lostEvents, nearIn, renamedOne, ServiceProps, settingsKey, shortWhen, swapped, useCondWords, useHandle, useSafeName} from './library-service';
import {Listen} from './listen';
import {announceChapter, announceEvents} from './model/event-chapter';
import {announceService, rowKeys} from './model/services';
import {usesOf} from './model/uses';
import {useServiceDraft} from './use-draft';

const plain = (text: string) => text.replace(/\\n/g, '\n').replace(/\n{2,}/g, '\n').trim();
const starts: Array<[string, string]> = [
	['event', 'По событию'],
	['chapter', 'По времени главы'],
	['when', 'По условию'],
	['manual', 'Только действием']
];

export const AnnounceLibrary: React.FC<ServiceProps> = p => {
	const {folder, game, handle, id, ix, names, onOpen, onPick, onTry, story} = p;
	const draft = useServiceDraft(story, announceService, (was, now) => {
		const one = renamedOne(was.list.map(a => a.name), now.list.map(a => a.name));

		return one && (text => renameAnnounces(text, new Map([one])));
	});
	const {gap, list} = draft.value;
	const words = useCondWords();
	const [search, setSearch] = React.useState('');
	const [start, setStart] = React.useState('');
	const q = search.trim().toLowerCase();
	const keys = rowKeys(list.map(a => a.name));
	const at = id === settingsKey ? -1 : keys.indexOf(id ?? '');
	const a = list[at];
	const put = (next: Announce[]) => draft.set({gap, list: next});
	const set = (patch: Partial<Announce>) => put(list.map((x, i) => (i === at ? {...x, ...patch} : x)));
	const name = useSafeName(list.map(x => x.name), at, text => {
		const next = list.map((x, i) => (i === at ? {...x, name: text} : x));

		put(next);
		onPick(rowKeys(next.map(x => x.name))[at]);
	});

	useHandle(handle, [draft]);

	const chapters = React.useMemo(() => new Map(list.map(x => [x, announceChapter(ix, x)])), [ix, list]);
	const chapterOf = (x: Announce) => chapters.get(x) ?? 0;
	const free = (base: string) => {
		let n = 2;

		if (!list.some(x => x.name === base)) {
			return base;
		}
		while (list.some(x => x.name === `${base} ${n}`)) {
			n++;
		}
		return `${base} ${n}`;
	};
	const insert = (made: Announce, after: number) => {
		put([...list.slice(0, after), made, ...list.slice(after)]);
		setSearch('');
		setStart('');
		onPick(made.name);
	};
	const add = (chapter: number) => insert({...newAnnounce(free('Новое объявление')), ...(chapter ? {chapter, start: 'chapter' as const} : {start: 'manual' as const})}, list.length);
	const bad = (x: Announce) =>
		(x.start === 'event' && !x.event.trim()) || (x.start === 'when' && !x.when.trim())
			? 'Не выбрано, когда ему звучать'
			: !x.text.trim() && !x.audio && !x.speech && !x.timer
			? 'Пустое: нет ни текста, ни записи'
			: lostEvents(ix, x.start === 'event' ? `setup.phone("event", ${JSON.stringify(x.event)})` : x.start === 'when' ? x.when : '').length
			? 'Событие, которого оно ждёт, никто не присылает'
			: undefined;
	const when = (x: Announce, full = false) => {
		const late = x.delay ? `через ${x.delay} мин ` : '';

		switch (x.start) {
			case 'event':
				return x.event ? `${late}после события ${names.event(x.event)}` : 'событие не выбрано';
			case 'chapter':
				return `в главе ${x.chapter}${x.minutes ? `, через ${x.minutes} мин после начала` : ', сразу'}${late ? ` и ещё ${late.trim()}` : ''}`;
			case 'when':
				return x.when.trim() ? `${late}${full ? words(x.when) : shortWhen(x.when, names)}` : 'условие не выбрано';
			default:
				return 'только действием «Объявление»';
		}
	};
	const shown = (x: Announce) => (!q || `${x.name} ${plain(x.text)} ${x.event} ${x.audio}`.toLowerCase().includes(q)) && (!start || x.start === start);
	const numbers = [...new Set([...(Array.isArray(game.chapters) ? game.chapters : []).map((_: unknown, i: number) => i + 1), ...list.map(chapterOf)])].filter(Boolean).sort((x, y) => x - y);
	const titles = (Array.isArray(game.chapters) ? game.chapters : []).map((c: {name?: string}, i: number) => ({n: i + 1, name: c.name}));
	const groups: Group[] = [
		{key: 'all', plain: true, rows: [{id: settingsKey, note: gap ? `голос — не чаще раза в ${gap} мин` : 'голос звучит всегда', title: 'Общее для всех'}], title: 'Настройки'},
		...[...numbers, 0].map(n => ({
			addLabel: n ? `Новое объявление в главе ${n}` : 'Новое объявление, которое запускают действием',
			key: String(n),
			onAdd: () => add(n),
			rows: list.map((x, i) => ({i, x})).filter(({x}) => chapterOf(x) === n && shown(x)).map(({i, x}) => ({bad: bad(x), id: keys[i], note: when(x), title: x.name || 'Без названия'})),
			title: n ? chapterTitle(titles, n) : 'В любой главе и по команде'
		}))
	];
	const events = a ? announceEvents(a) : [];
	const said = a ? usesOf(ix, {kind: 'announce', name: a.name}) : [];
	const near = (d: -1 | 1) => nearIn(list, at, chapterOf, d);
	const move = (d: -1 | 1) => (near(d) < 0 ? undefined : () => put(swapped(list, at, near(d))));
	const remove = () => {
		const next = near(1) >= 0 ? near(1) : near(-1);

		if (window.confirm(`Удалить объявление «${a.name}»?${said.length ? ` Его запускают ещё в ${said.length} мест${said.length % 10 === 1 && said.length % 100 !== 11 ? 'е' : 'ах'} — там ничего не прозвучит.` : ''} Вернуть можно кнопкой ↶.`)) {
			const rest = list.filter((_, i) => i !== at);

			put(rest);
			onPick(next < 0 ? '' : rowKeys(rest.map(x => x.name))[next > at ? next - 1 : next]);
		}
	};
	const speech = a?.speech && (Array.isArray(game.speeches) ? game.speeches : []).find((s: {id?: string}) => String(s.id) === a.speech)?.name;

	const card = a && (
		<CardPage note={chapterOf(a) ? `Объявление, глава ${chapterOf(a)}` : 'Объявление'} testId="announce-card" title={a.name}>
			{bad(a) && <p className="kk-notice">{bad(a)}.</p>}
			{a.text.trim() && a.view !== 'none' && <div className={`kk-terminal-card ${a.view === 'line' ? 'kk-line' : ''}`}>{plain(a.text)}</div>}
			<dl className="kk-facts kk-wide">
				<Fact label="Когда">{when(a, true)}</Fact>
				<Fact label="Голос">
					{a.audio ? (
						<>
							<Listen file={a.audio} folder={folder} label={a.name} volume={a.volume} />
							{a.volume !== 100 && <span className="kk-where"> громкость {a.volume}%</span>}
						</>
					) : speech ? (
						`с телефонов — речь «${speech}»`
					) : (
						'без записи — только текст'
					)}
				</Fact>
				<Fact label="На экране">{a.view === 'none' ? 'ничего не показывается' : a.view === 'line' ? 'строкой, поверх того, что открыто' : 'крупно, на весь терминал'}</Fact>
				<Fact label="Музыка">{a.music === 'pause' ? `затихает; после голоса — ${a.silence} с тишины` : 'играет дальше, голос поверх'}</Fact>
				{a.audio && a.music !== 'pause' && !a.timer && <Fact label="Важность">{a.important ? 'важное — звучит голосом всегда' : gap ? `обычное — голосом не чаще раза в ${gap} мин, иначе только текстом` : 'обычное'}</Fact>}
				{a.timer > 0 && <Fact label="Отсчёт">{`${a.timer} с на верху экрана${a.timerevent ? `; в конце — событие ${names.event(a.timerevent)}` : ''}${a.timergoto ? `; потом экран «${a.timergoto}»` : ''}`}</Fact>}
				{a.done && <Fact label="Когда договорено">{`прислать событие ${names.event(a.done)}`}</Fact>}
			</dl>
			<Causes events={events} ix={ix} names={names} onOpen={onOpen} skip={{id: a.name, kind: 'announce'}} />
			<UseList empty={a.start === 'manual' ? 'Ничто его не запускает: добавьте действие «Объявление» — кнопке, коду или событию.' : undefined} onOpen={onOpen} title="Где его запускают действием" uses={said} />
			{[a.done, a.timerevent].filter(Boolean).map(event => (
				<UseList empty="Никто: событие уходит впустую." key={event} onOpen={onOpen} title={`Что следует за событием ${names.event(event)}`} uses={usesOf(ix, {kind: 'event', name: event}).filter(u => !u.sends)} />
			))}
		</CardPage>
	);

	return (
		<Shell
			add={{label: 'Объявление', run: () => add(a ? chapterOf(a) : 0)}}
			center={
				card || (
					<CardPage testId="announce-card" title={id === settingsKey ? 'Общее для всех объявлений' : 'Объявления'}>
						<p className="kk-empty">Голос корабля и текст на терминале. Каждое звучит один раз за игру, по очереди. Выберите слева или добавьте новое.</p>
						{id === settingsKey && (
							<dl className="kk-facts kk-wide">
								<Fact label="Голосом">{gap ? `короткие — не чаще раза в ${gap} мин: остальные за это время — только текстом` : 'все, без счёта'}</Fact>
								<Fact label="Важных">{String(list.filter(x => x.important).length)}</Fact>
								<Fact label="Коротких с голосом">{String(list.filter(announceShort).length)}</Fact>
							</dl>
						)}
					</CardPage>
				)
			}
			current={a ? keys[at] : id === settingsKey ? settingsKey : undefined}
			empty={list.length ? 'Ничего не нашлось.' : 'Объявлений пока нет.'}
			filters={<Pick all="Отчего угодно" label="Когда звучит" onChange={setStart} options={starts} value={start} />}
			form={
				a ? (
					<>
						{name.note && <p className="kk-notice">{name.note}</p>}
						<AnnounceForm
							gap={gap}
							row={{...a, name: name.shown}}
							set={patch => (patch.name === undefined ? set(patch) : name.set(patch.name))}
							story={story}
						/>
					</>
				) : id === settingsKey ? (
					<RangeField
						hint={`Обычно — ${announceGapDefault}. Важные, с тишиной и с отсчётом звучат всегда. 0 — без счёта.`}
						label="Короткие голосом — не чаще раза в"
						max={60}
						min={0}
						onChange={minutes => draft.set({gap: minutes, list})}
						unit="мин"
						value={gap}
					/>
				) : null
			}
			groups={groups}
			onPick={onPick}
			onSearch={setSearch}
			open={!!q || !!start}
			placeholder="Найти объявление, слова, событие…"
			search={search}
			searchLabel="Найти объявление"
			tools={a && <Tools down={move(1)} onCopy={() => insert({...a, extra: [...a.extra], name: free(`${a.name} — копия`)}, at + 1)} onRemove={remove} onTry={() => onTry(a.name)} up={move(-1)} />}
		/>
	);
};

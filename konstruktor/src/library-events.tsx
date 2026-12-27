// Конструктор СИГНАЛЫ (КН-07): окно «События» — короткие сообщения между терминалом и телефонами: кто каждое присылает
// и кто его ждёт. Само событие отдельно не хранится: его имя пишут там, где присылают и где ждут, — отсюда туда и попадают.

import * as React from 'react';
import type {AppGame} from '../../src/util/signaly/signaly-app';
import {eventHints} from '../../src/util/signaly/signaly-app-late';
import {useDict} from './dict';
import {Fact, GroupList, Row, UseList} from './library';
import {normName} from './model/phone-side';
import {eventsIn, Place, Use, UseIndex, usesOf} from './model/uses';
import {goodName} from './model/wire';

/** Имена, которые шлёт само приложение (победа, поезд, письма…): отправителя в игре у них нет, и это не ошибка. */
const ownKeys = new Set(['own', 'taskDone', 'taskOpen', 'yes', 'no']);

export function appSends(game: AppGame): Set<string> {
	return new Set(eventHints(game).filter(h => !ownKeys.has(h.key)).map(h => normName(h.name)));
}

interface Known {
	name: string;
	sends: Use[];
	waits: Use[];
}

const split = (name: string, uses: Use[]): Known => ({name, sends: uses.filter(u => u.sends), waits: uses.filter(u => !u.sends)});

export const EventsLibrary: React.FC<{
	id?: string;
	ix: UseIndex;
	onOpen: (place: Place) => void;
	onPick: (id: string) => void;
	onTry: (id: string) => void;
}> = ({id, ix, onOpen, onPick, onTry}) => {
	const dict = useDict();
	const [search, setSearch] = React.useState('');
	const q = search.trim().toLowerCase();
	const own = React.useMemo(() => appSends(ix.game), [ix]);
	const all = React.useMemo(() => ix.events.map(name => split(name, usesOf(ix, {kind: 'event', name}))), [ix]);
	const about = (name: string) => goodName(dict.events[name]);
	const lost = (e: Known) => (!e.sends.length && !own.has(normName(e.name)) ? 'Его никто не присылает' : '');
	const row = (e: Known): Row => ({
		bad: lost(e),
		id: e.name,
		note: about(e.name) !== e.name ? about(e.name) : undefined,
		title: e.name
	});
	const found = all.filter(e => !q || [e.name, about(e.name), ...e.sends.map(u => u.title), ...e.waits.map(u => u.title)].some(x => x.toLowerCase().includes(q)));
	const now = all.find(e => normName(e.name) === normName(id));
	const phones = (u: Use) => u.place.kind !== 'screen';
	const both = found.filter(e => [...e.sends, ...e.waits].some(u => !phones(u)));
	const only = found.filter(e => !both.includes(e));

	return (
		<>
			<aside className="kk-left kk-library">
				<div className="kk-column-head kk-stack">
					<input aria-label="Найти событие" className="kk-input" onChange={e => setSearch(e.target.value)} placeholder="Найти событие, экран, правило или задание" value={search} />
				</div>
				<GroupList
					current={now?.name}
					empty="Ничего не нашлось."
					groups={[
						{key: 'both', rows: both.map(row), title: 'Между терминалом и телефонами'},
						{key: 'only', rows: only.map(row), title: 'Только на телефонах'}
					]}
					onPick={onPick}
					open={!!q}
				/>
			</aside>
			<main className="kk-center">
				<div className="kk-card-page" data-testid="event-card">
					<div className="kk-title">
						<h1>{now ? now.name : 'События'}</h1>
						{now && about(now.name) !== now.name && <span className="kk-where">{about(now.name)}</span>}
					</div>
					{now ? (
						<>
							{lost(now) && <p className="kk-notice">Это событие ждут, но его никто не присылает: ни экран, ни код, ни правило.</p>}
							{!now.sends.length && !lost(now) && <p className="kk-empty">Присылает само приложение на телефоне.</p>}
							<UseList onOpen={onOpen} title="Кто присылает" uses={now.sends} />
							<UseList empty="Никто: событие уходит впустую." onOpen={onOpen} title="Кто ждёт" uses={now.waits} />
						</>
					) : (
						<p className="kk-empty">Выберите событие слева: видно, кто его присылает и кто ждёт.</p>
					)}
				</div>
			</main>
			<aside className="kk-right">
				{now && (
					<div className="kk-tools">
						<button className="kk-button kk-main" onClick={() => onTry(now.name)} type="button">
							▶ Попробовать
						</button>
					</div>
				)}
				<div className="kk-scroll">
					<div className="kk-props">
						<dl className="kk-facts">
							<Fact label="Что это">Короткое сообщение с именем: одна сторона его присылает, другая ждёт. Игроки его не видят.</Fact>
							<Fact label="Как создать">Впишите новое имя там, где его присылают («Прислать событие» у кода, задания, правила или на экране), и такое же — там, где ждут.</Fact>
							<Fact label="Как переименовать">Поменяйте имя во всех местах из обоих списков: одно пропущено — связь пропадёт, и событие получит здесь «!».</Fact>
						</dl>
					</div>
				</div>
			</aside>
		</>
	);
};

/** События экрана или события терминала: с кем они его связывают. */
export const PassageEvents: React.FC<{ix: UseIndex; onOpen: (place: Place) => void; passage: {name: string; tags: string[]; text: string}}> = ({ix, onOpen, passage}) => {
	const names = React.useMemo(() => eventsIn(ix, passage), [ix, passage]);

	return (
		<>
			{names.map(name => {
				const uses = usesOf(ix, {kind: 'event', name}).filter(u => !(u.place.kind === 'screen' && u.place.name === passage.name));

				return (
					<div key={name}>
						<UseList empty="Больше никто его не присылает и не ждёт." onOpen={onOpen} title={`Событие «${name}»`} uses={[...uses.filter(u => u.sends), ...uses.filter(u => !u.sends)]} />
						<button className="kk-link" onClick={() => onOpen({id: name, kind: 'event'})} type="button">
							Открыть событие
						</button>
					</div>
				);
			})}
		</>
	);
};

// Конструктор СИГНАЛЫ (КН-08): окна «Правила» (что телефоны делают сами) и «Мини-игры» — список, карточка словами,
// форма та же, что в Twine.

import * as React from 'react';
import {usePhoneL} from '../../src/dialogs/signaly-app/signaly-app-fields';
import {PhoneRuleForm} from '../../src/dialogs/signaly-app/signaly-app-tabs';
import {GameForm} from '../../src/dialogs/signaly-games/signaly-game-form';
import type {AppGame} from '../../src/util/signaly/signaly-app';
import {newGame, normGame} from '../../src/util/signaly/signaly-app-games';
import {newItem} from '../../src/util/signaly/signaly-app-model';
import {CardPage, chapterTitle, Fact, Group, PhoneText, Phrases, Pick, Shell, Tools, UseList} from './library';
import type {RecordsProps} from './library-view';
import {ruleChapter, ruleWhen} from './model/phone-phrases';
import {normName} from './model/phone-side';
import {usesOf} from './model/uses';
import {listEdit} from './use-list';

const actionsOf = (x: AppGame | undefined, key = 'actions'): AppGame[] => (Array.isArray(x?.[key]) ? x![key] : []).filter((a: unknown) => a && typeof a === 'object');
const starts: Array<[string, string]> = [
	['event', 'Событие'],
	['chapter', 'Время главы'],
	['var', 'Счётчик'],
	['phone', 'Сам телефон'],
	['other', 'Другое']
];
const startOf = (r: AppGame) => (starts.some(([k]) => k === (r.on || 'event')) ? String(r.on || 'event') : 'other');

export const RulesLibrary: React.FC<RecordsProps> = p => {
	const {game, id, ix, names, onGame, onOpen, onPick, onTry, refs} = p;
	const l = usePhoneL();
	const [search, setSearch] = React.useState('');
	const [start, setStart] = React.useState('');
	const [person, setPerson] = React.useState('');
	const q = search.trim().toLowerCase();
	const ed = listEdit({game, group: ruleChapter, id, key: 'rules', onGame, onPick, prefix: 'e', uses: 0, what: 'правило'});
	const {x} = ed;
	const sensor = (s: string) => l(`rules.sensors.${s}`);
	const when = (r: AppGame) => ruleWhen(r, names, sensor);
	const add = (chapter: number) => {
		setSearch('');
		setStart('');
		setPerson('');
		ed.add({...newItem.rules(), chapters: chapter ? [chapter] : [], name: 'Новое правило'});
	};
	// Слова действий всех правил — только когда ищут: их больше четырёхсот.
	const words = React.useMemo(() => {
		const out = new Map<unknown, string>();

		if (q) {
			ed.list.forEach(r => out.set(r, `${r.name} ${when(r)} ${actionsOf(r).map(a => Object.values(names.action(a, false)).join(' ')).join(' ')}`.toLowerCase()));
		}
		return out;
	}, [game.rules, !q, names]); // eslint-disable-line
	const about = (r: AppGame) => !person || String(r.acc ?? '') === person || (r.who ?? []).includes?.(person) || actionsOf(r).some(a => [a.to, a.accs].some(v => Array.isArray(v) && v.includes(person)));
	const chapters = [0, ...new Set([...refs.chapters.map(c => c.n), ...ed.list.map(ruleChapter).filter(Boolean)])].sort((a, b) => (a || 99) - (b || 99));
	const groups: Group[] = chapters.map(n => ({
		addLabel: n ? `Новое правило в главе ${n}` : 'Новое правило для любой главы',
		key: String(n),
		onAdd: () => add(n),
		rows: ed.list
			.filter(r => ruleChapter(r) === n && (!q || words.get(r)?.includes(q)) && (!start || startOf(r) === start) && about(r))
			.map(r => ({
				bad: actionsOf(r).length ? undefined : 'Правило ничего не делает: действий нет',
				id: String(r.id),
				note: when(r).replace(/, только в главе \d$/, ''),
				title: String(r.name || 'Без названия').replace(new RegExp(`^глава ${n}: `, 'i'), '')
			})),
		title: n ? chapterTitle(refs.chapters, n) : 'В любой главе'
	}));
	const events = [...new Set(actionsOf(x).filter(a => a.type === 'event' && a.name).map(a => String(a.name)))];
	const vars = [...new Set(actionsOf(x).filter(a => a.type === 'term' && a.name).map(a => String(a.name)))];
	const notMe = (u: {place: {kind: string; id?: string}}) => !(u.place.kind === 'rule' && u.place.id === id);
	const cause = x?.on === 'var' || x?.on === 'limit' ? usesOf(ix, {kind: 'var', name: String(x.var ?? '')}).filter(u => u.sends && notMe(u)) : (x?.on ?? 'event') === 'event' && x?.event ? usesOf(ix, {kind: 'event', name: String(x.event)}).filter(u => u.sends && notMe(u)) : [];

	return (
		<Shell
			add={{label: 'Правило', run: () => add(x ? ruleChapter(x) : 0)}}
			center={
				x ? (
					<CardPage note={ruleChapter(x) ? `Правило, глава ${ruleChapter(x)}` : 'Правило, в любой главе'} testId="rule-card" title={x.name || 'Без названия'}>
						<dl className="kk-facts kk-wide">
							<Fact label="Срабатывает">{when(x)}</Fact>
							<Fact label="Что делает">{actionsOf(x).length ? <Phrases items={actionsOf(x).map(a => names.action(a, false))} /> : <p className="kk-notice">Ничего: добавьте действие справа.</p>}</Fact>
						</dl>
						{(x.event || x.var) && ['event', 'limit', 'var'].includes(x.on || 'event') && (
							<UseList
								empty={x.on === 'event' || !x.on ? 'Это событие никто не присылает — кроме, может быть, самого приложения.' : 'Этот счётчик никто не меняет.'}
								onOpen={onOpen}
								title={x.on === 'event' || !x.on ? `Кто присылает ${names.event(x.event)}` : `Кто меняет счётчик ${names.variable(x.var)}`}
								uses={cause}
							/>
						)}
						{events.map(name => (
							<UseList
								empty="Никто: событие уходит впустую."
								key={name}
								onOpen={onOpen}
								title={`Что следует за событием ${names.event(name)}`}
								uses={usesOf(ix, {kind: 'event', name}).filter(u => !u.sends && notMe(u))}
							/>
						))}
						{vars
							.filter(name => normName(name) !== normName(x.var))
							.map(name => (
								<UseList key={`$${name}`} onOpen={onOpen} title={`Кто следит за счётчиком ${names.variable(name)}`} uses={usesOf(ix, {kind: 'var', name}).filter(u => !u.sends && notMe(u))} />
							))}
					</CardPage>
				) : (
					<CardPage title="Правила">
						<p className="kk-empty">Правило — то, что телефоны делают сами: «пришло событие — открыть файл», «прошло 10 минут — авария». Выберите слева или добавьте новое.</p>
					</CardPage>
				)
			}
			current={id}
			empty={ed.list.length ? 'Ничего не нашлось.' : 'Правил пока нет.'}
			filters={
				<>
					<Pick all="Что угодно" label="Отчего срабатывает" onChange={setStart} options={starts} value={start} />
					<Pick all="Все персонажи" label="Кого касается" onChange={setPerson} options={refs.accounts.map(a => [a.id, a.name || a.num])} value={person} />
				</>
			}
			form={x ? <PhoneRuleForm key={id} rule={x} set={ed.set} /> : null}
			groups={groups}
			onPick={onPick}
			onSearch={setSearch}
			open={!!q || !!start || !!person}
			placeholder="Найти правило, событие, файл…"
			search={search}
			searchLabel="Найти правило"
			tools={x && <Tools down={ed.down} onCopy={ed.copy} onRemove={ed.remove} onTry={() => onTry(id!)} up={ed.up} />}
		/>
	);
};

/* ----- Мини-игры ----- */

export const GamesLibrary: React.FC<RecordsProps> = p => {
	const {game, id, ix, names, onGame, onOpen, onPick, onTry} = p;
	const l = usePhoneL();
	const [search, setSearch] = React.useState('');
	const q = search.trim().toLowerCase();
	const uses = id ? usesOf(ix, {id, kind: 'game'}) : [];
	const ed = listEdit({game, group: g => g.kind, id, key: 'games', onGame, onPick, prefix: 'mg', uses: uses.length, what: 'мини-игру'});
	const x: AppGame | undefined = ed.x && {...normGame(ed.x), name: ed.x.name};
	/** «Круг», «Провода»: пояснение в скобках — в форме справа. */
	const kind = (g: AppGame) => l(`games.kinds.${g.kind || 'voice2'}`).replace(/ \(.*$/, '').replace(/^./, c => c.toUpperCase());
	const kinds = [...new Set(ed.list.map(g => String(g.kind || 'voice2')))].sort((a, b) => kind({kind: a}).localeCompare(kind({kind: b}), 'ru'));
	const add = () => {
		setSearch('');
		ed.add({...newGame(), name: 'Новая мини-игра'});
	};
	const step = (key: string) => actionsOf(x, key).map(a => names.action(a, true));
	const secs = (n: unknown) => (Number(n) >= 60 ? `${Math.floor(Number(n) / 60)} мин${Number(n) % 60 ? ` ${Number(n) % 60} с` : ''}` : `${n} с`);

	return (
		<Shell
			add={{label: 'Игра', run: add}}
			center={
				x ? (
					<CardPage note={`Мини-игра «${kind(x)}»`} testId="game-card" title={x.name || 'Без названия'}>
						<div className="kk-card-cols">
							<div aria-label="Как на телефоне" className="kk-phone-card" role="group">
								<h3>{x.title || 'БЕЗ ЗАГОЛОВКА'}</h3>
								{x.okText && (
									<p>
										<b>Победа:</b> <PhoneText text={x.okText} />
									</p>
								)}
								{x.failText && (
									<p>
										<b>Провал:</b> <PhoneText text={x.failText} />
									</p>
								)}
							</div>
							<dl className="kk-facts">
								<Fact label="Кто играет">{(x.partners ?? []).length ? `вместе: ${names.people(x.partners)}` : 'один, кто запустил'}</Fact>
								<Fact label="Сложность">
									{[
										Number(x.stages) > 1 ? `этапов — ${x.stages}` : 'один этап',
										Number(x.maxErr) ? `ошибок можно ${x.maxErr}` : '',
										Number(x.stageSec) ? `на этап ${secs(x.stageSec)}` : '',
										Number(x.totalSec) ? `всего ${secs(x.totalSec)}` : ''
									]
										.filter(Boolean)
										.join(', ')}
								</Fact>
								<Fact label="Повтор">{l(`games.repeats.${x.repeat || 'any'}`)}</Fact>
								<Fact label="При победе">{step('okActions').length ? <Phrases items={step('okActions')} /> : 'только надпись'}</Fact>
								{step('failActions').length > 0 && (
									<Fact label="При провале">
										<Phrases items={step('failActions')} />
									</Fact>
								)}
								{step('errActions').length > 0 && (
									<Fact label="При ошибке">
										<Phrases items={step('errActions')} />
									</Fact>
								)}
							</dl>
						</div>
						<UseList empty="Её пока никто не запускает: ни код, ни правило, ни поломка." onOpen={onOpen} title="Где используется" uses={uses} />
						{[...new Set(['okActions', 'failActions', 'errActions'].flatMap(k => actionsOf(x, k)).filter(a => a.type === 'event' && a.name).map(a => String(a.name)))].map(name => (
							<UseList key={name} onOpen={onOpen} title={`Что следует за событием ${names.event(name)}`} uses={usesOf(ix, {kind: 'event', name}).filter(u => !u.sends)} />
						))}
					</CardPage>
				) : (
					<CardPage title="Мини-игры">
						<p className="kk-empty">Выберите мини-игру слева или добавьте новую. Запускают её код, правило, задание или поломка.</p>
					</CardPage>
				)
			}
			current={id}
			empty={ed.list.length ? 'Ничего не нашлось.' : 'Мини-игр пока нет.'}
			form={x ? <GameForm key={id} set={ed.set} x={x} /> : null}
			groups={kinds.map(k => ({
				key: k,
				rows: ed.list
					.filter(g => String(g.kind || 'voice2') === k && (!q || [g.name, g.title, g.okText, g.failText].some(s => String(s ?? '').toLowerCase().includes(q))))
					.map(g => ({id: String(g.id), note: String(g.title ?? ''), title: String(g.name || g.title || 'Без названия')})),
				title: kind({kind: k})
			}))}
			onPick={onPick}
			onSearch={setSearch}
			open={!!q}
			placeholder="Найти мини-игру или слово в ней"
			search={search}
			searchLabel="Найти мини-игру"
			tools={x && <Tools down={ed.down} onCopy={ed.copy} onRemove={ed.remove} onTry={() => onTry(id!)} up={ed.up} />}
		/>
	);
};

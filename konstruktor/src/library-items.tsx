// Конструктор СИГНАЛЫ (КН-08): окна «Предметы» и «Отсеки» — список, карточка словами, форма та же, что в Twine.

import * as React from 'react';
import {RoomForm, newRoom, RoomPoints} from '../../src/dialogs/signaly-app/signaly-app-rooms-tab';
import {BaseToolForm, DeviceForm} from '../../src/dialogs/signaly-app/signaly-app-tabs';
import type {AppGame} from '../../src/util/signaly/signaly-app';
import {appIconKey, baseTools, newItem, parseObject, withMenuIcon} from '../../src/util/signaly/signaly-app-model';
import {roomStart} from '../../src/util/signaly/signaly-app-rooms';
import {CardPage, chapterTitle, Fact, Group, PhoneText, Phrases, Pick, QrPicture, Shell, Tools, UseList} from './library';
import type {RecordsProps} from './library-view';
import {roomWords} from './model/phone-phrases';
import {usesOf} from './model/uses';
import {listEdit} from './use-list';

const has = (x: AppGame, q: string, ...keys: string[]) => !q || keys.some(k => String(x[k] ?? '').toLowerCase().includes(q));
const chapterOf = (x: AppGame) => Math.max(1, Number(x.chapter) || 1);
const toolNames: Record<string, string> = {look: 'Осмотреть', spec: 'Особое', use: 'Использовать'};

/* ----- Предметы и инструменты ----- */

export const ItemsLibrary: React.FC<RecordsProps> = p => {
	const {game, id, ix, names, onGame, onOpen, onPick, onTable, onTry, refs, table} = p;
	const [search, setSearch] = React.useState('');
	const [person, setPerson] = React.useState('');
	const q = search.trim().toLowerCase();
	const base = baseTools.find(t => t.id === id);
	const uses = id ? usesOf(ix, {id, kind: 'item'}) : [];
	const ed = listEdit({
		game,
		group: chapterOf,
		id,
		key: 'apps',
		onGame,
		onPick,
		prefix: 'p',
		uses: uses.length,
		what: 'предмет',
		// Вместе с предметом уходит и его значок.
		without: (g, x) => withMenuIcon(g, appIconKey(x.id), undefined)
	});
	const {x} = ed;
	const add = (chapter: number) => {
		setSearch('');
		setPerson('');
		ed.add({...newItem.apps(), chapter, hint: 'Наведите на QR-код', name: 'Новый предмет', who: person ? [person] : []});
	};
	const chapters = [...new Set([...refs.chapters.map(c => c.n), ...ed.list.map(chapterOf)])].sort((a, b) => a - b);
	const groups: Group[] = [
		...(q || person ? [] : [{key: 'base', plain: true, rows: baseTools.map(t => ({id: t.id, note: 'есть у каждого', title: toolNames[t.id]})), title: 'Главные предметы'}]),
		...chapters.map(n => ({
			addLabel: `Новый предмет в главе ${n}`,
			key: String(n),
			onAdd: () => add(n),
			rows: ed.list
				.filter(a => chapterOf(a) === n && has(a, q, 'name', 'title', 'desc', 'voice') && (!person || (a.who ?? []).includes(person)))
				.map(a => ({id: String(a.id), note: [names.people(a.who, 'все'), a.key ? 'ключ' : '', a.start === false ? 'сначала нет' : ''].filter(Boolean).join(' · '), title: String(a.name || 'Без названия')})),
			title: chapterTitle(refs.chapters, n)
		}))
	];
	const givers = uses.filter(u => /даёт/.test(u.how));
	const rest = uses.filter(u => !givers.includes(u));
	const limits = x
		? [
				Number(x.uses) > 0 ? `хватит на ${x.uses} раз${x.gone ? ', потом пропадёт' : ''}` : '',
				x.hidden ? 'скрыт: появляется только по коду' : '',
				Number(x.steady) > 0 ? `держать ровно ${x.steady} с` : '',
				x.give ? `можно передать другому${x.price?.var ? ` — за ${x.price.n || 1} × ${names.variable(x.price.var)}` : ''}` : ''
		  ].filter(Boolean)
		: [];
	const tool = base && (game.tools?.[base.id] ?? {});

	return (
		<Shell
			add={{label: 'Предмет', run: () => add(x ? chapterOf(x) : 1)}}
			center={
				x ? (
					<CardPage note={`${x.key ? 'Ключевой предмет' : 'Предмет'}, глава ${chapterOf(x)}`} testId="item-card" title={x.name || 'Без названия'}>
						<div className="kk-card-cols">
							<div aria-label="Как на телефоне" className="kk-phone-card" role="group">
								<h3>{x.title || x.name || 'ПРЕДМЕТ'}</h3>
								<p>{x.desc ? <PhoneText text={x.desc} /> : <i>Описания по «?» пока нет.</i>}</p>
								{x.hint && <p className="kk-dim">{x.hint}</p>}
							</div>
							<dl className="kk-facts">
								<Fact label="У кого">{names.people(x.who, 'у всех')}</Fact>
								<Fact label="Когда">
									{`с главы ${chapterOf(x)}${Number(x.till) ? ` по главу ${x.till}` : ''}`}
									{x.start === false && (givers.length ? '; сам не появляется — его дают' : <p className="kk-notice">Сам не появляется, и пока его никто не даёт: ни код, ни правило, ни задание.</p>)}
								</Fact>
								{limits.length > 0 && <Fact label="Как пользуются">{limits.join('; ')}</Fact>}
								{x.voice && <Fact label="Голосом">«{x.voice}»</Fact>}
								{x.unknown && (
									<Fact label="Не тот код">
										<PhoneText text={x.unknown} />
									</Fact>
								)}
							</dl>
						</div>
						<UseList onOpen={onOpen} title="Кто его даёт" uses={givers} />
						<UseList empty="Ни один QR-код и ни одно задание этого предмета не ждут." onOpen={onOpen} title="Где используется" uses={rest} />
					</CardPage>
				) : base ? (
					<CardPage note="Главный предмет — есть у каждого" testId="item-card" title={toolNames[base.id]}>
						<div className="kk-card-cols">
							<div aria-label="Как на телефоне" className="kk-phone-card" role="group">
								<h3>{base.name}</h3>
								<p>{tool!.desc ? <PhoneText text={tool!.desc} /> : <i>Описание — обычное, из приложения.</i>}</p>
							</div>
							<dl className="kk-facts">
								<Fact label="Голосом">{tool!.voice ? `«${tool!.voice}»` : 'обычная команда'}</Fact>
							</dl>
						</div>
						<UseList empty="Кодов для него пока нет." onOpen={onOpen} title="Где используется" uses={uses} />
					</CardPage>
				) : (
					<CardPage title="Предметы">
						<p className="kk-empty">Выберите предмет слева или добавьте новый. Всё это лежит у игроков в «ИНВ».</p>
					</CardPage>
				)
			}
			current={id}
			empty={ed.list.length ? 'Ничего не нашлось.' : 'Предметов пока нет.'}
			filters={<Pick all="Все персонажи" label="Чьи предметы" onChange={setPerson} options={refs.accounts.map(a => [a.id, a.name || a.num])} value={person} />}
			form={
				x ? (
					<DeviceForm game={game} index={(game.apps as AppGame[]).findIndex(a => String(a?.id) === id)} key={id} setGame={onGame} setTable={onTable} table={table} />
				) : base ? (
					<BaseToolForm game={game} id={base.id} key={base.id} setGame={onGame} />
				) : null
			}
			groups={groups}
			onPick={onPick}
			onSearch={setSearch}
			open={!!q || !!person}
			placeholder="Найти предмет или слово в нём"
			search={search}
			searchLabel="Найти предмет"
			tools={x ? <Tools down={ed.down} onCopy={ed.copy} onRemove={ed.remove} onTry={() => onTry(id!)} up={ed.up} /> : base ? <Tools onTry={() => onTry(base.id)} /> : undefined}
		/>
	);
};

/* ----- Отсеки ----- */

export const RoomsLibrary: React.FC<RecordsProps> = p => {
	const {game, id, ix, names, onGame, onOpen, onPick, onTable, onTry, refs, table} = p;
	const [search, setSearch] = React.useState('');
	const q = search.trim().toLowerCase();
	const points = (room: string) => table.codes.filter(c => c.phone && c.phone.includes(`"${room}"`) && parseObject(c.phone)?.room === room);
	const uses = id ? usesOf(ix, {id, kind: 'room'}) : [];
	const ed = listEdit({game, group: r => !!r.owner, id, key: 'rooms', onGame, onPick, prefix: 'rm', uses: uses.length, what: 'отсек'});
	const {x} = ed;
	const add = () => {
		setSearch('');
		ed.add(newRoom(game, table, 'Новый отсек'));
	};
	const row = (r: AppGame) => ({id: String(r.id), note: `${roomWords[roomStart(r, 1)] ?? ''}${points(String(r.id)).length ? ` · кодов внутри: ${points(String(r.id)).length}` : ''}`, title: String(r.name || 'Без названия')});
	const shown = ed.list.filter(r => has(r, q, 'name', 'code', 'text', 'lockedText', 'unknownText'));
	const inside = uses.filter(u => u.what === 'QR-код' && /внутри/.test(u.how));
	const breaks: AppGame[] = Array.isArray(x?.breakActions) ? x!.breakActions : [];

	return (
		<Shell
			add={{label: 'Отсек', run: add}}
			center={
				x ? (
					<CardPage note={x.owner ? `Каюта, хозяин — ${names.people([x.owner])}` : 'Отсек'} testId="room-card" title={x.name || 'Без названия'}>
						<div className="kk-card-cols">
							<div className="kk-qr-side">{x.code ? <QrPicture code={String(x.code)} name={String(x.name || 'Отсек')} /> : <p className="kk-notice">Кода на двери пока нет — впишите справа.</p>}</div>
							<dl className="kk-facts">
								<Fact label="Состояние">
									{refs.chapters.length ? refs.chapters.map(c => `глава ${c.n} — ${roomWords[roomStart(x, c.n)] ?? roomStart(x, c.n)}`).join(', ') : roomWords[roomStart(x, 1)]}
								</Fact>
								<Fact label="Пока закрыт">
									<PhoneText text={x.lockedText || 'обычная надпись «заблокировано»'} />
								</Fact>
								<Fact label="Когда открыт">{x.text ? <PhoneText text={x.text} /> : 'без описания: «ничего примечательного»'}</Fact>
								{x.unknownText && (
									<Fact label="Неизвестный">
										<PhoneText text={x.unknownText} />
									</Fact>
								)}
								{x.owner && <Fact label="Если проникнуть">{breaks.length ? <Phrases items={breaks.map(a => names.action(a, true))} /> : 'только отметка в журнале'}</Fact>}
							</dl>
						</div>
						<UseList empty="Кодов внутри пока нет." onOpen={onOpen} title="QR-коды внутри" uses={inside.map(u => ({...u, how: ''}))} />
						<UseList empty="Состояние меняется только по главам." onOpen={onOpen} title="Где используется" uses={uses.filter(u => !inside.includes(u))} />
						<div className="kk-props kk-points">
							<RoomPoints game={game} key={id} room={x} setTable={onTable} table={table} />
						</div>
					</CardPage>
				) : (
					<CardPage title="Отсеки">
						<p className="kk-empty">Выберите отсек слева или добавьте новый: на карте телефонов и на двери — один и тот же.</p>
					</CardPage>
				)
			}
			current={id}
			empty={ed.list.length ? 'Ничего не нашлось.' : 'Отсеков пока нет.'}
			form={x ? <RoomForm key={id} room={x} set={ed.set} /> : null}
			groups={[
				{key: 'rooms', rows: shown.filter(r => !r.owner).map(row), title: 'Отсеки'},
				{key: 'cabins', rows: shown.filter(r => r.owner).map(row), title: 'Каюты'}
			]}
			onPick={onPick}
			onSearch={setSearch}
			open={!!q}
			placeholder="Найти отсек или слово в нём"
			search={search}
			searchLabel="Найти отсек"
			tools={x && <Tools down={ed.down} onCopy={ed.copy} onRemove={ed.remove} onTry={() => onTry(id!)} up={ed.up} />}
		/>
	);
};

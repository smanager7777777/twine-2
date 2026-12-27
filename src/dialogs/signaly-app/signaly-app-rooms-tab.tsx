// «Twine СИГНАЛЫ 2», экспресс Т18 (К5; 06, 173, 411, 621, 874, 888; app/05, П-152): вкладка «Отсеки» — отсек, его QR и статусы по
// главам, чужая каюта и таблица «точка × персонаж»: что увидит каждый, отсканировав QR внутри отсека.

import * as React from 'react';
import {AppGame} from '../../util/signaly/signaly-app';
import {jsonText} from '../../util/signaly/signaly-app';
import {parseObject, randomDigits, uid} from '../../util/signaly/signaly-app-model';
import {normRoom, roomStart, roomStatuses} from '../../util/signaly/signaly-app-rooms';
import type {CodeTable, TableCode} from '../../util/signaly/signaly-codes';
import {ChoiceField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {accountLabel, AppActions, AppRefsContext, AreaInput, ItemList, usePhoneL} from './signaly-app-fields';
import {phoneEntry, TabProps, usedCodes} from './signaly-app-tabs';

/* eslint-disable @typescript-eslint/no-explicit-any */

const phoneOf = (e: TableCode) => (e.where === 'phone' || e.where === 'both' ? parseObject(e.phone) : undefined);
const listOf = (x: unknown): any[] => (Array.isArray(x) ? x : []);

/** Ответ точки для одного персонажа с этой главы (особый ответ кода), '' — убрать; undefined у остальных полей не трогается. */
export function withPointAnswer(data: AppGame, acc: string, chapter: number, answer: string): AppGame {
	const variants = listOf(data.variants);
	const own = (v: AppGame) => listOf(v.who).length === 1 && String(v.who[0]) === acc && (Number(v.chapter) || 1) === chapter;
	const at = variants.findIndex(own);

	if (at < 0) {
		return answer ? {...data, variants: [...variants, {id: uid('w'), who: [acc], chapter, answer, answers: [], order: 'seq', opens: []}]} : data;
	}
	if (!answer && !listOf(variants[at].answers).length && !listOf(variants[at].opens).length) {
		return {...data, variants: variants.filter((_, i) => i !== at)};
	}
	return {...data, variants: variants.map((v, i) => (i === at ? {...v, answer} : v))};
}

export function pointAnswer(data: AppGame, acc: string, chapter: number): string {
	const v = listOf(data.variants).find(x => listOf(x.who).length === 1 && String(x.who[0]) === acc && (Number(x.chapter) || 1) === chapter);

	return String(v?.answer ?? '');
}

const freeCode = (game: AppGame, table: CodeTable) => randomDigits(6, usedCodes(game, table));

/** Новый отсек — с кодом, которого в игре ещё нет. */
export const newRoom = (game: AppGame, table: CodeTable, name: string): AppGame => ({id: uid('rm'), name, code: freeCode(game, table), status: 'locked', byCh: {}});

/** Отсек без таблицы точек (Конструктор-08: та же форма — в окне «Отсеки»). */
export const RoomForm: React.FC<{room: AppGame; set: (patch: AppGame) => void}> = ({room, set}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const r = normRoom(room);
	const area = (key: string, hint = false) => <AreaInput hint={hint ? l(`rooms.${key}Hint`) : undefined} label={l(`rooms.${key}`)} onChange={v => set({[key]: v})} rich value={r[key]} />;

	return (
		<>
			<TextField label={l('rooms.name')} onChange={name => set({name})} value={r.name} />
			<TextField hint={l('rooms.codeHint')} label={l('rooms.code')} onChange={code => set({code})} value={r.code} />
			<ChoiceField hint={l('rooms.statusHint')} label={l('rooms.status')} onChange={status => set({status})} options={roomStatuses.map(value => ({label: l(`rooms.st.${value}`), value}))} value={r.status} />
			{refs.chapters.slice(1).map(c => (
				<ChoiceField
					key={c.n}
					label={l('rooms.byCh', {n: c.n})}
					onChange={v => {
						const byCh = {...r.byCh};

						if (v) {
							byCh[c.n] = v;
						} else {
							delete byCh[c.n];
						}
						set({byCh});
					}}
					options={[{label: l('rooms.same'), value: ''}, ...roomStatuses.map(value => ({label: l(`rooms.st.${value}`), value}))]}
					value={String(r.byCh[c.n] ?? '')}
				/>
			))}
			{area('unknownText', true)}
			{area('lockedText', true)}
			{area('text', true)}
			<ChoiceField
				hint={l('rooms.ownerHint')}
				label={l('rooms.owner')}
				onChange={owner => set({owner})}
				options={[
					{label: l('rooms.ownerNone'), value: ''},
					...(r.owner && !refs.accounts.some(a => a.id === r.owner) ? [{label: l('rooms.ownerGone', {id: r.owner}), value: r.owner}] : []),
					...refs.accounts.map(a => ({label: accountLabel(a), value: a.id}))
				]}
				value={r.owner}
			/>
			{r.owner && (
				<>
					<h5 className="signaly-block-subtitle">{l('rooms.break')}</h5>
					<div className="signaly-field-hint">{l('rooms.breakHint', {id: r.id})}</div>
					<AppActions actions={r.breakActions} onChange={breakActions => set({breakActions})} self />
				</>
			)}
			<TextField label={l('rooms.note')} onChange={note => set({note})} value={r.note} />
		</>
	);
};

/** «Точка × персонаж»: что увидит каждый, отсканировав QR внутри отсека. */
export const RoomPoints: React.FC<{game: AppGame; room: AppGame; setTable: (table: CodeTable) => void; table: CodeTable}> = ({game, room: r, setTable, table}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const [chapter, setChapter] = React.useState(1);
	const points = table.codes.map((e, at) => ({e, at, data: phoneOf(e)})).filter(x => x.data?.room === r.id);
	const setPoint = (at: number, data: AppGame) => setTable({...table, codes: table.codes.map((e, k) => (k === at ? {...e, phone: jsonText(data)} : e))});
	const free = () => freeCode(game, table);

	return (
		<>
				<h3>{l('rooms.points', {n: points.length})}</h3>
				<div className="signaly-field-hint">{l('rooms.pointsHint')}</div>
				{refs.chapters.length > 1 && points.length > 0 && (
					<ChoiceField label={l('rooms.pointsChapter')} onChange={v => setChapter(Number(v))} options={refs.chapters.map(c => ({label: `${c.n}. ${c.name}`, value: String(c.n)}))} value={String(chapter)} />
				)}
				{points.length > 0 && (
					<div className="signaly-rooms-table">
						<table className="signaly-phone-table">
							<thead>
								<tr>
									<th>{l('rooms.point')}</th>
									<th>{l('rooms.everyone')}</th>
									{refs.accounts.map(a => (
										<th key={a.id}>{accountLabel(a)}</th>
									))}
								</tr>
							</thead>
							<tbody>
								{points.map(({at, data, e}) => (
									<tr key={at}>
										<td>
											<b>{e.code || '—'}</b>
											<div>{e.label}</div>
											<div className="signaly-field-hint">{l(`rooms.st.${data!.roomSt || 'open'}`)}</div>
										</td>
										<td>
											<textarea aria-label={l('rooms.cellAll', {code: e.code})} onChange={x => setPoint(at, {...data, answer: x.target.value})} rows={3} value={String(data!.answer ?? '')} />
										</td>
										{refs.accounts.map(a => (
											<td key={a.id}>
												<textarea
													aria-label={l('rooms.cell', {code: e.code, name: accountLabel(a)})}
													onChange={x => setPoint(at, withPointAnswer(data!, a.id, chapter, x.target.value))}
													placeholder={l('rooms.cellSame')}
													rows={3}
													value={pointAnswer(data!, a.id, chapter)}
												/>
											</td>
										))}
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
				<div className="signaly-sound-actions">
					<button className="signaly-button" onClick={() => setTable({...table, codes: [...table.codes, phoneEntry(free(), l('rooms.pointNew', {n: points.length + 1}), {room: r.id})]})} type="button">
						{l('rooms.addPoint')}
					</button>
				</div>
		</>
	);
};

export const RoomsTab: React.FC<TabProps> = ({game, sel, setGame, setSel, setTable, table}) => {
	const l = usePhoneL();
	const rooms = listOf(game.rooms);
	const i = Math.min(sel.rooms ?? 0, Math.max(0, rooms.length - 1));
	const r = rooms[i];

	return (
		<>
			<div className="signaly-phone-split">
				<div className="signaly-phone-list">
					<div className="signaly-field-hint">{l('rooms.intro')}</div>
					<ItemList
						addLabel={l('rooms.add')}
						confirmDelete={x => l('confirmDelete', {name: x.name})}
						items={rooms}
						label={x => (
							<>
								{String(x.name ?? '')}
								<span className="signaly-sound-file">{l(`rooms.st.${roomStart(x, 1)}`)}</span>
							</>
						)}
						onAdd={() => {
							setGame({...game, rooms: [...rooms, newRoom(game, table, l('rooms.newName', {n: rooms.length + 1}))]});
							setSel('rooms', rooms.length);
						}}
						onChange={next => setGame({...game, rooms: next})}
						onSelect={k => setSel('rooms', k)}
						selected={i}
					/>
				</div>
				{r && (
					<div className="signaly-phone-form">
						<RoomForm room={r} set={patch => setGame({...game, rooms: rooms.map((x, k) => (k === i ? {...x, ...patch} : x))})} />
					</div>
				)}
			</div>
			{r && <RoomPoints game={game} room={r} setTable={setTable} table={table} />}
		</>
	);
};

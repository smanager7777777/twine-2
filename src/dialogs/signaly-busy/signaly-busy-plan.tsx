// «Twine СИГНАЛЫ 2», экспресс Т29: список «Терминал и общие сцены» окна «Карта занятости» — что и когда терминал посылает сам и на
// сколько минут собирает всех у экрана. Хранится в пакете (game.termPlan; телефоны не читают); прогон берёт список прямо из окна.

import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {PlanRow} from '../../util/signaly/signaly-app-run';

export interface SignalyBusyPlanProps {
	chapter: number;
	/** Подсказки названий событий. */
	events: string[];
	/** События, которых пакет не посылает и которых нет в списке: название и минута, когда их прислал прогон. */
	missing: Array<{name: string; at?: number}>;
	onChange: (plan: PlanRow[]) => void;
	people: Array<{id: string; name: string}>;
	plan: PlanRow[];
}

export const SignalyBusyPlan: React.FC<SignalyBusyPlanProps> = ({chapter, events, missing, onChange, people, plan}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.busy.plan.${key}`, options);
	const listId = 'signaly-busy-plan-events';
	const rows = plan.map((row, i) => ({row, i})).filter(x => x.row.ch === chapter);
	const set = (i: number, patch: Partial<PlanRow>) => onChange(plan.map((r, k) => (k === i ? {...r, ...patch} : r)));
	const text = (i: number, key: 'after' | 'event' | 'title', placeholder = '') => (
		<input
			aria-label={l(key)}
			list={key === 'title' ? undefined : listId}
			onChange={e => set(i, {[key]: e.target.value})}
			placeholder={placeholder}
			type="text"
			value={plan[i][key]}
		/>
	);
	const num = (i: number, key: 'min' | 'takes') => (
		<input aria-label={l(key)} min={0} onChange={e => set(i, {[key]: Math.max(0, Number(e.target.value) || 0)})} type="number" value={plan[i][key]} />
	);
	const add = (more: Array<Partial<PlanRow>>) => onChange([...plan, ...more.map(x => ({ch: chapter, after: '', min: 0, event: '', title: '', takes: 0, who: [], ...x}))]);

	return (
		<details className="signaly-busy-plan">
			<summary>{l('head', {n: chapter, count: rows.length})}</summary>
			<p className="signaly-field-hint">{l('intro')}</p>
			<datalist id={listId}>
				{events.map(x => (
					<option key={x} value={x} />
				))}
			</datalist>
			{rows.length > 0 && (
				<table>
					<thead>
						<tr>
							{['after', 'min', 'event', 'title', 'takes', 'who'].map(key => (
								<th key={key}>{l(key)}</th>
							))}
							<th />
						</tr>
					</thead>
					<tbody>
						{rows.map(({row, i}) => (
							<tr key={i}>
								<td>{text(i, 'after', l('start'))}</td>
								<td>{num(i, 'min')}</td>
								<td>{text(i, 'event')}</td>
								<td>{text(i, 'title')}</td>
								<td>{num(i, 'takes')}</td>
								<td>
									<select
										aria-label={l('who')}
										onChange={e => set(i, {who: e.target.value === '*' ? row.who : e.target.value ? [e.target.value] : []})}
										value={row.who.length > 1 ? '*' : (row.who[0] ?? '')}
									>
										<option value="">{l('all')}</option>
										{people.map(p => (
											<option key={p.id} value={p.id}>
												{p.name}
											</option>
										))}
										{row.who.length > 1 && <option value="*">{row.who.map(id => people.find(p => p.id === id)?.name ?? id).join(', ')}</option>}
									</select>
								</td>
								<td>
									<button aria-label={l('remove')} className="signaly-button" onClick={() => onChange(plan.filter((_, k) => k !== i))} title={l('remove')} type="button">
										✕
									</button>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			)}
			<div className="signaly-sound-actions">
				<button className="signaly-button" onClick={() => add([{}])} type="button">
					{l('add')}
				</button>
				{missing.length > 0 && (
					<button className="signaly-button" onClick={() => add(missing.map(x => ({min: x.at ?? 0, event: x.name})))} type="button">
						{l('addMissing', {n: missing.length})}
					</button>
				)}
			</div>
		</details>
	);
};

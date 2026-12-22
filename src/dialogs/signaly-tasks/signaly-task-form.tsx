// «Twine СИГНАЛЫ 2»: форма задания окна «Задания» (Терминал-09, блок К6-а; Т74-22 а). Поля — как вкладка
// «Задания» редактора приложения («Поля для Twine» — app/05, П-138): game.tasks[] (normTask — signaly-app-tasks.ts).
// Терминал-10 (К6-б, П-140): у задания «одному» — «Назначает», «Сколько назначить», «Влияние за назначение»;
// Терминал-11 (П-142…П-144): «только нижним», «В конце главы», «необязательно», «особое», «При получении — действия»;
// ошибки задания — над формой (Т81-5 а).
// Терминал-12 (П-146; Т85-24 в): «Действует до главы», «Случайное» у действий награды, срок главы у «Не позже»;
// у награды задания «вместе» и «одному» нескольким — галочка «Всем участникам задания» (Т78-4 в, поле co).

import * as React from 'react';
import {AppGame} from '../../util/signaly/signaly-app';
import {afterChoices, taskAsgBy, taskEnds, taskHasCo, taskInfKinds, taskLabel, taskModes, taskOpens, taskViews} from '../../util/signaly/signaly-app-tasks';
import {CheckField, ChoiceField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {AccountsField, AppActions, AreaInput, ChapterField, Checks, NumField, usePhoneL} from '../signaly-app/signaly-app-fields';

export interface TaskFormProps {
	/** Ошибки и предупреждения этого задания (как в «Проверке истории»). */
	problems?: Array<{level: 'error' | 'warn'; text: string}>;
	/** Срок «не позже» по умолчанию, который возьмёт это задание (0 — свой есть, не нужен или у главы не задан). */
	chapterMin?: number;
	/** Все задания (для «после заданий»). */
	tasks: AppGame[];
	x: AppGame;
	set: (patch: AppGame) => void;
}

export const TaskForm: React.FC<TaskFormProps> = ({chapterMin, problems, set, tasks, x}) => {
	const l = usePhoneL();
	const after: string[] = Array.isArray(x.after) ? x.after.map(String) : [];

	return (
		<>
			{!!problems?.length && (
				<ul className="signaly-tasks-problems" role="alert">
					{problems.map((p, i) => (
						<li className={p.level} key={i}>
							{p.text}
						</li>
					))}
				</ul>
			)}
			<fieldset className="signaly-block-row">
				<legend>{l('tasks.task')}</legend>
				<TextField label={l('tasks.title')} onChange={title => set({title})} value={String(x.title ?? '')} />
				<AreaInput label={l('tasks.text')} onChange={text => set({text})} rows={4} value={String(x.text ?? '')} />
				<AreaInput hint={l('tasks.rewardHint')} label={l('tasks.reward')} onChange={reward => set({reward})} rows={2} value={String(x.reward ?? '')} />
				<TextField label={l('tasks.note')} onChange={note => set({note})} value={String(x.note ?? '')} />
				<ChapterField
					label={l('tasks.chapter')}
					onChange={chapter => {
						const ch = Math.max(1, chapter || 1);
						// «после» — только задания не позже своей главы (как форма редактора приложения).
						const allowed = afterChoices(tasks, {...x, chapter: ch}).map(t => t.id);

						set({chapter: ch, after: after.filter(id => allowed.includes(id))});
					}}
					value={x.chapter}
				/>
				<ChoiceField
					label={l('tasks.mode')}
					onChange={mode => set({mode})}
					options={taskModes.map(m => ({label: l(`tasks.modes.${m}`), value: m}))}
					value={taskModes.includes(x.mode) ? x.mode : 'one'}
				/>
				<AccountsField label={l('tasks.who')} onChange={who => set({who})} value={x.who} />
				{x.mode === 'one' && (
					<>
						<ChoiceField
							hint={l('tasks.asgByHint')}
							label={l('tasks.asgBy')}
							onChange={asgBy => set({asgBy})}
							options={taskAsgBy.map(v => ({label: l(`tasks.asgBys.${v || 'boss'}`), value: v}))}
							value={x.asgBy === 'master' ? 'master' : ''}
						/>
						<NumField
							hint={l('tasks.picksHint')}
							label={l('tasks.picks')}
							max={8}
							min={1}
							onChange={picks => set({picks: Math.max(1, Math.min(8, Math.round(picks) || 1))})}
							value={Number(x.picks) || 1}
						/>
						<ChoiceField
							hint={l('tasks.infKindHint')}
							label={l('tasks.infKind')}
							onChange={infKind => set({infKind})}
							options={taskInfKinds.map(v => ({label: l(`tasks.infKinds.${v}`), value: v}))}
							value={taskInfKinds.includes(x.infKind) ? x.infKind : 'task'}
						/>
					</>
				)}
				<ChoiceField
					hint={l('tasks.viewHint')}
					label={l('tasks.view')}
					onChange={view => set({view})}
					options={taskViews.map(v => ({label: l(`tasks.views.${v}`), value: v}))}
					value={taskViews.includes(x.view) ? x.view : 'open'}
				/>
				<CheckField hint={l('tasks.lowHint')} label={l(x.mode === 'one' ? 'tasks.lowOne' : 'tasks.low')} onChange={low => set({low})} value={!!x.low} />
				<CheckField hint={l('tasks.ideoHint')} label={l('tasks.ideo')} onChange={ideo => set({ideo})} value={!!x.ideo} />
			</fieldset>
			<fieldset className="signaly-block-row">
				<legend>{l('tasks.openLegend')}</legend>
				<ChoiceField
					label={l('tasks.open')}
					onChange={open => set({open})}
					options={taskOpens.map(o => ({label: l(`tasks.opens.${o || 'start'}`), value: o}))}
					value={taskOpens.includes(x.open) ? x.open : ''}
				/>
				{x.open === 'event' && (
					<TextField hint={l('tasks.openEventHint')} label={l('tasks.openEvent')} onChange={openEvent => set({openEvent})} value={String(x.openEvent ?? '')} />
				)}
				<NumField hint={chapterMin ? `${l('tasks.openMinChapter', {n: chapterMin})} ${l('tasks.openMinHint')}` : l('tasks.openMinHint')} label={l('tasks.openMin')} min={0} onChange={openMin => set({openMin: Math.max(0, openMin || 0)})} value={Number(x.openMin) || 0} />
				<CheckField hint={l('tasks.optHint')} label={l('tasks.opt')} onChange={opt => set({opt})} value={!!x.opt} />
				<Checks
					empty={l('tasks.afterNone')}
					items={afterChoices(tasks, x).map(t => ({id: String(t.id), label: taskLabel(t)}))}
					label={l('tasks.after')}
					onChange={next => set({after: next})}
					value={after}
				/>
				<ChoiceField
					hint={l('tasks.endModeHint')}
					label={l('tasks.endMode')}
					onChange={endMode => set({endMode})}
					options={taskEnds.map(v => ({label: l(`tasks.endModes.${v}`), value: v}))}
					value={x.endMode === 'drop' ? 'drop' : 'self'}
				/>
				<NumField hint={l('tasks.tillHint')} label={l('tasks.till')} min={0} onChange={till => set({till: Math.max(0, Math.round(till) || 0)})} value={Number(x.till) || 0} />
				<TextField hint={l('tasks.doneEventHint')} label={l('tasks.doneEvent')} onChange={doneEvent => set({doneEvent})} value={String(x.doneEvent ?? '')} />
			</fieldset>
			<fieldset className="signaly-block-row signaly-tasks-get">
				<legend>{l('tasks.getActions')}</legend>
				<div className="signaly-field-hint">{l('tasks.getActionsHint')}</div>
				<AppActions actions={x.getActions} onChange={getActions => set({getActions})} self />
			</fieldset>
			<fieldset className="signaly-block-row">
				<legend>{l('tasks.actions')}</legend>
				<AppActions actions={x.actions} co={taskHasCo(x)} coLabel={l('tasks.co')} onChange={actions => set({actions})} rnd self />
			</fieldset>
		</>
	);
};

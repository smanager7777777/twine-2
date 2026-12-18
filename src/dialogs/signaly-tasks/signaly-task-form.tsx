// «Twine СИГНАЛЫ 2»: форма задания окна «Задания» (Терминал-09, блок К6-а; Т74-22 а). Поля — как вкладка
// «Задания» редактора приложения («Поля для Twine» — app/05, П-138): game.tasks[] (normTask — signaly-app-tasks.ts).
// Терминал-10 (К6-б, П-140): у задания «одному» — «Назначает», «Сколько назначить», «Влияние за назначение»;
// у награды задания «вместе» и «одному» нескольким — галочка «Всем участникам задания» (Т78-4 в, поле co).

import * as React from 'react';
import {AppGame} from '../../util/signaly/signaly-app';
import {afterChoices, taskAsgBy, taskHasCo, taskInfKinds, taskLabel, taskModes, taskOpens, taskViews} from '../../util/signaly/signaly-app-tasks';
import {ChoiceField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {AccountsField, AppActions, AreaInput, ChapterField, Checks, NumField, usePhoneL} from '../signaly-app/signaly-app-fields';

export interface TaskFormProps {
	/** Все задания (для «после заданий»). */
	tasks: AppGame[];
	x: AppGame;
	set: (patch: AppGame) => void;
}

export const TaskForm: React.FC<TaskFormProps> = ({set, tasks, x}) => {
	const l = usePhoneL();
	const after: string[] = Array.isArray(x.after) ? x.after.map(String) : [];

	return (
		<>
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
				<NumField hint={l('tasks.openMinHint')} label={l('tasks.openMin')} min={0} onChange={openMin => set({openMin: Math.max(0, openMin || 0)})} value={Number(x.openMin) || 0} />
				<Checks
					empty={l('tasks.afterNone')}
					items={afterChoices(tasks, x).map(t => ({id: String(t.id), label: taskLabel(t)}))}
					label={l('tasks.after')}
					onChange={next => set({after: next})}
					value={after}
				/>
				<TextField hint={l('tasks.doneEventHint')} label={l('tasks.doneEvent')} onChange={doneEvent => set({doneEvent})} value={String(x.doneEvent ?? '')} />
			</fieldset>
			<fieldset className="signaly-block-row">
				<legend>{l('tasks.actions')}</legend>
				<AppActions actions={x.actions} co={taskHasCo(x)} coLabel={l('tasks.co')} onChange={actions => set({actions})} self />
			</fieldset>
		</>
	);
};

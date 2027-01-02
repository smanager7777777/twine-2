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
import {baseTools} from '../../util/signaly/signaly-app-model';
import {normPerf, taskPerfs} from '../../util/signaly/signaly-app-needs';
import {AccountsField, AppActions, AppRefsContext, AreaInput, ChapterField, Checks, NumField, usePhoneL} from '../signaly-app/signaly-app-fields';
import {AppEventField} from '../signaly-app/signaly-app-late-fields';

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
	const refs = React.useContext(AppRefsContext);
	const p = normPerf(x);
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
				<AreaInput rich label={l('tasks.text')} onChange={text => set({text})} rows={4} value={String(x.text ?? '')} />
				<AreaInput rich hint={l('tasks.rewardHint')} label={l('tasks.reward')} onChange={reward => set({reward})} rows={2} value={String(x.reward ?? '')} />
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
				<NumField hint={l('tasks.takesHint')} label={l('tasks.takes')} min={0} onChange={takes => set({takes: takes > 0 ? takes : undefined})} value={Number(x.takes) || 0} />
				<CheckField hint={l('tasks.ideoHint')} label={l('tasks.ideo')} onChange={ideo => set({ideo})} value={!!x.ideo} />
				<ChoiceField hint={l('tasks.orcHint')} label={l('tasks.orc')} onChange={orc => set({orc})} options={['', 'all', 'secret'].map(value => ({label: l(`tasks.orcs.${value || 'no'}`), value}))} value={String(x.orc || '')} />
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
					<AppEventField hint={l('tasks.openEventHint')} label={l('tasks.openEvent')} onChange={openEvent => set({openEvent})} value={String(x.openEvent ?? '')} />
				)}
				<NumField hint={chapterMin ? `${l('tasks.openMinChapter', {n: chapterMin})} ${l('tasks.openMinHint')}` : l('tasks.openMinHint')} label={l('tasks.openMin')} min={0} onChange={openMin => set({openMin: Math.max(0, openMin || 0)})} value={Number(x.openMin) || 0} />
				<CheckField hint={l('tasks.optHint')} label={l('tasks.opt')} onChange={opt => set({opt})} value={!!x.opt} />
				{/* Экспресс Т25 (06, 352, 886): пока открыто — у остальных «ТЕРМИНАЛ ЗАНЯТ: N». */}
				<CheckField hint={l('tasks.needTermHint')} label={l('tasks.needTerm')} onChange={needTerm => set({needTerm: needTerm || undefined})} value={!!x.needTerm} />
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
				<AppEventField hint={l('tasks.doneEventHint')} label={l('tasks.doneEvent')} onChange={doneEvent => set({doneEvent})} value={String(x.doneEvent ?? '')} />
			</fieldset>
			{/* Экспресс Т19 (П-154, П-155; 06, 353, 405, 928): осмотр и особое задание, которое ведёт приложение. */}
			<fieldset className="signaly-block-row">
				<legend>{l('tasks.perfLegend')}</legend>
				<ChoiceField
					hint={l('tasks.examHint')}
					label={l('tasks.examApp')}
					onChange={examApp => set({examApp})}
					options={[
						{label: l('tasks.none'), value: ''},
						...baseTools.map(t => ({label: l(`code.appTool.${t.id}`), value: t.id})),
						...refs.apps.map(a => ({label: String(a.name || a.id), value: String(a.id)})),
						...(p.examApp && !baseTools.some(t => t.id === p.examApp) && !refs.apps.some(a => String(a.id) === p.examApp) ? [{label: l('res.gone', {id: p.examApp}), value: p.examApp}] : [])
					]}
					value={p.examApp}
				/>
				{!!p.examApp && <AccountsField hint={l('tasks.examWhoHint')} label={l('tasks.examWho')} onChange={examWho => set({examWho})} value={p.examWho} />}
				<ChoiceField hint={p.perf ? l(`tasks.perfHint.${p.perf}`) : undefined} label={l('tasks.perf')} onChange={perf => set({perf})} options={taskPerfs.map(v => ({label: v ? l(`tasks.perfs.${v}`) : l('tasks.none'), value: v}))} value={p.perf} />
				{p.perf === 'visit' ? (
					<ChoiceField
						label={l('act.room')}
						onChange={perfSys => set({perfSys})}
						options={[
							...(refs.rooms.some(r => r.id === p.perfSys) ? [] : [{label: p.perfSys ? l('act.roomGone', {id: p.perfSys}) : l('act.roomNone'), value: p.perfSys}]),
							...refs.rooms.map(r => ({label: r.name, value: r.id}))
						]}
						value={p.perfSys}
					/>
				) : p.perf === 'letter' ? (
					// Экспресс Т27 (П-170; 06, 203, 793): письмо.
					<>
						{x.mode !== 'each' && <div className="signaly-notice">{l('tasks.letterEach')}</div>}
						<AreaInput hint={l('tasks.letterTextHint')} label={l('tasks.letterText')} onChange={perfText => set({perfText})} rows={3} value={p.perfText} />
						<NumField hint={l('tasks.letterMinHint')} label={l('tasks.letterMin')} max={120} onChange={letterMin => set({letterMin})} value={p.letterMin} />
						<NumField hint={l('tasks.letterMaxHint')} label={l('tasks.letterMax')} max={5000} onChange={v => set({letterMax: Math.round(v)})} value={p.letterMax} />
					</>
				) : (
					!!p.perf && (
						<>
							<AreaInput hint={l('tasks.perfTextHint')} label={l('tasks.perfText')} onChange={perfText => set({perfText})} rows={5} value={p.perfText} />
							{p.perf === 'debate' && <AreaInput label={l('tasks.perfText2')} onChange={perfText2 => set({perfText2})} rows={5} value={p.perfText2} />}
							{p.perf === 'debate' && <NumField label={l('tasks.perfMin')} onChange={perfMin => set({perfMin})} value={p.perfMin} />}
							{p.perf === 'route' && <AreaInput hint={l('tasks.perfSysHint')} label={l('tasks.perfSys')} onChange={perfSys => set({perfSys})} rows={5} value={p.perfSys} />}
							{p.perf === 'anthem' && <NumField label={l('tasks.perfTail')} min={1} onChange={perfTail => set({perfTail: Math.max(1, Math.round(perfTail))})} value={p.perfTail} />}
							<NumField hint={l('tasks.perfStrictHint')} label={l('tasks.perfStrict')} max={100} min={0} onChange={v => set({perfStrict: Math.max(0, Math.min(100, Math.round(v)))})} value={p.perfStrict} />
						</>
					)
				)}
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

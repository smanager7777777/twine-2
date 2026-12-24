// Экспресс Т29: список «Терминал и общие сцены» — строки только выбранной главы, недостающие события одной кнопкой.
import {fireEvent, render, screen} from '@testing-library/react';
import * as React from 'react';
import {PlanRow, planRow} from '../../../util/signaly/signaly-app-run';
import {SignalyBusyPlan} from '../signaly-busy-plan';

const View: React.FC<{start: PlanRow[]; seen: (plan: PlanRow[]) => void}> = ({start, seen}) => {
	const [plan, setPlan] = React.useState(start);

	seen(plan);
	return (
		<SignalyBusyPlan
			chapter={2}
			events={['гонг']}
			missing={[{name: 'гонг', at: 30}, {name: 'сирена'}].filter(x => !plan.some(r => r.event === x.name))}
			onChange={setPlan}
			people={[{id: 'a', name: 'А'}, {id: 'b', name: 'Б'}]}
			plan={plan}
		/>
	);
};
const label = (key: string) => `signaly.busy.plan.${key}`;

it('правится строка своей главы; чужие не видны и целы', () => {
	let plan: PlanRow[] = [];
	const start = [planRow({ch: 1, event: 'чужое'}), planRow({ch: 2, event: 'своё', min: 5}), planRow({ch: 2, title: 'двое', takes: 3, who: ['a', 'b']})];

	render(<View seen={x => (plan = x)} start={start} />);
	expect(screen.getAllByLabelText(label('event')).map(x => (x as HTMLInputElement).value)).toEqual(['своё', '']);
	fireEvent.change(screen.getAllByLabelText(label('min'))[0], {target: {value: '12'}});
	fireEvent.change(screen.getAllByLabelText(label('after'))[0], {target: {value: 'гонг'}});
	fireEvent.change(screen.getAllByLabelText(label('who'), {selector: 'select'})[0], {target: {value: 'b'}});
	expect(plan).toEqual([start[0], {...start[1], min: 12, after: 'гонг', who: ['b']}, start[2]]);
	fireEvent.click(screen.getAllByLabelText(label('remove'))[0]);
	expect(plan).toEqual([start[0], start[2]]);
});

it('«Добавить недостающие» — с минутами прогона; добавленные из списка недостающих уходят', () => {
	let plan: PlanRow[] = [];

	render(<View seen={x => (plan = x)} start={[]} />);
	fireEvent.click(screen.getByText(label('addMissing')));
	expect(plan).toEqual([planRow({ch: 2, event: 'гонг', min: 30}), planRow({ch: 2, event: 'сирена'})]);
	expect(screen.queryByText(label('addMissing'))).toBeNull();
});

import * as React from 'react';
import {usePopper} from 'react-popper';
import {CSSTransition} from 'react-transition-group';
import {ButtonBar, ButtonBarSeparator} from '../container/button-bar';
import {ButtonCard} from '../container/button-card';
import {IconEmpty} from '../image/icon';
import {IconButton, IconButtonProps} from './icon-button';
import './menu-button.css';
import {CheckboxButton} from './checkbox-button';
import {IconCheck} from '@tabler/icons';

export interface UncheckableLabeledMenuItem {
	disabled?: boolean;
	label: string;
	onClick: () => void;
	separator?: undefined;
	variant?: IconButtonProps['variant'];
}

export interface CheckableLabeledMenuItem extends UncheckableLabeledMenuItem {
	checkable: true;
	checked: boolean;
}

export type LabeledMenuItem =
	| UncheckableLabeledMenuItem
	| CheckableLabeledMenuItem;

export interface MenuSeparator {
	separator: true;
}

export interface MenuButtonProps extends Omit<IconButtonProps, 'onClick'> {
	items: (LabeledMenuItem | MenuSeparator)[];
	/** СИГНАЛЫ: длинное меню в два столбца, чтобы умещалось на экране. */
	twoColumns?: boolean;
}

export const MenuButton: React.FC<MenuButtonProps> = props => {
	const {items, twoColumns, ...other} = props;
	const [buttonEl, setButtonEl] = React.useState<HTMLButtonElement | null>(
		null
	);
	const [menuEl, setMenuEl] = React.useState<HTMLDivElement | null>(null);
	const [open, setOpen] = React.useState(false);
	// СИГНАЛЫ, экспресс Т28: длинное меню — с той стороны кнопки, где больше места, и не выше его: иначе верхний ряд уходил под панель истории.
	const room = React.useMemo(() => {
		if (!twoColumns || !open || !buttonEl) {
			return undefined;
		}

		const rect = buttonEl.getBoundingClientRect();
		const toolbar = document.querySelector('.route-toolbar')?.getBoundingClientRect().bottom ?? 0;
		const above = rect.top - toolbar;
		const below = window.innerHeight - rect.bottom;

		const height = Math.max(160, Math.max(above, below) - 12);
		// Конструктор-03: пунктов стало больше — строки ниже, чтобы без прокрутки помещались все.
		const row = Math.max(22, Math.min(33, Math.floor((height - 20) / Math.ceil(items.length / 2))));

		return {placement: below >= above ? ('bottom' as const) : ('top' as const), height, row};
	}, [buttonEl, items.length, open, twoColumns]);
	const {styles, attributes} = usePopper(buttonEl, menuEl, {
		strategy: 'fixed',
		...(room ? {placement: room.placement, modifiers: [{name: 'flip', enabled: false}, {name: 'preventOverflow', options: {padding: 4}}]} : {})
	});

	React.useEffect(() => {
		const closer = () => setOpen(false);

		if (open) {
			document.addEventListener('click', closer);
		}

		return () => document.removeEventListener('click', closer);
	}, [menuEl, open, setOpen]);

	return (
		<span className="menu-button">
			<IconButton
				{...other}
				onClick={() => setOpen(open => !open)}
				ref={setButtonEl}
			/>
			<CSSTransition
				classNames="fade-out"
				in={open}
				mountOnEnter
				timeout={200}
				unmountOnExit
			>
				<div
					className={twoColumns ? 'menu-button-menu two-columns' : 'menu-button-menu'}
					ref={setMenuEl}
					style={room ? ({...styles.popper, '--sg-menu-row': `${room.row}px`, maxHeight: room.height} as React.CSSProperties) : styles.popper}
					{...attributes.popper}
				>
					<ButtonCard floating>
						<ButtonBar orientation="vertical">
							{items.map((item, index) => {
								if (item.separator) {
									return <ButtonBarSeparator key={index} />;
								}

								return 'checkable' in item ? (
									<CheckboxButton
										checkedIcon={<IconCheck />}
										disabled={item.disabled}
										key={index}
										label={item.label}
										onChange={item.onClick}
										uncheckedIcon={<IconEmpty />}
										value={item.checked}
									/>
								) : (
									<IconButton
										disabled={item.disabled}
										icon={<IconEmpty />}
										key={index}
										label={item.label}
										onClick={item.onClick}
										variant={item.variant}
									/>
								);
							})}
						</ButtonBar>
					</ButtonCard>
				</div>
			</CSSTransition>
		</span>
	);
};

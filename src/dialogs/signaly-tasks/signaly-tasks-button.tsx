// «Twine СИГНАЛЫ 2»: кнопка «Задания» на вкладке «История» (Терминал-09, блок К6-а; Т74-22 а).

import {IconListCheck} from '@tabler/icons';
import * as React from 'react';
import {createPortal} from 'react-dom';
import {useTranslation} from 'react-i18next';
import {IconButton} from '../../components/control/icon-button';
import {Story} from '../../store/stories';
import {SignalyTasksWindow} from './signaly-tasks-window';

export interface SignalyTasksButtonProps {
	story: Story;
}

export const SignalyTasksButton: React.FC<SignalyTasksButtonProps> = ({story}) => {
	const [open, setOpen] = React.useState(false);
	const {t} = useTranslation();

	return (
		<>
			<IconButton icon={<IconListCheck />} label={t('signaly.tasksWindow.button')} onClick={() => setOpen(true)} />
			{open && createPortal(<SignalyTasksWindow onClose={() => setOpen(false)} story={story} />, document.body)}
		</>
	);
};

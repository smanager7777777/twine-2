// Конструктор-04: в описаниях находок, ответах финального меню и вопросах решения бывают абзацы — поле многострочное, правка их не склеивает.
import {fireEvent, render, screen} from '@testing-library/react';
import * as React from 'react';
import {findBlocks, ScreenBlock, writeBlock} from '../../../util/signaly/signaly-screen-blocks';
import {BoardForm, EndingForm} from '../signaly-board-form';

const area = (name: string) => screen.getByLabelText(new RegExp(`${name.replace(/\./g, '\\.')}$`), {selector: 'textarea'}) as HTMLTextAreaElement;

describe('абзацы в длинных полях', () => {
	const common = {passages: ['Дом'], variables: []};

	it.each([
		['heaps', 'text', '<<sg-heaps>>\n<<sg-heap "Ящик" text "Раз.\\n\\nДва." code "1">>\n<</sg-heaps>>'],
		['heaps', 'early', '<<sg-heaps>>\n<<sg-heap "Ящик" text "Да." ready 3 early "Раз.\\n\\nДва.">>\n<</sg-heaps>>'],
		['finale', 'row.text', '<<sg-finale>>\n<<sg-finale-row "Кто?" text "Раз.\\n\\nДва.">>\n<</sg-finale>>'],
		['decision', 'row.alt', '<<sg-decision title "?">>\n<<sg-decision-row "Первый" text "Да?" alt "Раз.\\n\\nДва." when "$x is 1">>\n<</sg-decision>>']
	])('%s: %s', (type, key, text) => {
		const block = findBlocks(text)[0];
		let next: Omit<ScreenBlock, 'from' | 'to'> | undefined;
		const write = (b: Omit<ScreenBlock, 'from' | 'to'>) => (next = b);

		render(
			type === 'heaps' ? (
				<BoardForm {...common} block={block} blocks={[]} names={['1', '2', '3', '4', '5', '6', '7', '8', '9']} tasks={[]} write={write} />
			) : (
				<EndingForm {...common} audio={[]} block={block} fileChoice={() => null} write={write} />
			)
		);

		const field = area(`signaly.blocks.${type}.${key}`);

		expect(field.value).toBe('Раз.\n\nДва.');
		fireEvent.change(field, {target: {value: 'Раз.\n\nДва и три.'}});
		expect(writeBlock(next!)).toBe(text.replace('Два.', 'Два и три.'));
	});
});

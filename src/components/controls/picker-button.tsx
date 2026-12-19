import * as stylex from '@stylexjs/stylex';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { palette, space } from '../../tokens.stylex';
import { Button } from './button';
import { ChevronDown } from 'lucide-react';
import { ListPicker } from './list-picker';
import type { LucideIcon } from 'lucide-react';
import { Popover } from './popover';
import { SearchBox } from './search-box';

interface Props {
	// What the button says, eg the current choice
	label: string;
	// What the button does in full, for VoiceOver, when the label is short
	description?: string;
	// Read out by VoiceOver when the list opens
	title: string;
	type?: 'default' | 'quiet';
	icon?: LucideIcon;
	iconOnly?: boolean;
	options: { id: string, label: ReactNode }[];
	selectedID: string | null;
	disabled?: boolean;
	layout?: 'column' | 'compact-grid';
	onChange: (id: string) => void;
}

const styles = stylex.create({
	search: {
		width: 'min(300px, calc(100vw - 56px))',
		paddingBottom: space.sm
	},
	none: {
		padding: space.md,
		color: palette.textDimmed
	},
	list: {
		width: 'min(300px, calc(100vw - 56px))',
		maxHeight: '360px',
		overflowY: 'auto'
	}
});

// A button that opens a list to choose from, for lists too long to show on the page
export const PickerButton = (props: Props) => {
	const [ open, setOpen ] = useState<boolean>(false);
	const close = useCallback(() => setOpen(false), []);
	const list = useRef<HTMLDivElement>(null);
	const [ search, setSearch ] = useState<string>('');

	// A long list of plain names gets a search box, so finding one doesn't mean scrolling through them all
	const searchable = (props.options.length > 12) && props.options.every(o => typeof o.label === 'string');
	const query = search.trim().toLowerCase();
	const options = searchable && (query !== '') ? props.options.filter(o => (o.label as string).toLowerCase().includes(query)) : props.options;

	// Opens with the current choice in view
	useEffect(() => {
		if (open) {
			list.current?.querySelector('[aria-checked="true"]')?.scrollIntoView({ block: 'center' });
		}
	}, [ open ]);

	return (
		<Popover
			open={open}
			label={props.title}
			anchor={<Button type={props.type} icon={props.icon ?? ChevronDown} iconOnly={props.iconOnly} label={props.label} description={props.description} disabled={props.disabled} onClick={() => { setSearch(''); setOpen(value => !value); }} />}
			onClose={close}
		>
			{searchable ? <div {...stylex.props(styles.search)}><SearchBox value={search} placeholder='Search' label={`Search ${props.title}`} onChange={setSearch} /></div> : null}
			<div ref={list} {...stylex.props(styles.list)}>
				{options.length === 0 ? <div {...stylex.props(styles.none)}>Nothing matches</div> : null}
				<ListPicker
					options={options}
					selectedID={props.selectedID}
					layout={props.layout}
					onChange={id => {
						setOpen(false);
						props.onChange(id);
					}}
				/>
			</div>
		</Popover>
	);
};

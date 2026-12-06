import { Button } from './button';
import { ChevronRight } from 'lucide-react';
import { Chips } from './chips';
import { RoleType } from '../../enums/role-type';
import { SearchBox } from './search-box';
import { Segmented } from './segmented';
import { Sheet } from './sheet';
import { Spacer } from './spacer';
import { Text } from './text';
import { useState } from 'react';

interface Props {
	// What the button says when nothing is selected, eg 'Choose a character'
	placeholder: string;
	// The heading of the overlay
	title: string;
	options: { id: string, label: string, secondary?: string | null, role?: RoleType | null }[];
	selectedIDs: string[];
	onToggle: (id: string) => void;
}

// A button that says what's selected, and opens a set of chips in an overlay, for sets too long to show on the page
export const ChipsButton = (props: Props) => {
	const [ open, setOpen ] = useState(false);
	const [ search, setSearch ] = useState('');
	const [ role, setRole ] = useState<string>('all');

	const selected = props.options.filter(o => props.selectedIDs.includes(o.id)).map(o => o.label);
	const term = search.trim().toLowerCase();
	// The role types among the options, in the usual order, to filter by when there's more than one
	const roles = Object.values(RoleType).filter(r => props.options.some(o => o.role === r));
	const shown = props.options
		.filter(o => (role === 'all') || (o.role === role))
		.filter(o => !term || o.label.toLowerCase().includes(term) || (o.secondary ?? '').toLowerCase().includes(term));
	const close = () => {
		setOpen(false);
		setSearch('');
		setRole('all');
	};

	return (
		<>
			<Button block={true} trailingIcon={ChevronRight} label={selected.length > 0 ? selected.join(', ') : props.placeholder} onClick={() => setOpen(true)} />
			{
				open ?
					<Sheet
						title={props.title}
						footer={<Button type='primary' label='Done' onClick={close} />}
						onClose={close}
					>
						<Spacer>
							<SearchBox value={search} label='Search' placeholder='Search' onChange={setSearch} />
							{
								roles.length > 1 ?
									<Segmented
										label='Role type'
										overflow='scroll'
										options={[ { id: 'all', label: 'All' }, ...roles.map(r => ({ id: r, label: r })) ]}
										selectedID={role}
										onChange={setRole}
									/>
									: null
							}
							{
								shown.length > 0 ?
									<Chips options={shown} selectedIDs={props.selectedIDs} onToggle={props.onToggle} />
									: <Text type='dimmed'>Nothing matches.</Text>
							}
						</Spacer>
					</Sheet>
					: null
			}
		</>
	);
};

import { type ChangeEvent, useRef } from 'react';
import { Button } from '../controls/button';
import { FolderOpen } from 'lucide-react';

interface Props {
	type?: 'primary' | 'default';
	onPick: (files: File[]) => void;
}

// Picks the official data files (roles.json, nightsheet.json and jinxes.json), eg downloaded from a mirror,
// for when the official feed can't be reached
export const OfficialDataFilesButton = (props: Props) => {
	const fileInput = useRef<HTMLInputElement>(null);

	const onChange = (event: ChangeEvent<HTMLInputElement>) => {
		const files = Array.from(event.target.files ?? []);
		// Clear it, so picking the same files again still triggers a change
		event.target.value = '';
		if (files.length > 0) {
			props.onPick(files);
		}
	};

	return (
		<>
			<Button type={props.type} icon={FolderOpen} label='Load From Files' onClick={() => fileInput.current?.click()} />
			<input ref={fileInput} type='file' accept='.json,application/json' multiple={true} hidden={true} onChange={onChange} />
		</>
	);
};

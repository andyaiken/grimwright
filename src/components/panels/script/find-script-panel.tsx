import * as stylex from '@stylexjs/stylex';
import { type OnlineScript, OnlineScriptLogic } from '../../../logic/online-script-logic';
import { Button } from '../../controls/button';
import { Callout } from '../../controls/callout';
import { ListPicker } from '../../controls/list-picker';
import { ListPickerLabel } from '../../controls/list-picker-label';
import { Search } from 'lucide-react';
import { Text } from '../../controls/text';
import { TextBox } from '../../controls/textbox';
import { space } from '../../../tokens.stylex';
import { useState } from 'react';

interface Props {
	// Imports the script the Storyteller picked
	onPick: (script: OnlineScript) => void;
}

const styles = stylex.create({
	panel: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.md
	},
	form: {
		display: 'flex',
		gap: space.sm
	},
	box: {
		flex: '1 1 auto'
	}
});

type State = { type: 'idle' } | { type: 'searching' } | { type: 'results', scripts: OnlineScript[], query: string } | { type: 'error', text: string };

// Finds a script on botcscripts.com by name, or from a link to its page there, and brings it in as a homebrew script
export const FindScriptPanel = (props: Props) => {
	const [ query, setQuery ] = useState<string>('');
	const [ state, setState ] = useState<State>({ type: 'idle' });

	const search = async () => {
		const text = query.trim();
		if (text === '') {
			return;
		}
		setState({ type: 'searching' });
		try {
			setState({ type: 'results', scripts: await OnlineScriptLogic.search(text), query: text });
		} catch (e) {
			// A failed fetch says nothing useful by itself; it nearly always means there's no connection
			const reason = (e instanceof Error) && !(e instanceof TypeError) ? e.message : 'Check that the iPad is online.';
			setState({ type: 'error', text: `Couldn't search botcscripts.com. ${reason}` });
		}
	};

	const getResults = () => {
		switch (state.type) {
			case 'idle':
				return <Text type='dimmed'>Only what you type here is sent to botcscripts.com. The script you pick is added to your homebrew scripts, where you can check it, edit it and play it.</Text>;
			case 'searching':
				return <Text type='dimmed'>Searching…</Text>;
			case 'error':
				return <Callout type='error'>{state.text}</Callout>;
			case 'results':
				if (state.scripts.length === 0) {
					return <Callout type='information'>No scripts match “{state.query}”.</Callout>;
				}
				return (
					<ListPicker
						options={state.scripts.map(s => ({
							id: s.key,
							label: (
								<ListPickerLabel
									title={s.name}
									subtitle={[ s.author, s.type, `${s.count} characters`, s.version ? `v${s.version}` : '' ].filter(Boolean).join(' · ')}
								/>
							)
						}))}
						selectedID={null}
						onChange={key => {
							const script = state.scripts.find(s => s.key === key);
							if (script) {
								props.onPick(script);
							}
						}}
					/>
				);
		}
	};

	return (
		<div {...stylex.props(styles.panel)}>
			<div {...stylex.props(styles.form)}>
				<div {...stylex.props(styles.box)}>
					<TextBox value={query} placeholder='A script&apos;s name, or a link to its page' autoFocus={true} enterKeyHint='search' onChange={setQuery} onEnter={() => void search()} />
				</div>
				<Button type='primary' icon={Search} label='Search' disabled={(query.trim() === '') || (state.type === 'searching')} onClick={() => void search()} />
			</div>
			{getResults()}
		</div>
	);
};

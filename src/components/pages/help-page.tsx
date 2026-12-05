import * as stylex from '@stylexjs/stylex';
import { HelpContent, type HelpTopic } from '../../data/help';
import { font, palette, radius, size, space } from '../../tokens.stylex';
import { useRef, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { HelpScreenshot } from '../panels/help-screenshot';
import { PageHeader } from '../controls/page-header';
import { Text } from '../controls/text';

interface Props {
	onBack: () => void;
}

const styles = stylex.create({
	page: {
		height: '100%',
		width: '100%',
		display: 'flex',
		flexDirection: 'column',
		overflow: 'hidden',
		padding: `${space.lg} ${space.xl} 0 ${space.xl}`,
		gap: space.lg,
		backgroundColor: palette.background,
		color: palette.text
	},
	body: {
		flex: '1 1 0',
		minHeight: 0,
		display: 'flex',
		gap: space.xxl
	},
	nav: {
		width: '220px',
		flexShrink: 0,
		overflowY: 'auto',
		display: 'flex',
		flexDirection: 'column',
		gap: space.xxs,
		paddingBottom: space.xl
	},
	navItem: {
		appearance: 'none',
		margin: 0,
		minHeight: size.compact,
		padding: `${space.sm} ${space.md}`,
		borderWidth: 0,
		borderRadius: radius.medium,
		backgroundColor: {
			'default': 'transparent',
			':hover': { 'default': null, '@media (hover: hover)': palette.controlFaceHighlight }
		},
		color: palette.text,
		fontFamily: 'inherit',
		fontSize: font.base,
		textAlign: 'left',
		cursor: 'pointer',
		outline: {
			'default': 'none',
			':focus-visible': `2px solid ${palette.controlBorderHighlight}`
		}
	},
	navSelected: {
		backgroundColor: {
			'default': palette.controlFaceHighlight,
			':hover': { 'default': null, '@media (hover: hover)': palette.controlFaceHighlight }
		},
		color: palette.textHighlight,
		fontWeight: '600'
	},
	content: {
		flex: '1 1 0',
		minWidth: 0,
		overflowY: 'auto',
		// Room for the last section to scroll up to the top
		paddingBottom: '50vh',
		display: 'flex',
		flexDirection: 'column',
		gap: space.huge
	},
	section: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.lg,
		scrollMarginTop: '8px'
	},
	intro: {
		fontSize: font.lg,
		lineHeight: 1.45,
		color: palette.textDimmed,
		maxWidth: '760px'
	},
	topic: {
		display: 'grid',
		gridTemplateColumns: 'minmax(260px, 1fr) minmax(0, 1.2fr)',
		gap: space.xl,
		alignItems: 'start',
		padding: space.xl,
		borderRadius: radius.large,
		backgroundColor: palette.controlFace
	},
	topicNoImage: {
		gridTemplateColumns: '1fr'
	},
	topicText: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.md,
		fontSize: font.md,
		lineHeight: 1.5
	},
	list: {
		margin: 0,
		paddingLeft: space.xl,
		display: 'flex',
		flexDirection: 'column',
		gap: space.sm
	},
	tips: {
		color: palette.textDimmed
	}
});

// How to use everything in the app, especially the things that are hard to discover, like holding a seat or ink
export const HelpPage = (props: Props) => {
	const [ selected, setSelected ] = useState(HelpContent[ 0 ].id);
	const contentRef = useRef<HTMLDivElement>(null);

	const goTo = (id: string) => {
		setSelected(id);
		const section = document.getElementById(`help-${id}`);
		const content = contentRef.current;
		if (section && content) {
			const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
			// Smooth scrolling ignores a target past the end, so keep it in range
			const target = content.scrollTop + section.getBoundingClientRect().top - content.getBoundingClientRect().top - 8;
			const top = Math.round(Math.min(target, content.scrollHeight - content.clientHeight));
			content.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
		}
	};

	// Keep the list in step with the section being read
	const onScroll = () => {
		const top = contentRef.current?.getBoundingClientRect().top ?? 0;
		const current = HelpContent.filter(s => (document.getElementById(`help-${s.id}`)?.getBoundingClientRect().top ?? 0) - top < 120).pop();
		if (current && (current.id !== selected)) {
			setSelected(current.id);
		}
	};

	const getTopic = (topic: HelpTopic) => (
		<article key={topic.id} {...stylex.props(styles.topic, !topic.screenshot && styles.topicNoImage)}>
			<div {...stylex.props(styles.topicText)}>
				<Text type='h3'>{topic.title}</Text>
				<div>{topic.summary}</div>
				{topic.steps ? <ul {...stylex.props(styles.list)}>{topic.steps.map(s => <li key={s}>{s}</li>)}</ul> : null}
				{topic.tips ? <ul {...stylex.props(styles.list, styles.tips)}>{topic.tips.map(s => <li key={s}>{s}</li>)}</ul> : null}
			</div>
			{topic.screenshot ? <HelpScreenshot id={topic.screenshot} alt={topic.title} /> : null}
		</article>
	);

	return (
		<div {...stylex.props(styles.page)}>
			<PageHeader title='Help' leading={{ label: '', icon: ChevronLeft, onClick: props.onBack }} />
			<div {...stylex.props(styles.body)}>
				<nav aria-label='Help sections' {...stylex.props(styles.nav)}>
					{
						HelpContent.map(s => (
							<button
								key={s.id}
								type='button'
								aria-current={selected === s.id ? 'true' : undefined}
								{...stylex.props(styles.navItem, selected === s.id && styles.navSelected)}
								onClick={() => goTo(s.id)}
							>
								{s.title}
							</button>
						))
					}
				</nav>
				<div ref={contentRef} {...stylex.props(styles.content)} onScroll={onScroll}>
					{
						HelpContent.map(s => (
							<section key={s.id} id={`help-${s.id}`} {...stylex.props(styles.section)}>
								<Text type='h1'>{s.title}</Text>
								<div {...stylex.props(styles.intro)}>{s.intro}</div>
								{s.topics.map(getTopic)}
							</section>
						))
					}
				</div>
			</div>
		</div>
	);
};

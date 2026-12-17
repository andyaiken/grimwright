// The app's own preferences, kept on this iPad

export interface Settings {
	sidebarPosition: 'left' | 'right';
	// A night or day tint behind the circle, so the phase is obvious from across the table
	phaseTint: boolean;
	// A soft bell at dusk and dawn
	chimes: boolean;
}

export const defaultSettings: Settings = {
	sidebarPosition: 'right',
	phaseTint: true,
	chimes: false
};

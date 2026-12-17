import { type Settings, defaultSettings } from '../models/settings';
import { createContext, useContext } from 'react';

export type Appearance = 'auto' | 'light' | 'dark';

export interface SettingsContextValue {
	settings: Settings;
	appearance: Appearance;
	onSettingsChange: (settings: Settings) => void;
	onAppearanceChange: (appearance: Appearance) => void;
	// The IDs of the feature flags turned on with a code word
	featureFlags: string[];
	onFeatureFlagsChange: (ids: string[]) => void;
}

// Settings reach every screen without being passed down through each component
export const SettingsContext = createContext<SettingsContextValue>({
	settings: defaultSettings,
	appearance: 'auto',
	onSettingsChange: () => null,
	onAppearanceChange: () => null,
	featureFlags: [],
	onFeatureFlagsChange: () => null
});

export const useSettings = () => useContext(SettingsContext);

// Whether a feature flag is on, eg useFeatureFlag('some-flag') ? <NewThing /> : null
export const useFeatureFlag = (id: string) => useContext(SettingsContext).featureFlags.includes(id);

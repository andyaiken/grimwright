import { App } from './components/app';
import { LoadingLogic } from './logic/loading-logic';
import { LoadingScreen } from './components/loading-screen';
import { OfficialDataLogic } from './logic/official-data-logic';
import { StrictMode } from 'react';
import { ThirdPartyDataLogic } from './logic/third-party-data-logic';
import { createRoot } from 'react-dom/client';

import '@fontsource-variable/figtree';
import './index.scss';

// Fill in the official characters and the third-party scripts from the cached data before anything renders,
// so the app can open offline, without waiting long, when it has been run before
const cached = OfficialDataLogic.loadCached();
ThirdPartyDataLogic.loadCached();
// Start fetching the latest data straight away; the loading screen shows it arriving
LoadingLogic.start(cached);

createRoot(document.getElementById('root')!).render(
	<StrictMode>
		<LoadingScreen>
			<App />
		</LoadingScreen>
	</StrictMode>
);

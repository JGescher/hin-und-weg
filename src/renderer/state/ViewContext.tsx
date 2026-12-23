import { createContext, useContext, useMemo } from 'react';
import type { ReactNode } from 'react';
import { calculateFlows } from '../../core/analysis';
import Classification from '../../core/Classification';
import { COLOR_SCHEMES, STDDEV_COLORS } from '../../core/colorSchemes';
import { isRate } from '../../core/types';
import type { FlowItem } from '../../core/types';
import type { Settings } from '../../shared/settings';
import { changeView, useProject } from './project';
import { useSettings } from './settings';
import { recommendClassCounts } from './viewState';
import type { ClassCounts, ViewState } from './viewState';

export interface ViewContextValue {
	id: number;
	view: ViewState;
	change: (changes: Partial<ViewState>) => void;
	/** Values between the selected area and all others. Calculated once per change of the selection for all diagrams together. */
	flows: FlowItem[];
	classification: Classification;
	classCounts: ClassCounts;
	recommendedClassCounts: ClassCounts;
}

const ViewContext = createContext<ViewContextValue | null>(null);

export function useView(): ViewContextValue {
	const value = useContext(ViewContext);
	if (!value) throw new Error('useView can only be used inside of a ViewProvider');
	return value;
}

export function ViewProvider({ id, children }: { id: number; children: ReactNode }) {
	const view = useProject((state) => state.views[id]);
	const data = useProject((state) => state.data);
	const dataVersion = useProject((state) => state.dataVersion);
	const settings = useSettings();
	const { theme, processing, location, includeInside, years, algorithm, positiveColors, negativeColors } = view;

	const flows = useMemo(
		() => calculateFlows(data, { theme, processing, location, includeInside, years }),
		// data is changed in place, which is indicated by dataVersion
		[data, dataVersion, theme, processing, location, includeInside, years],
	);
	const recommendedClassCounts = useMemo(() => recommendClassCounts(flows), [flows]);
	const classCounts = view.classCounts ?? recommendedClassCounts;
	const classification = useMemo(() => new Classification(flows.map((item) => item.Wert), {
		algorithm,
		isRate: isRate(processing),
		positiveColors: getColorScheme(settings, positiveColors, classCounts.positive),
		negativeColors: getColorScheme(settings, negativeColors, classCounts.negative),
		stddevColors: STDDEV_COLORS,
		neutralColor: '#' + settings['user-colors']['neutral-color'],
		missingColor: '#' + settings['user-colors']['missing-color'],
		customPositive: settings.classification.positive.map(Number),
		customNegative: settings.classification.negative.map(Number),
	}), [flows, algorithm, processing, positiveColors, negativeColors, classCounts.positive, classCounts.negative, settings]);

	const value = useMemo(() => ({
		id,
		view,
		change: (changes: Partial<ViewState>) => changeView(id, changes),
		flows,
		classification,
		classCounts,
		recommendedClassCounts,
	}), [id, view, flows, classification, classCounts, recommendedClassCounts]);
	return <ViewContext value={value}>{children}</ViewContext>;
}

function getColorScheme(settings: Settings, name: string, classes: number): string[] {
	const userScheme = settings['user-color-schemes'][name];
	if (userScheme) return userScheme.slice(0, classes).map((color) => '#' + color);
	return COLOR_SCHEMES[name][classes - 1];
}

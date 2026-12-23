import { arc, ascending, chord, descending, ribbon } from 'd3';
import type { Chord, ChordGroup, ChordSubgroup } from 'd3';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { round3Epsilon } from '../../core/numbers';
import { partnerOf } from '../../core/types';
import { useView } from '../state/ViewContext';
import { useFormat } from '../useFormat';
import FlowChart from './FlowChart';
import type { FlowDrawingProps } from './FlowChart';
import { BORDER_COLOR, OWN_AREA_COLOR, Svg } from './Svg';

const RING_WIDTH = 24;
/** Space for the values beside the names, in letters */
const VALUE_LENGTH = 5;

export default function ChordView() {
	return <FlowChart drawing={ChordDiagram} orders={['alphabetical', 'ascending']} hasValueOption />;
}

function ChordDiagram({ items, width, showValues, order }: FlowDrawingProps) {
	const { t } = useTranslation();
	const format = useFormat();
	const id = useId();
	const { view, classification } = useView();
	if (items.length === 0) return null;

	const names = items.map((item) => partnerOf(item, view.theme));
	const colors = items.map((item) => classification.getColor(item.Wert));
	const values = items.map((item) => item.Wert);
	let center = names.indexOf(view.location!);
	const sum = format(round3Epsilon(values.reduce((result, value) => result + (value || 0), 0)));
	if (center < 0) {
		center = names.push(view.location!) - 1;
		colors.push(OWN_AREA_COLOR);
	}

	const radius = width / 2 - getMargin(names, width, showValues) - 15;
	if (radius <= RING_WIDTH) {
		return (
			<Svg className="chord" width={width} height={100}>
				{['smallView1', 'smallView2', 'smallView3'].map((key, index) => <text key={key} x={10} y={20 * (index + 1)}>{t('charts.' + key)}</text>)}
			</Svg>
		);
	}

	// movements only exist between the selected area and the others, only their size counts
	const matrix = names.map(() => names.map(() => 0));
	values.forEach((value, index) => {
		matrix[center][index] = matrix[index][center] = Math.abs(value || 0);
	});
	const chords = chord().padAngle(0.05).sortSubgroups(descending).sortChords(order === 'ascending' ? ascending : descending)(matrix);
	const createArc = arc<ChordGroup>().innerRadius(radius - RING_WIDTH).outerRadius(radius);
	const createRibbon = ribbon<Chord, ChordSubgroup>().radius(radius - RING_WIDTH);
	const fontSize = width < 500 ? 10 : width < 700 ? 11 : 13;

	return (
		<Svg className="chord" width={width} height={width}>
			<g transform={`translate(${width / 2},${width / 2})`}>
				<g className="ribbons" stroke={BORDER_COLOR}>
					{chords.map((item, index) => {
						const partner = item.source.index === center ? item.target : item.source;
						const { Von, Nach, Wert } = items[partner.index];
						const isInside = item.source.index === item.target.index;
						return (
							<g key={index}>
								{!isInside && <Gradient id={id + index} from={item.source} to={item.target} colors={colors} radius={radius - RING_WIDTH} />}
								<path d={String(createRibbon(item) ?? '')} fill={isInside ? colors[center] : `url(#${id + index})`}>
									<title>{`${Von} → ${Nach}: ${format(Wert)}`}</title>
								</path>
							</g>
						);
					})}
				</g>
				{chords.groups.map((group) => {
					const { index } = group;
					const angle = (group.startAngle + group.endAngle) / 2;
					const isLeft = angle > Math.PI;
					const name = names[index];
					const value = index === center ? sum : format(values[index]);
					return (
						<g key={index}>
							<path d={createArc(group) ?? ''} fill={colors[index]} stroke={BORDER_COLOR}>
								<title>{`${name}: ${value}`}</title>
							</path>
							<text
								fontSize={fontSize} dy="0.35em" textAnchor={isLeft ? 'end' : 'start'}
								transform={`rotate(${(angle * 180) / Math.PI - 90}) translate(${radius + 10}) ${isLeft ? 'rotate(180)' : ''}`}
							>
								{!showValues ? name : isLeft ? `${name} : ${value}` : `${value} : ${name}`}
							</text>
						</g>
					);
				})}
			</g>
		</Svg>
	);
}

/** From the colour of one area to the colour of the other one */
function Gradient({ id, from, to, colors, radius }: { id: string; from: ChordSubgroup; to: ChordSubgroup; colors: string[]; radius: number }) {
	const getPosition = ({ startAngle, endAngle }: ChordSubgroup) => {
		const angle = (startAngle + endAngle) / 2 - Math.PI / 2;
		return [radius * Math.cos(angle), radius * Math.sin(angle)];
	};
	const [x1, y1] = getPosition(from);
	const [x2, y2] = getPosition(to);
	return (
		<linearGradient id={id} gradientUnits="userSpaceOnUse" x1={x1} y1={y1} x2={x2} y2={y2}>
			<stop offset="0%" stopColor={colors[from.index]} />
			<stop offset="100%" stopColor={colors[to.index]} />
		</linearGradient>
	);
}

/** Space for the names around the circle */
function getMargin(names: string[], width: number, showValues: boolean): number {
	const letters = Math.max(...names.map((name) => name.length)) + (showValues ? VALUE_LENGTH : 0);
	return letters * (width < 500 ? 5.8 : width < 700 ? 6.3 : 7.4);
}

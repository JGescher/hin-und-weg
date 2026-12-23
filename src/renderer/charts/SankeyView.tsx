import { rgb } from 'd3';
import { sankey, sankeyLinkHorizontal } from 'd3-sankey';
import { round3Epsilon } from '../../core/numbers';
import { partnerOf } from '../../core/types';
import type { FlowItem } from '../../core/types';
import { useView } from '../state/ViewContext';
import { useFormat } from '../useFormat';
import FlowChart from './FlowChart';
import type { FlowDrawingProps } from './FlowChart';
import { getNameMargin } from './names';
import { OWN_AREA_COLOR, Svg } from './Svg';

const MARGIN_Y = 10;
const NODE_WIDTH = 24;
const NODE_PADDING = 12;

interface Node {
	name: string;
	/** Undefined for the selected area on the side where everything meets */
	item?: FlowItem;
}

interface Link {
	source: number;
	target: number;
	value: number;
}

export default function SankeyView() {
	return <FlowChart drawing={Sankey} hasValueOption />;
}

function Sankey({ items, width, showValues, hideMissing }: FlowDrawingProps) {
	const format = useFormat();
	const { view, classification } = useView();
	const location = view.location!;
	// the selected area is on the right side if the people move there
	const isTarget = view.theme === 'Nach';

	const flows = items.some((item) => item.Von === item.Nach) || hideMissing ? items : [...items, { Von: location, Nach: location, Wert: Number.NaN }];
	const center = flows.length;
	const total = flows.reduce((sum, { Wert }) => sum + Math.abs(Wert || 0), 0);
	const partners: Node[] = flows.map((item) => ({ name: partnerOf(item, view.theme), item }));
	const links: Link[] = flows.map(({ Wert }, index) => ({
		source: isTarget ? index : center,
		target: isTarget ? center : index,
		// without any value all areas are placed at equal intervals
		value: total > 0 ? Math.abs(Wert || 0) : 1,
	}));

	const margin = getNameMargin(partners.map((node) => node.name));
	const height = getHeight(items.length);
	const innerWidth = width - 2 * margin;
	const layout = sankey<Node, Link>()
		.nodeWidth(NODE_WIDTH)
		.nodePadding(NODE_PADDING)
		.extent([[1, 1], [innerWidth - 1, height - 2 * MARGIN_Y - 6]])
		.nodeSort(null);
	if (flows.length === 0) return null;
	const graph = layout({ nodes: [...partners, { name: location }], links });
	const createPath = sankeyLinkHorizontal<Node, Link>();
	const sum = format(round3Epsilon(items.reduce((result, { Wert }) => result + (Wert || 0), 0)));

	return (
		<Svg className="sankey" width={width} height={height}>
			<g transform={`translate(${margin},${MARGIN_Y})`}>
				<g fill="none">
					{graph.links.map((link, index) => {
						const { Von, Nach, Wert } = flows[index];
						return (
							<path
								key={index} d={createPath(link) ?? ''} stroke={classification.getColor(Wert)} strokeWidth={Wert ? Math.max(1, link.width ?? 0) : 0}
								strokeOpacity={isTarget ? 0.7 : 0.5}
							>
								<title>{`${Von} → ${Nach}\n${format(Wert)}`}</title>
							</path>
						);
					})}
				</g>
				{graph.nodes.map(({ name, item, x0 = 0, x1 = 0, y0 = 0, y1 = 0 }, index) => {
					const color = item ? classification.getColor(item.Wert) : OWN_AREA_COLOR;
					const isLeft = (item === undefined) !== isTarget;
					const value = item ? format(item.Wert) : sum;
					const y = (y0 + y1) / 2;
					return (
						<g key={index} className="node">
							<rect x={x0} y={y0} width={x1 - x0} height={y1 - y0 || 2} fill={color} stroke={rgb(color).darker().toString()} strokeWidth={2} />
							<text x={isLeft ? x0 - 6 : x1 + 6} y={y} dy="0.35em" textAnchor={isLeft ? 'end' : 'start'}>{name}</text>
							{showValues && <text x={isLeft ? x1 + 6 : x0 - 6} y={y} dy="0.35em" textAnchor={isLeft ? 'start' : 'end'}>{value}</text>}
							<title>{`${name}\n${value}`}</title>
						</g>
					);
				})}
			</g>
		</Svg>
	);
}

function getHeight(count: number): number {
	if (count <= 10) return 400;
	if (count <= 15) return 500;
	if (count <= 25) return 600;
	return count < 30 ? 700 : 1100;
}

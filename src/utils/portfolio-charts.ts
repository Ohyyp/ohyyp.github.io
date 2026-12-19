import type { EChartsCoreOption } from "echarts/core";
import type { Locale } from "@/types/config";
import type {
	AllocationNode,
	ExposureTargetRow,
	HoldingRow,
	NavSeriesDataset,
	TreemapColorMetric,
} from "@/types/portfolio";

export interface ChartThemeTokens {
	textPrimary: string;
	textMuted: string;
	splitLine: string;
	border: string;
	surface: string;
	tooltipBg: string;
	tooltipBorder: string;
	palette: string[];
	positive: string;
	negative: string;
	neutral: string;
}

const BUCKET_ZH_MAP: Record<string, string> = {
	Core: "核心",
	Satellite: "卫星",
	Cash: "现金",
	Futures: "期货",
};

export function translateBucketLabel(name: string, locale: Locale): string {
	if (locale === "zh_CN") {
		return BUCKET_ZH_MAP[name] ?? name;
	}
	return name;
}

export function getChartThemeTokens(isDark: boolean): ChartThemeTokens {
	if (isDark) {
		return {
			textPrimary: "#e4e4e7",
			textMuted: "#a1a1aa",
			splitLine: "rgba(255, 255, 255, 0.08)",
			border: "#18181b",
			surface: "#18181b",
			tooltipBg: "rgba(24, 24, 27, 0.96)",
			tooltipBorder: "rgba(255, 255, 255, 0.12)",
			palette: [
				"#60a5fa",
				"#34d399",
				"#a78bfa",
				"#fbbf24",
				"#f472b6",
				"#38bdf8",
			],
			positive: "#16a34a",
			negative: "#dc2626",
			neutral: "#3f3f46",
		};
	}
	return {
		textPrimary: "#18181b",
		textMuted: "#71717a",
		splitLine: "rgba(0, 0, 0, 0.07)",
		border: "#ffffff",
		surface: "#ffffff",
		tooltipBg: "rgba(255, 255, 255, 0.98)",
		tooltipBorder: "rgba(0, 0, 0, 0.1)",
		palette: [
			"#2563eb",
			"#059669",
			"#7c3aed",
			"#d97706",
			"#db2777",
			"#0284c7",
		],
		positive: "#16a34a",
		negative: "#dc2626",
		neutral: "#cbd5e1",
	};
}

function escapeHtml(text: string): string {
	return text
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
}

function fmtSignedPct(val: number | null | undefined): string {
	if (val === null || val === undefined || Number.isNaN(val)) return "—";
	const sign = val > 0 ? "+" : "";
	return `${sign}${val.toFixed(1)}%`;
}

export function buildAllocationDonutOption(
	allocationTree: AllocationNode[],
	isDark: boolean,
	locale: Locale = "zh_CN",
): EChartsCoreOption | null {
	const data = allocationTree
		.filter((node) => node.value[0] > 0)
		.map((node) => ({
			name: translateBucketLabel(node.name, locale),
			value: node.value[0],
		}));
	if (data.length === 0) return null;

	const t = getChartThemeTokens(isDark);
	return {
		color: t.palette,
		tooltip: {
			trigger: "item",
			backgroundColor: t.tooltipBg,
			borderColor: t.tooltipBorder,
			textStyle: { color: t.textPrimary },
			formatter: "{b}: {c}%",
		},
		legend: {
			bottom: 0,
			textStyle: { color: t.textMuted, fontSize: 12 },
		},
		series: [
			{
				name: locale === "zh_CN" ? "资产配置" : "Allocation",
				type: "pie",
				radius: ["50%", "76%"],
				center: ["50%", "45%"],
				itemStyle: {
					borderRadius: 6,
					borderColor: t.border,
					borderWidth: 2,
				},
				label: {
					color: t.textPrimary,
					formatter: "{b}\n{c}%",
					fontSize: 12,
				},
				data,
			},
		],
	};
}

function mapTreemapNode(
	node: AllocationNode,
	metric: TreemapColorMetric,
	locale: Locale,
	depth: number,
): AllocationNode {
	const rawMetric =
		metric === "athDrawdownPct" ? node.athDrawdownPct : node.oneYearChangePct;
	const resolvedMetric =
		rawMetric !== undefined && rawMetric !== null ? rawMetric : node.value[1];

	return {
		...node,
		name: depth === 0 ? translateBucketLabel(node.name, locale) : node.name,
		value: [node.value[0], resolvedMetric],
		children: node.children?.map((child) =>
			mapTreemapNode(child, metric, locale, depth + 1),
		),
	};
}

export function buildAllocationTreemapOption(
	allocationTree: AllocationNode[],
	colorMetric: TreemapColorMetric,
	isDark: boolean,
	locale: Locale = "zh_CN",
): EChartsCoreOption | null {
	if (allocationTree.length === 0) return null;

	const t = getChartThemeTokens(isDark);
	const treeData = allocationTree.map((node) =>
		mapTreemapNode(node, colorMetric, locale, 0),
	);
	const isDrawdown = colorMetric === "athDrawdownPct";
	const isZh = locale === "zh_CN";

	return {
		tooltip: {
			backgroundColor: t.tooltipBg,
			borderColor: t.tooltipBorder,
			textStyle: { color: t.textPrimary },
			formatter: (params: unknown) => {
				const item = params as {
					name?: string;
					data?: AllocationNode;
				};
				const node = item.data;
				if (!node) return escapeHtml(item.name ?? "");
				const lines = [`<strong>${escapeHtml(node.name)}</strong>`];
				lines.push(`${isZh ? "权重" : "Weight"}: ${node.value[0].toFixed(1)}%`);
				if (node.price !== undefined) {
					lines.push(`${isZh ? "现价" : "Price"}: $${node.price.toFixed(2)}`);
				}
				if (
					node.expenseRatioPct !== undefined &&
					node.expenseRatioPct !== null
				) {
					lines.push(
						`${isZh ? "费率" : "Expense Ratio"}: ${node.expenseRatioPct.toFixed(2)}%`,
					);
				}
				if (node.oneYearChangePct !== undefined) {
					lines.push(
						`${isZh ? "近一年涨跌" : "1Y Change"}: ${fmtSignedPct(node.oneYearChangePct)}`,
					);
				}
				if (node.athDrawdownPct !== undefined) {
					lines.push(
						`${isZh ? "历史高点回撤" : "ATH Drawdown"}: ${fmtSignedPct(node.athDrawdownPct)}`,
					);
				}
				if (node.countsToward) {
					lines.push(
						`${isZh ? "计入目标" : "Counts Toward"}: ${escapeHtml(node.countsToward)}`,
					);
				}
				return lines.join("<br/>");
			},
		},
		visualMap: {
			type: "continuous",
			show: false,
			dimension: 1,
			min: isDrawdown ? -50 : -30,
			max: isDrawdown ? 0 : 30,
			inRange: {
				color: isDrawdown
					? [t.negative, t.neutral]
					: [t.negative, t.neutral, t.positive],
			},
		},
		series: [
			{
				name: isZh ? "投资组合" : "Portfolio",
				type: "treemap",
				roam: false,
				nodeClick: "zoomToNode",
				breadcrumb: { show: true, bottom: 0 },
				visualDimension: 1,
				label: {
					show: true,
					formatter: (params: unknown) => {
						const item = params as { name?: string; value?: number | number[] };
						const weight = Array.isArray(item.value)
							? item.value[0]
							: item.value;
						if (typeof weight !== "number" || Number.isNaN(weight)) {
							return item.name ?? "";
						}
						return `${item.name ?? ""}\n${weight.toFixed(1)}%`;
					},
					color: "#ffffff",
					fontWeight: 600,
					fontSize: 12,
				},
				upperLabel: {
					show: true,
					height: 24,
					color: t.textPrimary,
					backgroundColor: "transparent",
				},
				itemStyle: {
					borderColor: t.border,
					borderWidth: 2,
					gapWidth: 2,
				},
				levels: [
					{
						itemStyle: {
							borderColor: t.border,
							borderWidth: 3,
							gapWidth: 3,
						},
					},
					{
						itemStyle: {
							borderColor: t.border,
							borderWidth: 2,
							gapWidth: 2,
						},
					},
				],
				data: treeData,
			},
		],
	};
}

export function buildExposureBarOption(
	exposureTargets: ExposureTargetRow[],
	isDark: boolean,
	locale: Locale = "zh_CN",
): EChartsCoreOption | null {
	if (exposureTargets.length === 0) return null;

	const t = getChartThemeTokens(isDark);
	const isZh = locale === "zh_CN";
	return {
		color: [t.palette[0], t.palette[2]],
		tooltip: {
			trigger: "axis",
			axisPointer: { type: "shadow" },
			backgroundColor: t.tooltipBg,
			borderColor: t.tooltipBorder,
			textStyle: { color: t.textPrimary },
		},
		legend: {
			top: 0,
			textStyle: { color: t.textMuted, fontSize: 12 },
		},
		grid: {
			left: 64,
			right: 24,
			top: 36,
			bottom: 28,
		},
		dataset: {
			dimensions: ["target", "securitiesPct", "futuresPct"],
			source: exposureTargets,
		},
		xAxis: {
			type: "value",
			axisLabel: { color: t.textMuted, formatter: "{value}%" },
			splitLine: { lineStyle: { color: t.splitLine } },
		},
		yAxis: {
			type: "category",
			inverse: true,
			axisLabel: { color: t.textPrimary, fontWeight: 600, interval: 0 },
		},
		series: [
			{
				name: isZh ? "现货 / ETF" : "Securities",
				type: "bar",
				stack: "exposure",
				barMaxWidth: 22,
				encode: { x: "securitiesPct", y: "target" },
			},
			{
				name: isZh ? "期货敞口" : "Futures",
				type: "bar",
				stack: "exposure",
				barMaxWidth: 22,
				encode: { x: "futuresPct", y: "target" },
			},
		],
	};
}

export function buildDrawdownBarOption(
	holdings: HoldingRow[],
	isDark: boolean,
	locale: Locale = "zh_CN",
): EChartsCoreOption | null {
	const rows = holdings
		.filter((h) => h.athDrawdownPct !== null || h.ytdDrawdownPct !== null)
		.map((h) => ({
			ticker: h.ticker,
			ath: h.athDrawdownPct ?? 0,
			ytd: h.ytdDrawdownPct ?? 0,
		}));
	if (rows.length === 0) return null;

	const t = getChartThemeTokens(isDark);
	const isZh = locale === "zh_CN";
	return {
		color: [t.palette[4], t.palette[3]],
		tooltip: {
			trigger: "axis",
			axisPointer: { type: "shadow" },
			backgroundColor: t.tooltipBg,
			borderColor: t.tooltipBorder,
			textStyle: { color: t.textPrimary },
		},
		legend: {
			top: 0,
			textStyle: { color: t.textMuted, fontSize: 12 },
		},
		grid: {
			left: 64,
			right: 24,
			top: 36,
			bottom: 28,
		},
		dataset: {
			dimensions: ["ticker", "ath", "ytd"],
			source: rows,
		},
		xAxis: {
			type: "value",
			axisLabel: { color: t.textMuted, formatter: "{value}%" },
			splitLine: { lineStyle: { color: t.splitLine } },
		},
		yAxis: {
			type: "category",
			inverse: true,
			axisLabel: { color: t.textPrimary, fontWeight: 600, interval: 0 },
		},
		series: [
			{
				name: isZh ? "历史高点回撤" : "ATH Drawdown",
				type: "bar",
				barMaxWidth: 14,
				encode: { x: "ath", y: "ticker" },
			},
			{
				name: isZh ? "年内高点回撤" : "YTD Drawdown",
				type: "bar",
				barMaxWidth: 14,
				encode: { x: "ytd", y: "ticker" },
			},
		],
	};
}

export function buildNavLineOption(
	navHistory: NavSeriesDataset,
	isDark: boolean,
	locale: Locale = "zh_CN",
): EChartsCoreOption | null {
	if (navHistory.source.length === 0 || navHistory.dimensions.length < 2) {
		return null;
	}

	const t = getChartThemeTokens(isDark);
	const xDim = navHistory.dimensions[0];
	const valueDims = navHistory.dimensions.slice(1);
	const isZh = locale === "zh_CN";

	return {
		color: t.palette,
		tooltip: {
			trigger: "axis",
			backgroundColor: t.tooltipBg,
			borderColor: t.tooltipBorder,
			textStyle: { color: t.textPrimary },
		},
		legend: {
			top: 0,
			textStyle: { color: t.textMuted, fontSize: 12 },
		},
		grid: {
			left: 48,
			right: 20,
			top: 40,
			bottom: 58,
		},
		dataset: {
			dimensions: navHistory.dimensions,
			source: navHistory.source,
		},
		xAxis: {
			type: "time",
			axisLabel: { color: t.textMuted },
			splitLine: { show: false },
		},
		yAxis: {
			type: "value",
			scale: true,
			axisLabel: { color: t.textMuted },
			splitLine: { lineStyle: { color: t.splitLine } },
		},
		dataZoom: [
			{ type: "inside" },
			{
				type: "slider",
				height: 22,
				bottom: 8,
				borderColor: t.splitLine,
				textStyle: { color: t.textMuted },
			},
		],
		series: valueDims.map((dim, idx) => ({
			name: isZh && dim === "Portfolio" ? "组合净值" : dim,
			type: "line",
			showSymbol: false,
			smooth: 0.15,
			lineStyle: { width: idx === 0 ? 2.5 : 1.75 },
			encode: { x: xDim, y: dim },
		})),
	};
}

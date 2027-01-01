<script lang="ts">
import { BarChart, LineChart, PieChart, TreemapChart } from "echarts/charts";
import {
	DatasetComponent,
	DataZoomComponent,
	GridComponent,
	LegendComponent,
	TooltipComponent,
	VisualMapComponent,
} from "echarts/components";
import * as echarts from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { onDestroy, onMount } from "svelte";
import type { Locale } from "@/types/config";
import type {
	HoldingRow,
	PortfolioSnapshot,
	TreemapColorMetric,
} from "@/types/portfolio";
import {
	buildAllocationDonutOption,
	buildAllocationTreemapOption,
	buildDrawdownBarOption,
	buildExposureBarOption,
	buildNavLineOption,
	translateBucketLabel,
} from "@/utils/portfolio-charts";

echarts.use([
	PieChart,
	TreemapChart,
	BarChart,
	LineChart,
	DatasetComponent,
	TooltipComponent,
	LegendComponent,
	GridComponent,
	VisualMapComponent,
	DataZoomComponent,
	CanvasRenderer,
]);

export let snapshot: PortfolioSnapshot;
export let defaultLang: Locale = "zh_CN";

type BucketFilter = "All" | "Core" | "Satellite" | "Futures";
type SortKey =
	| "weightPct"
	| "exposurePct"
	| "oneYearChangePct"
	| "athDrawdownPct"
	| "ytdDrawdownPct";

interface DashboardCopy {
	title: string;
	sampleData: string;
	asOf: string;
	positions: string;
	lightMode: string;
	darkMode: string;
	langBtn: string;
	kpiTotalExposure: string;
	kpiGrossSecurities: string;
	kpiFuturesExposure: string;
	kpiNetCash: string;
	kpiBorrowing: string;
	chartAllocationTitle: string;
	noAllocationData: string;
	chartTreemapTitle: string;
	metricReturn: string;
	metricDrawdown: string;
	noTreemapData: string;
	chartExposureTitle: string;
	noExposureData: string;
	chartDrawdownTitle: string;
	noDrawdownData: string;
	chartNavTitle: string;
	tableTitle: string;
	emptyTable: string;
	colTicker: string;
	colBucket: string;
	colType: string;
	colWeight: string;
	colExposure: string;
	colPrice: string;
	colEr: string;
	col1Y: string;
	colAthDd: string;
	colYtdDd: string;
	filterLabels: Record<BucketFilter, string>;
	assetClassLabels: Record<HoldingRow["assetClass"], string>;
}

const COPY: Record<Locale, DashboardCopy> = {
	zh_CN: {
		title: "投资组合",
		sampleData: "示例数据",
		asOf: "数据日期",
		positions: "个标的",
		lightMode: "浅色模式",
		darkMode: "深色模式",
		langBtn: "EN",
		kpiTotalExposure: "总敞口",
		kpiGrossSecurities: "现货权益",
		kpiFuturesExposure: "期货敞口",
		kpiNetCash: "净现金",
		kpiBorrowing: "杠杆借款",
		chartAllocationTitle: "大类占比",
		noAllocationData: "暂无配置数据",
		chartTreemapTitle: "持仓热力图（面积 = 权重）",
		metricReturn: "近一年涨跌",
		metricDrawdown: "历史高点回撤",
		noTreemapData: "暂无热力图数据",
		chartExposureTitle: "目标敞口分布",
		noExposureData: "暂无敞口数据",
		chartDrawdownTitle: "高点回撤对比",
		noDrawdownData: "暂无回撤数据",
		chartNavTitle: "归一化净值走势（基期 = 100）",
		tableTitle: "持仓明细",
		emptyTable: "当前分类下暂无持仓",
		colTicker: "标的",
		colBucket: "分层",
		colType: "类型",
		colWeight: "权重",
		colExposure: "敞口",
		colPrice: "现价",
		colEr: "费率",
		col1Y: "近一年",
		colAthDd: "历史回撤",
		colYtdDd: "年内回撤",
		filterLabels: {
			All: "全部",
			Core: "核心",
			Satellite: "卫星",
			Futures: "期货",
		},
		assetClassLabels: {
			ETF: "ETF",
			Equity: "个股",
			Crypto: "加密货币",
			Futures: "期货",
		},
	},
	en: {
		title: "Portfolio",
		sampleData: "Sample Data",
		asOf: "As of",
		positions: "Positions",
		lightMode: "Light Mode",
		darkMode: "Dark Mode",
		langBtn: "中",
		kpiTotalExposure: "Total Exposure",
		kpiGrossSecurities: "Gross Securities",
		kpiFuturesExposure: "Futures Exposure",
		kpiNetCash: "Net Cash",
		kpiBorrowing: "Borrowing / Equity",
		chartAllocationTitle: "Bucket Allocation",
		noAllocationData: "No allocation data",
		chartTreemapTitle: "Holdings Map (Area = Weight)",
		metricReturn: "1Y Return",
		metricDrawdown: "ATH Drawdown",
		noTreemapData: "No treemap data",
		chartExposureTitle: "Exposure by Target",
		noExposureData: "No exposure data",
		chartDrawdownTitle: "Peak Drawdowns",
		noDrawdownData: "No drawdown data",
		chartNavTitle: "Normalized Performance (Base = 100)",
		tableTitle: "Holdings Breakdown",
		emptyTable: "No positions in this category",
		colTicker: "Ticker",
		colBucket: "Bucket",
		colType: "Type",
		colWeight: "Weight",
		colExposure: "Exposure",
		colPrice: "Price",
		colEr: "ER",
		col1Y: "1Y",
		colAthDd: "ATH DD",
		colYtdDd: "YTD DD",
		filterLabels: {
			All: "All",
			Core: "Core",
			Satellite: "Satellite",
			Futures: "Futures",
		},
		assetClassLabels: {
			ETF: "ETF",
			Equity: "Equity",
			Crypto: "Crypto",
			Futures: "Futures",
		},
	},
};

const LANG_STORAGE_KEY = "portfolio-lang";

let locale: Locale = defaultLang;
let isDark = false;
let treemapMetric: TreemapColorMetric = "oneYearChangePct";
let bucketFilter: BucketFilter = "All";
let sortKey: SortKey = "exposurePct";
let sortDesc = true;

let donutEl: HTMLDivElement | null = null;
let treemapEl: HTMLDivElement | null = null;
let exposureEl: HTMLDivElement | null = null;
let drawdownEl: HTMLDivElement | null = null;
let navEl: HTMLDivElement | null = null;

let donutChart: echarts.ECharts | null = null;
let treemapChart: echarts.ECharts | null = null;
let exposureChart: echarts.ECharts | null = null;
let drawdownChart: echarts.ECharts | null = null;
let navChart: echarts.ECharts | null = null;

let resizeObserver: ResizeObserver | null = null;
let themeObserver: MutationObserver | null = null;

function formatPct(value: number | null, signed = false): string {
	if (value === null || Number.isNaN(value)) return "—";
	const sign = signed && value > 0 ? "+" : "";
	return `${sign}${value.toFixed(1)}%`;
}

function toggleTheme() {
	const nextDark = !document.documentElement.classList.contains("dark");
	document.documentElement.classList.toggle("dark", nextDark);
	localStorage.theme = nextDark ? "dark" : "light";
	isDark = nextDark;
}

function toggleLocale() {
	locale = locale === "zh_CN" ? "en" : "zh_CN";
	localStorage.setItem(LANG_STORAGE_KEY, locale);
	document.documentElement.lang = locale === "en" ? "en" : "zh-CN";
}

function toggleSort(key: SortKey) {
	if (sortKey === key) {
		sortDesc = !sortDesc;
	} else {
		sortKey = key;
		sortDesc = true;
	}
}

function renderAllCharts() {
	if (donutChart) {
		const opt = buildAllocationDonutOption(
			snapshot.allocationTree,
			isDark,
			locale,
		);
		if (opt) donutChart.setOption(opt, true);
	}
	if (treemapChart) {
		const opt = buildAllocationTreemapOption(
			snapshot.allocationTree,
			treemapMetric,
			isDark,
			locale,
		);
		if (opt) treemapChart.setOption(opt, true);
	}
	if (exposureChart) {
		const opt = buildExposureBarOption(
			snapshot.exposureTargets,
			isDark,
			locale,
		);
		if (opt) exposureChart.setOption(opt, true);
	}
	if (drawdownChart) {
		const opt = buildDrawdownBarOption(snapshot.holdings, isDark, locale);
		if (opt) drawdownChart.setOption(opt, true);
	}
	if (navChart) {
		const opt = buildNavLineOption(snapshot.navHistory, isDark, locale);
		if (opt) navChart.setOption(opt, true);
	}
}

function initCharts() {
	if (donutEl && !donutChart) donutChart = echarts.init(donutEl);
	if (treemapEl && !treemapChart) treemapChart = echarts.init(treemapEl);
	if (exposureEl && !exposureChart) exposureChart = echarts.init(exposureEl);
	if (drawdownEl && !drawdownChart) drawdownChart = echarts.init(drawdownEl);
	if (navEl && !navChart) navChart = echarts.init(navEl);
	renderAllCharts();
}

onMount(() => {
	const queryLang = new URLSearchParams(window.location.search).get("lang");
	const storedLang = localStorage.getItem(LANG_STORAGE_KEY);
	const chosen = queryLang || storedLang || defaultLang;
	locale = chosen.toLowerCase().startsWith("en") ? "en" : "zh_CN";
	document.documentElement.lang = locale === "en" ? "en" : "zh-CN";

	isDark = document.documentElement.classList.contains("dark");
	initCharts();

	resizeObserver = new ResizeObserver(() => {
		donutChart?.resize();
		treemapChart?.resize();
		exposureChart?.resize();
		drawdownChart?.resize();
		navChart?.resize();
	});

	for (const el of [donutEl, treemapEl, exposureEl, drawdownEl, navEl]) {
		if (el) resizeObserver.observe(el);
	}

	themeObserver = new MutationObserver(() => {
		const currentDark = document.documentElement.classList.contains("dark");
		if (currentDark !== isDark) {
			isDark = currentDark;
		}
	});
	themeObserver.observe(document.documentElement, {
		attributes: true,
		attributeFilter: ["class"],
	});
});

onDestroy(() => {
	resizeObserver?.disconnect();
	themeObserver?.disconnect();
	donutChart?.dispose();
	treemapChart?.dispose();
	exposureChart?.dispose();
	drawdownChart?.dispose();
	navChart?.dispose();
});

$: t = COPY[locale];

$: if (
	donutChart ||
	treemapChart ||
	exposureChart ||
	drawdownChart ||
	navChart
) {
	void isDark;
	void treemapMetric;
	void locale;
	renderAllCharts();
}

$: hasNavData =
	snapshot.navHistory.source.length > 0 &&
	snapshot.navHistory.dimensions.length >= 2;
$: drawdownRowsCount = snapshot.holdings.filter(
	(h) => h.athDrawdownPct !== null || h.ytdDrawdownPct !== null,
).length;
$: barChartHeight = Math.max(
	288,
	Math.max(snapshot.exposureTargets.length, drawdownRowsCount) * 24 + 64,
);
$: hasDrawdownData = drawdownRowsCount > 0;

$: filteredHoldings = snapshot.holdings
	.filter(
		(h: HoldingRow) => bucketFilter === "All" || h.bucket === bucketFilter,
	)
	.sort((a: HoldingRow, b: HoldingRow) => {
		const av = a[sortKey];
		const bv = b[sortKey];
		if (av === null && bv === null) return 0;
		if (av === null) return 1;
		if (bv === null) return -1;
		return sortDesc ? bv - av : av - bv;
	});
</script>

<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
	<header class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-zinc-800 pb-5">
		<div>
			<div class="flex items-center gap-3">
				<h1 class="text-2xl sm:text-3xl font-bold tracking-tight">{t.title}</h1>
				{#if snapshot.summary.sampleData}
					<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
						{t.sampleData}
					</span>
				{/if}
			</div>
			<p class="text-sm text-slate-500 dark:text-zinc-400 mt-1">
				{t.asOf} {snapshot.summary.asOf} &middot; {snapshot.summary.currency} &middot; {snapshot.summary.holdingsCount} {t.positions}
			</p>
		</div>

		<div class="flex items-center gap-2">
			<button
				type="button"
				on:click={toggleLocale}
				class="px-3 py-2 rounded-lg text-sm font-bold border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-800 transition"
			>
				{t.langBtn}
			</button>
			<button
				type="button"
				on:click={toggleTheme}
				class="px-3.5 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-800 transition"
			>
				{isDark ? t.lightMode : t.darkMode}
			</button>
		</div>
	</header>

	<section class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
		<div class="rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-4">
			<div class="text-xs text-slate-500 dark:text-zinc-400">{t.kpiTotalExposure}</div>
			<div class="text-2xl font-bold mt-1">{snapshot.summary.totalExposurePct.toFixed(1)}%</div>
		</div>
		<div class="rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-4">
			<div class="text-xs text-slate-500 dark:text-zinc-400">{t.kpiGrossSecurities}</div>
			<div class="text-2xl font-bold mt-1">{snapshot.summary.grossExposurePct.toFixed(1)}%</div>
		</div>
		<div class="rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-4">
			<div class="text-xs text-slate-500 dark:text-zinc-400">{t.kpiFuturesExposure}</div>
			<div class="text-2xl font-bold mt-1">{snapshot.summary.futuresExposurePct.toFixed(1)}%</div>
		</div>
		<div class="rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-4">
			<div class="text-xs text-slate-500 dark:text-zinc-400">{t.kpiNetCash}</div>
			<div class="text-2xl font-bold mt-1">{snapshot.summary.netCashPct.toFixed(1)}%</div>
		</div>
		<div class="rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-4">
			<div class="text-xs text-slate-500 dark:text-zinc-400">{t.kpiBorrowing}</div>
			<div class="text-2xl font-bold mt-1">{snapshot.summary.borrowingPct.toFixed(1)}%</div>
		</div>
	</section>

	<section class="grid grid-cols-1 lg:grid-cols-12 gap-5">
		<div class="lg:col-span-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-5">
			<h2 class="text-base font-bold mb-3">{t.chartAllocationTitle}</h2>
			{#if snapshot.allocationTree.length === 0}
				<div class="h-72 flex items-center justify-center text-sm text-slate-400">{t.noAllocationData}</div>
			{:else}
				<div bind:this={donutEl} class="w-full h-72"></div>
			{/if}
		</div>

		<div class="lg:col-span-7 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-5">
			<div class="flex flex-wrap items-center justify-between gap-2 mb-3">
				<h2 class="text-base font-bold">{t.chartTreemapTitle}</h2>
				<div class="flex gap-1.5 text-xs">
					<button
						type="button"
						on:click={() => (treemapMetric = "oneYearChangePct")}
						class:bg-blue-600={treemapMetric === "oneYearChangePct"}
						class:text-white={treemapMetric === "oneYearChangePct"}
						class="px-2.5 py-1 rounded-md border border-slate-200 dark:border-zinc-700 font-medium transition"
					>
						{t.metricReturn}
					</button>
					<button
						type="button"
						on:click={() => (treemapMetric = "athDrawdownPct")}
						class:bg-blue-600={treemapMetric === "athDrawdownPct"}
						class:text-white={treemapMetric === "athDrawdownPct"}
						class="px-2.5 py-1 rounded-md border border-slate-200 dark:border-zinc-700 font-medium transition"
					>
						{t.metricDrawdown}
					</button>
				</div>
			</div>
			{#if snapshot.allocationTree.length === 0}
				<div class="h-72 flex items-center justify-center text-sm text-slate-400">{t.noTreemapData}</div>
			{:else}
				<div bind:this={treemapEl} class="w-full h-72"></div>
			{/if}
		</div>
	</section>

	<section class="grid grid-cols-1 lg:grid-cols-2 gap-5">
		<div class="rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-5">
			<h2 class="text-base font-bold mb-3">{t.chartExposureTitle}</h2>
			{#if snapshot.exposureTargets.length === 0}
				<div class="h-72 flex items-center justify-center text-sm text-slate-400">{t.noExposureData}</div>
			{:else}
				<div bind:this={exposureEl} style="height: {barChartHeight}px" class="w-full"></div>
			{/if}
		</div>

		<div class="rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-5">
			<h2 class="text-base font-bold mb-3">{t.chartDrawdownTitle}</h2>
			{#if !hasDrawdownData}
				<div class="h-72 flex items-center justify-center text-sm text-slate-400">{t.noDrawdownData}</div>
			{:else}
				<div bind:this={drawdownEl} style="height: {barChartHeight}px" class="w-full"></div>
			{/if}
		</div>
	</section>

	{#if hasNavData}
		<section class="rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-5">
			<h2 class="text-base font-bold mb-3">{t.chartNavTitle}</h2>
			<div bind:this={navEl} class="w-full h-80"></div>
		</section>
	{/if}

	<section class="rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-5">
		<div class="flex flex-wrap items-center justify-between gap-3 mb-4">
			<h2 class="text-base font-bold">{t.tableTitle}</h2>
			<div class="flex flex-wrap gap-1.5 text-xs">
				{#each ["All", "Core", "Satellite", "Futures"] as tab}
					<button
						type="button"
						on:click={() => (bucketFilter = tab as BucketFilter)}
						class:bg-blue-600={bucketFilter === tab}
						class:text-white={bucketFilter === tab}
						class="px-3 py-1 rounded-md border border-slate-200 dark:border-zinc-700 font-medium transition"
					>
						{t.filterLabels[tab as BucketFilter]}
					</button>
				{/each}
			</div>
		</div>

		<div class="overflow-x-auto">
			<table class="w-full text-sm text-left border-collapse">
				<thead>
					<tr class="border-b border-slate-200 dark:border-zinc-800 text-xs text-slate-500 dark:text-zinc-400">
						<th class="py-2.5 pr-4 font-semibold">{t.colTicker}</th>
						<th class="py-2.5 px-3 font-semibold">{t.colBucket}</th>
						<th class="py-2.5 px-3 font-semibold">{t.colType}</th>
						<th class="py-2.5 px-3 font-semibold text-right">
							<button type="button" on:click={() => toggleSort("weightPct")} class="hover:text-blue-500">
								{t.colWeight} {sortKey === "weightPct" ? (sortDesc ? "↓" : "↑") : ""}
							</button>
						</th>
						<th class="py-2.5 px-3 font-semibold text-right">
							<button type="button" on:click={() => toggleSort("exposurePct")} class="hover:text-blue-500">
								{t.colExposure} {sortKey === "exposurePct" ? (sortDesc ? "↓" : "↑") : ""}
							</button>
						</th>
						<th class="py-2.5 px-3 font-semibold text-right">{t.colPrice}</th>
						<th class="py-2.5 px-3 font-semibold text-right">{t.colEr}</th>
						<th class="py-2.5 px-3 font-semibold text-right">
							<button type="button" on:click={() => toggleSort("oneYearChangePct")} class="hover:text-blue-500">
								{t.col1Y} {sortKey === "oneYearChangePct" ? (sortDesc ? "↓" : "↑") : ""}
							</button>
						</th>
						<th class="py-2.5 px-3 font-semibold text-right">
							<button type="button" on:click={() => toggleSort("athDrawdownPct")} class="hover:text-blue-500">
								{t.colAthDd} {sortKey === "athDrawdownPct" ? (sortDesc ? "↓" : "↑") : ""}
							</button>
						</th>
						<th class="py-2.5 pl-3 font-semibold text-right">
							<button type="button" on:click={() => toggleSort("ytdDrawdownPct")} class="hover:text-blue-500">
								{t.colYtdDd} {sortKey === "ytdDrawdownPct" ? (sortDesc ? "↓" : "↑") : ""}
							</button>
						</th>
					</tr>
				</thead>
				<tbody>
					{#if filteredHoldings.length === 0}
						<tr>
							<td colspan="10" class="py-8 text-center text-slate-400">
								{t.emptyTable}
							</td>
						</tr>
					{:else}
						{#each filteredHoldings as row}
							<tr class="border-b border-slate-100 dark:border-zinc-800/70 hover:bg-slate-50 dark:hover:bg-zinc-800/40">
								<td class="py-2.5 pr-4">
									<div class="font-bold">{row.ticker}</div>
									<div class="text-xs text-slate-500 dark:text-zinc-400">
										{row.name}{row.countsToward ? ` -> ${row.countsToward}` : ""}
									</div>
								</td>
								<td class="py-2.5 px-3 text-xs">{translateBucketLabel(row.bucket, locale)}</td>
								<td class="py-2.5 px-3 text-xs">{t.assetClassLabels[row.assetClass]}</td>
								<td class="py-2.5 px-3 text-right font-mono">{formatPct(row.weightPct)}</td>
								<td class="py-2.5 px-3 text-right font-mono font-semibold">{formatPct(row.exposurePct)}</td>
								<td class="py-2.5 px-3 text-right font-mono">{row.price !== null ? `$${row.price.toFixed(2)}` : "—"}</td>
								<td class="py-2.5 px-3 text-right font-mono">{row.expenseRatioPct !== null ? `${row.expenseRatioPct.toFixed(2)}%` : "—"}</td>
								<td
									class="py-2.5 px-3 text-right font-mono"
									class:text-emerald-600={(row.oneYearChangePct ?? 0) > 0}
									class:dark:text-emerald-400={(row.oneYearChangePct ?? 0) > 0}
									class:text-rose-600={(row.oneYearChangePct ?? 0) < 0}
									class:dark:text-rose-400={(row.oneYearChangePct ?? 0) < 0}
								>
									{formatPct(row.oneYearChangePct, true)}
								</td>
								<td class="py-2.5 px-3 text-right font-mono text-rose-600 dark:text-rose-400">
									{formatPct(row.athDrawdownPct)}
								</td>
								<td class="py-2.5 pl-3 text-right font-mono text-amber-600 dark:text-amber-400">
									{formatPct(row.ytdDrawdownPct)}
								</td>
							</tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</section>
</div>

import { describe, expect, it } from "vitest";
import rawSnapshot from "@/data/portfolio.json";
import type { PortfolioSnapshot } from "@/types/portfolio";
import {
	buildAllocationDonutOption,
	buildAllocationTreemapOption,
	buildDrawdownBarOption,
	buildExposureBarOption,
	buildNavLineOption,
} from "@/utils/portfolio-charts";

const snapshot = rawSnapshot as unknown as PortfolioSnapshot;

const FORBIDDEN_KEYS = new Set([
	"shares",
	"quantity",
	"contracts",
	"accountvalue",
	"notional",
	"equity",
	"broker",
	"account",
]);

function collectKeys(node: unknown): string[] {
	if (Array.isArray(node)) {
		return node.flatMap(collectKeys);
	}
	if (node !== null && typeof node === "object") {
		return Object.entries(node).flatMap(([key, value]) => [
			key.toLowerCase(),
			...collectKeys(value),
		]);
	}
	return [];
}

describe("portfolio JSON contract", () => {
	it("contains schemaVersion 1.0, ECharts-ready structures, and zero private keys", () => {
		expect(snapshot.schemaVersion).toBe("1.0");
		expect(snapshot.allocationTree.length).toBeGreaterThan(0);
		expect(snapshot.exposureTargets.length).toBeGreaterThan(0);
		expect(snapshot.holdings.length).toBeGreaterThan(0);
		expect(snapshot.navHistory.dimensions[0]).toBe("date");
		expect(Array.isArray(snapshot.navHistory.source)).toBe(true);

		for (const node of snapshot.allocationTree) {
			expect(Array.isArray(node.value)).toBe(true);
			expect(node.value).toHaveLength(2);
		}

		for (const key of collectKeys(snapshot)) {
			expect(FORBIDDEN_KEYS.has(key)).toBe(false);
		}
	});
});

describe("ECharts option builders", () => {
	it("builds allocation donut option and returns null on empty input", () => {
		expect(buildAllocationDonutOption([], false)).toBeNull();

		const zhLight = buildAllocationDonutOption(snapshot.allocationTree, false);
		const enDark = buildAllocationDonutOption(
			snapshot.allocationTree,
			true,
			"en",
		);
		expect(zhLight).not.toBeNull();
		expect(enDark).not.toBeNull();
		expect(JSON.stringify(zhLight)).toContain("核心");
		expect(JSON.stringify(enDark)).toContain("Core");
		expect(JSON.stringify(zhLight)).not.toEqual(JSON.stringify(enDark));
	});

	it("builds allocation treemap option for both color metrics", () => {
		expect(
			buildAllocationTreemapOption([], "oneYearChangePct", false),
		).toBeNull();

		const byReturn = buildAllocationTreemapOption(
			snapshot.allocationTree,
			"oneYearChangePct",
			false,
		);
		const byDrawdown = buildAllocationTreemapOption(
			snapshot.allocationTree,
			"athDrawdownPct",
			true,
		);
		expect(byReturn).not.toBeNull();
		expect(byDrawdown).not.toBeNull();
		expect(JSON.stringify(byReturn)).not.toEqual(JSON.stringify(byDrawdown));
	});

	it("builds stacked exposure bar option using dataset binding", () => {
		expect(buildExposureBarOption([], false)).toBeNull();

		const option = buildExposureBarOption(snapshot.exposureTargets, false) as {
			dataset: { dimensions: string[]; source: unknown[] };
			series: Array<{ stack: string }>;
		};
		expect(option.dataset.dimensions).toEqual([
			"target",
			"securitiesPct",
			"futuresPct",
		]);
		expect(option.dataset.source.length).toBe(snapshot.exposureTargets.length);
		expect(option.series).toHaveLength(2);
		expect(option.series[0].stack).toBe("exposure");
	});

	it("builds drawdown bar option filtering null-only futures rows", () => {
		expect(buildDrawdownBarOption([], false)).toBeNull();

		const option = buildDrawdownBarOption(snapshot.holdings, false) as {
			dataset: { source: Array<{ ticker: string }> };
		};
		const tickers = option.dataset.source.map((r) => r.ticker);
		expect(tickers).not.toContain("MNQ");
		expect(tickers).not.toContain("MES");
		expect(tickers.length).toBeGreaterThan(0);
	});

	it("builds time-series NAV line option and returns null when empty", () => {
		expect(
			buildNavLineOption({ dimensions: ["date"], source: [] }, false),
		).toBeNull();

		const sampleNav = {
			dimensions: ["date", "Portfolio", "SPY", "QQQ"],
			source: [
				{ date: "2026-01-01", Portfolio: 100, SPY: 100, QQQ: 100 },
				{ date: "2026-02-01", Portfolio: 103.2, SPY: 102.4, QQQ: 103.8 },
			],
		};

		const zhOption = buildNavLineOption(sampleNav, false, "zh_CN") as {
			xAxis: { type: string };
			series: Array<{ name: string; type: string }>;
		};
		expect(zhOption.xAxis.type).toBe("time");
		expect(zhOption.series.map((s) => s.name)).toEqual([
			"组合净值",
			"SPY",
			"QQQ",
		]);

		const enOption = buildNavLineOption(sampleNav, false, "en") as {
			series: Array<{ name: string; type: string }>;
		};
		expect(enOption.series.map((s) => s.name)).toEqual([
			"Portfolio",
			"SPY",
			"QQQ",
		]);
	});

	it("supports Crypto assets, negative cash (no Cash treemap node), and formatted treemap labels", () => {
		const cryptoSnapshot: PortfolioSnapshot = {
			schemaVersion: "1.0",
			summary: {
				asOf: "2026-12-02",
				currency: "USD",
				grossExposurePct: 105.0,
				netCashPct: -5.0,
				borrowingPct: 5.0,
				futuresExposurePct: 10.0,
				totalExposurePct: 115.0,
				holdingsCount: 3,
			},
			allocationTree: [
				{
					name: "Core",
					value: [92.7, 12.0],
					bucket: "Core",
					children: [
						{
							name: "QQQM",
							value: [92.7, 12.0],
							ticker: "QQQM",
							assetClass: "ETF",
							bucket: "Core",
							price: 274.35,
							expenseRatioPct: 0.15,
							oneYearChangePct: 12.0,
							athDrawdownPct: -12.3,
							ytdDrawdownPct: -12.3,
							countsToward: "QNDX",
						},
					],
				},
				{
					name: "Satellite",
					value: [12.3, -20.0],
					bucket: "Satellite",
					children: [
						{
							name: "BTC",
							value: [12.3, -20.0],
							ticker: "BTC",
							assetClass: "Crypto",
							bucket: "Satellite",
							price: 60000.0,
							expenseRatioPct: null,
							oneYearChangePct: -20.0,
							athDrawdownPct: -50.0,
							ytdDrawdownPct: -37.5,
							countsToward: null,
						},
					],
				},
			],
			exposureTargets: [
				{
					target: "QNDX",
					bucket: "Core",
					securitiesPct: 92.7,
					futuresPct: 10.0,
					totalPct: 102.7,
				},
				{
					target: "BTC",
					bucket: "Satellite",
					securitiesPct: 12.3,
					futuresPct: 0.0,
					totalPct: 12.3,
				},
			],
			holdings: [
				{
					ticker: "QQQM",
					name: "Invesco NASDAQ 100 ETF Shares",
					assetClass: "ETF",
					bucket: "Core",
					weightPct: 92.7,
					exposurePct: 92.7,
					price: 274.35,
					expenseRatioPct: 0.15,
					oneYearChangePct: 12.0,
					athDrawdownPct: -12.3,
					ytdDrawdownPct: -12.3,
					countsToward: "QNDX",
				},
				{
					ticker: "BTC",
					name: "Bitcoin USD",
					assetClass: "Crypto",
					bucket: "Satellite",
					weightPct: 12.3,
					exposurePct: 12.3,
					price: 60000.0,
					expenseRatioPct: null,
					oneYearChangePct: -20.0,
					athDrawdownPct: -50.0,
					ytdDrawdownPct: -37.5,
					countsToward: null,
				},
				{
					ticker: "MNQ",
					name: "Micro E-mini Nasdaq-100 Futures",
					assetClass: "Futures",
					bucket: "Futures",
					weightPct: 0.0,
					exposurePct: 10.0,
					price: 26000.0,
					expenseRatioPct: null,
					oneYearChangePct: null,
					athDrawdownPct: null,
					ytdDrawdownPct: null,
					countsToward: "QNDX",
				},
			],
			navHistory: { dimensions: ["date"], source: [] },
		};

		for (const key of collectKeys(cryptoSnapshot)) {
			expect(FORBIDDEN_KEYS.has(key)).toBe(false);
		}
		expect(
			buildAllocationDonutOption(cryptoSnapshot.allocationTree, false),
		).not.toBeNull();
		const treemap = buildAllocationTreemapOption(
			cryptoSnapshot.allocationTree,
			"oneYearChangePct",
			false,
		) as {
			series: Array<{ label: { formatter: (params: unknown) => string } }>;
		};
		const formatted = treemap.series[0].label.formatter({
			name: "BTC",
			value: [12.3, -20.0],
		});
		expect(formatted).toBe("BTC\n12.3%");
		expect(
			buildExposureBarOption(cryptoSnapshot.exposureTargets, false),
		).not.toBeNull();
		expect(
			buildDrawdownBarOption(cryptoSnapshot.holdings, false),
		).not.toBeNull();
		expect(buildNavLineOption(cryptoSnapshot.navHistory, false)).toBeNull();
	});
});

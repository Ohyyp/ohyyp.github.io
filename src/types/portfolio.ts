export type PortfolioBucket = "Core" | "Satellite" | "Cash" | "Futures";

export type PortfolioAssetClass =
	"ETF" | "Equity" | "Crypto" | "Cash" | "Futures";

export type TreemapColorMetric = "oneYearChangePct" | "athDrawdownPct";

export interface PortfolioSummary {
	asOf: string;
	updatedAt?: string;
	currency: string;
	grossExposurePct: number;
	netCashPct: number;
	borrowingPct: number;
	futuresExposurePct: number;
	totalExposurePct: number;
	holdingsCount: number;
	sampleData?: boolean;
}

export interface AllocationNode {
	name: string;
	value: [number, number];
	ticker?: string;
	assetClass?: PortfolioAssetClass;
	bucket?: PortfolioBucket;
	price?: number;
	expenseRatioPct?: number | null;
	oneYearChangePct?: number | null;
	athDrawdownPct?: number | null;
	ytdDrawdownPct?: number | null;
	countsToward?: string | null;
	children?: AllocationNode[];
}

export interface ExposureTargetRow {
	target: string;
	bucket: "Core" | "Satellite";
	securitiesPct: number;
	futuresPct: number;
	totalPct: number;
}

export interface HoldingRow {
	ticker: string;
	name: string;
	assetClass: Exclude<PortfolioAssetClass, "Cash">;
	bucket: Exclude<PortfolioBucket, "Cash">;
	weightPct: number;
	exposurePct: number;
	price: number | null;
	expenseRatioPct: number | null;
	oneYearChangePct: number | null;
	athDrawdownPct: number | null;
	ytdDrawdownPct: number | null;
	countsToward: string | null;
}

export interface NavSeriesDataset {
	dimensions: string[];
	source: Array<Record<string, string | number>>;
}

export interface PortfolioSnapshot {
	schemaVersion: "1.0";
	summary: PortfolioSummary;
	allocationTree: AllocationNode[];
	exposureTargets: ExposureTargetRow[];
	holdings: HoldingRow[];
	navHistory: NavSeriesDataset;
}

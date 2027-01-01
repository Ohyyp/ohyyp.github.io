import fs from "node:fs/promises";
import { buildSnapshot } from "../src/utils/lol-items/build.ts";
import {
	ASSIGNED_ROLES,
	OUTDATED_ITEMS,
} from "../src/utils/lol-items/classify.ts";
import { buildItemRates } from "../src/utils/lol-items/win-rate.ts";

const DATA_DRAGON = "https://ddragon.leagueoflegends.com";
const COMMUNITY_DRAGON = "https://raw.communitydragon.org";
const ARAMHEX = "https://raw.githubusercontent.com/czgreat/aramhex-data/HEAD";
const OUTPUT = new URL("../src/data/mayhem-items.json", import.meta.url);
const WIN_RATES = new URL(
	"../src/data/mayhem-item-win-rates.json",
	import.meta.url,
);

async function getJson(url: string) {
	const response = await fetch(url);
	if (!response.ok) throw new Error(`${response.status} ${url}`);
	return response.json();
}

const [version] = await getJson(`${DATA_DRAGON}/api/versions.json`);
const patch = version.split(".").slice(0, 2).join(".");
const game = `${COMMUNITY_DRAGON}/${patch}/game`;
console.log(`Fetching patch ${patch}`);

const [items, englishItems, bin, strings, map] = await Promise.all([
	getJson(`${DATA_DRAGON}/cdn/${version}/data/zh_CN/item.json`),
	getJson(`${DATA_DRAGON}/cdn/${version}/data/en_US/item.json`),
	getJson(`${game}/items.cdtb.bin.json`),
	getJson(`${game}/zh_cn/data/menu/en_us/lol.stringtable.json`),
	getJson(`${game}/data/maps/shipping/map12/map12.bin.json`),
]);

const englishNames = Object.fromEntries(
	Object.entries(englishItems.data as Record<string, { name: string }>).map(
		([id, item]) => [id, item.name],
	),
);

const snapshot = buildSnapshot(
	{
		version,
		items: items.data,
		englishNames,
		bin,
		strings: strings.entries,
		map,
	},
	(message) => console.warn(`! ${message}`),
);
await fs.writeFile(OUTPUT, `${JSON.stringify(snapshot)}\n`);

const names = new Set(snapshot.items.map((item) => item.name));
for (const name of [...OUTDATED_ITEMS, ...Object.keys(ASSIGNED_ROLES)]) {
	if (!names.has(name))
		console.warn(`! ${name}: classified but not in the pool`);
}

const approximate = snapshot.items.filter((item) => item.approximate).length;
console.log(`Saved ${snapshot.items.length} items, ${approximate} approximate`);

try {
	const latest = await getJson(`${ARAMHEX}/latest.json`);
	if (!Number.isInteger(latest.seq) || !/^patches\/[\w./-]+$/.test(latest.path))
		throw new Error("unexpected win rate index");
	const base = `${ARAMHEX.replace("HEAD", `data-v${latest.seq}`)}/${latest.path}`;
	const [holdings, totals] = await Promise.all([
		getJson(`${base}/hero_item_holdings.json`),
		getJson(`${base}/equipment_heroes.json`),
	]);
	const { rates, pickRates } = buildItemRates(snapshot.items, holdings, totals);
	const count = Object.keys(rates).length;
	if (count < 50) throw new Error(`only ${count} win rates`);
	const winRates = {
		patch: latest.patch,
		until: latest.snapshot_at.slice(0, 10),
		rates,
		pickRates,
	};
	await fs.writeFile(WIN_RATES, `${JSON.stringify(winRates)}\n`);
	console.log(`Saved ${count} win rates for ${latest.patch}`);
} catch (error) {
	console.warn(`! win rates kept unchanged: ${error}`);
}

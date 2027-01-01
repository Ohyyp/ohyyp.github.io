<script lang="ts">
import { onMount } from "svelte";
import rawWinRates from "@/data/mayhem-item-win-rates.json";
import rawSnapshot from "@/data/mayhem-items.json";
import type {
	LolItem,
	LolItemSnapshot,
	LolTier,
	LolWinRates,
} from "@/types/lol-items";
import {
	matchItems,
	SERIES_LABELS,
	STAT_FILTER_GROUPS,
	selectItems,
	TIER_LABELS,
	TRAIT_LABELS,
	VISIBLE_TIERS,
} from "@/utils/lol-items/filter";
import MayhemItemCard from "./MayhemItemCard.svelte";

const snapshot = rawSnapshot as unknown as LolItemSnapshot;
const winRates: LolWinRates = rawWinRates;
const items: LolItem[] = snapshot.items.map((item) => ({
	...item,
	winRate: winRates.rates[item.id],
	pickRate: winRates.pickRates[item.id],
}));
const byId = new Map(items.map((item) => [item.id, item]));
const shownCount = items.filter((item) =>
	VISIBLE_TIERS.includes(item.tier),
).length;
const filterGroups = [
	...STAT_FILTER_GROUPS.map((group) => ({ ...group, kind: "stat" as const })),
	{
		label: "特效",
		kind: "trait" as const,
		filters: Object.entries(TRAIT_LABELS).map(([id, label]) => ({ id, label })),
	},
	{
		label: "系列",
		kind: "series" as const,
		filters: Object.entries(SERIES_LABELS).map(([id, label]) => ({
			id,
			label,
		})),
	},
];

let query = $state("");
let tiers = $state<LolTier[]>([]);
let stats = $state<string[]>([]);
let traits = $state<string[]>([]);
let series = $state<string[]>([]);
let sortKey = $state("pickRate");
let descending = $state(true);
let showEffects = $state(true);
let isDark = $state(false);

const matched = $derived(matchItems(items, { query, stats, traits, series }));
const visible = $derived(
	selectItems(items, {
		query,
		tiers,
		stats,
		traits,
		series,
		sortKey,
		descending,
	}),
);
const hasFilters = $derived(
	query !== "" ||
		tiers.length > 0 ||
		stats.length > 0 ||
		traits.length > 0 ||
		series.length > 0,
);

const buttonClass =
	"rounded-lg border px-3 py-1.5 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
const idleClass =
	"border-slate-200 bg-white hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800";
const activeClass = "border-blue-600 bg-blue-600 text-white";

function toggled<T extends string>(list: T[], id: T): T[] {
	return list.includes(id)
		? list.filter((entry) => entry !== id)
		: [...list, id];
}

const selected = $derived({ stat: stats, trait: traits, series });

function toggleFilter(kind: keyof typeof selected, id: string) {
	if (kind === "stat") stats = toggled(stats, id);
	else if (kind === "series") series = toggled(series, id);
	else traits = toggled(traits, id);
}

function clearFilters() {
	query = "";
	tiers = [];
	stats = [];
	traits = [];
	series = [];
}

function pick(item: LolItem) {
	clearFilters();
	query = item.name;
	window.scrollTo({ top: 0 });
}

function related(ids: number[]): LolItem[] {
	return ids.flatMap((id) => byId.get(id) ?? []);
}

function iconUrl(id: number): string {
	return `https://ddragon.leagueoflegends.com/cdn/${snapshot.version}/img/item/${id}.png`;
}

function toggleTheme() {
	isDark = document.documentElement.classList.toggle("dark");
	localStorage.setItem("theme", isDark ? "dark" : "light");
}

onMount(() => {
	isDark = document.documentElement.classList.contains("dark");
});
</script>

<div class="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
	<header class="flex flex-wrap items-center justify-between gap-4">
		<div>
			<h1 class="text-2xl font-bold tracking-tight sm:text-3xl">海斗装备</h1>
			<p class="mt-1 text-sm text-slate-500 dark:text-zinc-400">海克斯大乱斗 · {snapshot.version.split(".").slice(0, 2).join(".")} 版本 · {shownCount} 件</p>
		</div>
		<button type="button" onclick={toggleTheme} class={[buttonClass, idleClass]}>{isDark ? "浅色模式" : "深色模式"}</button>
	</header>

	<section aria-label="筛选" class="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:p-5">
		<div class="flex flex-wrap gap-3">
			<input
				type="search"
				bind:value={query}
				aria-label="搜索装备"
				placeholder="搜索名称、拼音、英文或效果"
				class="min-w-0 flex-1 basis-64 rounded-lg border border-slate-300 bg-transparent px-3 py-2 placeholder:text-slate-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-zinc-700 dark:placeholder:text-zinc-400"
			/>
			<div class="flex gap-2">
				<select bind:value={sortKey} aria-label="排序方式" class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900">
					<option value="pickRate">按登场率</option>
					<option value="winRate">按胜率</option>
					<option value="total">按价格</option>
					{#each STAT_FILTER_GROUPS as group (group.label)}
						<optgroup label={group.label}>
							{#each group.filters as filter (filter.id)}
								<option value={filter.id}>按{filter.label}</option>
							{/each}
						</optgroup>
					{/each}
				</select>
				<button type="button" onclick={() => (descending = !descending)} class={[buttonClass, idleClass]}>{descending ? "从高到低" : "从低到高"}</button>
			</div>
		</div>

		<div role="group" aria-label="装备类别" class="flex flex-col gap-2 sm:flex-row sm:items-start">
			<span class="w-10 shrink-0 text-sm font-semibold sm:pt-1.5">类别</span>
			<div class="flex flex-wrap gap-2">
				{#each VISIBLE_TIERS as id (id)}
					{@const active = tiers.includes(id)}
					<button type="button" aria-pressed={active} onclick={() => (tiers = toggled(tiers, id))} class={[buttonClass, active ? activeClass : idleClass]}>
						{TIER_LABELS[id]}
						<span class="tabular-nums opacity-75">{matched.filter((item) => item.tier === id).length}</span>
					</button>
				{/each}
			</div>
		</div>

		{#each filterGroups as group (group.label)}
			<div class="flex flex-col gap-2 sm:flex-row sm:items-start">
				<span class="w-10 shrink-0 text-sm font-semibold sm:pt-1.5">{group.label}</span>
				<div class="flex flex-wrap gap-2">
					{#each group.filters as filter (filter.id)}
						{@const active = selected[group.kind].includes(filter.id)}
						<button type="button" aria-pressed={active} onclick={() => toggleFilter(group.kind, filter.id)} class={[buttonClass, active ? activeClass : idleClass]}>{filter.label}</button>
					{/each}
				</div>
			</div>
		{/each}
	</section>

	<div class="flex flex-wrap items-center justify-between gap-3">
		<p class="text-sm font-medium tabular-nums" aria-live="polite">共 {visible.length} 件装备</p>
		<div class="flex items-center gap-4 text-sm">
			{#if hasFilters}
				<button type="button" onclick={clearFilters} class="font-medium text-blue-700 underline-offset-4 hover:underline dark:text-blue-300">清除筛选</button>
			{/if}
			<label class="flex cursor-pointer items-center gap-2"><input type="checkbox" bind:checked={showEffects} class="h-4 w-4 accent-blue-600" />显示效果</label>
		</div>
	</div>

	{#if visible.length > 0}
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each visible as item (item.id)}
				<MayhemItemCard {item} {related} {iconUrl} {showEffects} onpick={pick} />
			{/each}
		</div>
	{:else}
		<div class="rounded-2xl border border-dashed border-slate-300 px-4 py-16 text-center text-slate-600 dark:border-zinc-700 dark:text-zinc-400">
			{#if matched.length > 0}
				<p>所选类别没有符合条件的装备，其他类别有 {matched.length} 件。</p>
				<button type="button" onclick={() => (tiers = [])} class={[buttonClass, idleClass, "mt-4"]}>查看全部类别</button>
			{:else}
				<p>没有同时满足这些条件的装备，试试去掉一个筛选。</p>
			{/if}
		</div>
	{/if}

	<footer class="text-xs leading-relaxed text-slate-500 dark:text-zinc-400">
		<p>胜率差：带这件装备的胜率减去同英雄的平均胜率。它受局势影响（后期装和棱彩装偏高，针对装偏低），只供参考；出门装和未完成的装备不显示。</p>
		<p>登场率：对局结束时带着这件装备的人次，占所有英雄总出场人次的比例。</p>
		<p>装备数据来自 Riot Data Dragon 与 CommunityDragon；胜率和登场率由 <a href="https://github.com/czgreat/aramhex-data" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2">AramHex</a> 的国服 {winRates.patch} 版本数据（截至 {winRates.until}）计算，<a href="https://creativecommons.org/licenses/by-nc/4.0/deed.zh-hans" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2">CC BY-NC 4.0</a>。</p>
		<p lang="en">海斗装备 was created under Riot Games' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.</p>
	</footer>
</div>

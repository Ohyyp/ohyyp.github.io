const WIKI = "https://wiki.leagueoflegends.com/en-us/";

const PAGE_TITLES: Record<string, string> = {
	"Blade of The Ruined King": "Blade of the Ruined King",
};

export function wikiUrl(englishName: string): string {
	const title = PAGE_TITLES[englishName] ?? englishName;
	return WIKI + encodeURIComponent(title.replaceAll(" ", "_"));
}

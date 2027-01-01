# Third-Party Licenses

This repository incorporates code, assets, and data from the following third-party sources. All original copyright notices and license terms are preserved below.

---

## Fuwari

- **Repository:** https://github.com/saicaca/fuwari
- **Upstream Baseline Commit:** `6d39b0dec41282e7852e23e032998a5789abee28` (2025-12-11; still the latest upstream commit as of 2026-12-31)
- **License:** MIT License

```text
MIT License

Copyright (c) 2024 saicaca

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## Riot Games (League of Legends item data)

- **Used by:** `/mayhem-items/` and `src/data/mayhem-items.json`
- **Sources:** [Data Dragon](https://ddragon.leagueoflegends.com) (names, prices, recipes, and hotlinked icons) and [CommunityDragon](https://www.communitydragon.org) (item values and localized text extracted from the game client)
- **Terms:** [Riot Games "Legal Jibber Jabber" policy](https://www.riotgames.com/en/legal), for non-commercial community use. This content is the property of Riot Games and is not covered by this repository's GPL-3.0 license.

```text
海斗装备 was created under Riot Games' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.
```

---

## AramHex (ARAM: Mayhem win and pick rates)

- **Repository:** https://github.com/czgreat/aramhex-data
- **Used by:** `/mayhem-items/` and `src/data/mayhem-item-win-rates.json`
- **License:** [Creative Commons Attribution-NonCommercial 4.0 International](https://creativecommons.org/licenses/by-nc/4.0/). This data file is not covered by this repository's GPL-3.0 license and may not be used commercially.
- **Changes:** champion-level records are aggregated into one win rate difference and one pick rate per item.

---

## ai.robots.txt

- **Repository:** https://github.com/ai-robots-txt/ai.robots.txt
- **Used by:** most AI crawler names in `src/data/crawlers.ts`
- **License:** MIT License

```text
MIT License

Copyright (c) 2024 ai.robots.txt

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

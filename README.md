# One day in the news — Sunday, 29 November 2026

[![make.fun · news-image-20261129](https://make.fun/badge/news-image-20261129.svg)](https://make.fun/bounty/news-image-20261129?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)
[![rank](https://make.fun/badge/news-image-20261129/sriwedari577/news-image-20261129/rank.svg)](https://make.fun/bounty/news-image-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)
[![reward](https://make.fun/badge/news-image-20261129/sriwedari577/news-image-20261129/reward.svg)](https://make.fun/bounty/news-image-20261129?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)

A single 1024×1024 broadsheet image summing up the world news of Sunday, 29 November 2026. It carries six stories — Spain votes in a snap election, OPEC+ meets with a hold expected, Taiwan's counts finish, the Gagauzia runoff votes, Catherine's film *Heal* premieres, and George Russell takes pole for the Qatar Grand Prix — plus an ALSO ON strip (Premier League fixtures, Spain results due after polls close, and *Heal* on US television on 30 November). The page was built before the Spain result, the OPEC+ decision, and the Qatar race finish, and claims no result for any of them.

## Run

Node 22, standard library only, no network. The program draws the image and writes `out/entry.png`, deterministically:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` draws the whole page itself with a stroke-vector renderer; `HOOKS.md` records how each story was verified. See [make.fun](https://make.fun) for the competition.

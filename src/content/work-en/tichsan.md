---
title: A system that collects data every day and writes its own weekly report
client: Tích Sản, luyencode.net's site for open-ended fund data
summary: Every evening, the system fetches the NAV, size and fee schedules of open-ended funds, plus news from 4 news sites, stores them and rebuilds the website. At the end of the week, the market report writes itself from that data. No one has to copy figures by hand.
role: Design, all development, operations
period: 09/2026 – now
status: Live
facts:
  - { value: "73", label: "open-ended funds tracked, data updated every day" }
  - { value: "2×/day", label: "news collected from 9 sections of 4 news sites, tagged by topic automatically" }
  - { value: "0", label: "manual steps to produce the weekly report" }
previewNote: "The real report page rebuilt in HTML/CSS, with real data from week 48 of 2026."
prb:
  problem: "Figures were updated and the weekly report written by hand."
  built: "Data collected automatically every evening; the weekly report writes itself from it."
  result: "73 funds tracked daily; 0 manual steps to the report."
---

## The manual work every week

Tracking about 70 open-ended funds means recording each fund's net asset value (NAV), size and fee schedule every day, and reading the news on a few sites. At the end of the week, someone pulls it all into a summary: which fund groups rose, which fell, which funds hit a new high, which news mattered. It is spreadsheet and copy-paste work, repeated every week, and every copy is a chance for a mistake.

## The tool I built

- **Collectors that run on a schedule.** At 19:30 every evening, the system fetches fund data: the fund list (including funds that have closed), NAV, fund size per period, fee schedule history, and monthly portfolio holdings. News is fetched twice a day, at 8\:00 and 19\:30, from 9 sections of CafeF, Vietstock, VnEconomy and VnExpress (Vietnamese business and news sites), then tagged by topic automatically using rules.
- **Keeping what the source doesn't.** The data source only returns the latest reporting period, so the system keeps the history itself. Every collection run is written to the data store, with a change log.
- **The website rebuilds itself.** Each time new data is written, the website is rebuilt and deployed to Cloudflare. If a source fails, the system keeps the most recent data, so the website never breaks because of a source.
- **A weekly report that writes itself.** The report is rebuilt from the NAV history on every build: the median for each fund group, how many funds rose and fell, funds that hit a new high, the biggest gainers and losers, notable news, and a 12-week chart. A week counts as complete once Friday's NAV is in.

In week 48 of 2026, the report drew on NAV from 69 funds: the median equity fund fell 3.34% (none of the 33 equity funds rose), and the median bond fund rose 0.16%. No one wrote a single sentence of it by hand.

## What a business gets

Any report that is rebuilt from the same sources every week can run on its own: purchase prices, inventory, competitor prices, industry news. The data is collected on time and stored with its history, and the report is produced and sent out automatically. Staff read it and decide, instead of copying numbers.

## No server to look after

The schedule runs on GitHub Actions, the website is a static site on Cloudflare Pages, and search uses a static index built at build time. There is no dedicated server to rent, patch or restart.

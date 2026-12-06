---
title: A Chrome extension that posts videos in bulk and tags the right product on each one
client: TikUp, a tool for online shop operations teams
summary: The operator prepares videos, descriptions and product codes once for the whole batch. The extension posts the videos one by one, right in the browser they already use, reads back every value before clicking post, and stops as soon as anything doesn't match.
role: Spec writing, UI design, all development
period: 06/2026 – now
status: Version 2.0.4, in internal use
facts:
  - { value: "16", label: "automated posting steps for each video, each step with its own status" }
  - { value: "279", label: "automated test files, run without a network or real accounts" }
  - { value: "10", label: "specification documents written before coding" }
previewNote: "TikUp's dashboard posting a queue of videos. Real shop names and product codes are hidden."
prb:
  problem: "Every video was posted by hand, and products were easy to mislink."
  built: "A Chrome extension that posts a whole batch and re-reads each value before posting."
  result: "16 automated steps per video; 279 automated test files."
---

## The manual work every day

An operator posts many short videos a day for several shops. Each video needs a description, hashtags and **the right product** attached. By hand, each video takes a few minutes of filling in forms. One wrong product code and customers tap through to a different item, right on the live shop.

## The tool I built

A Chrome extension that runs in the same Chrome profile the operator uses every day, with the accounts they are already signed in to. No other software to install, no dedicated machine.

- **Prepare once for the whole batch.** Videos go in a working folder. File names look like `3_ao-thun-basic_SP1042.mp4`: the first number is the posting order, the last part is the product code. Descriptions come from templates for each product group, and each video's description can be edited on its own.
- **The right product for the right video.** The product catalog is imported from a CSV file. The extension only attaches a product whose code exactly matches the code in the file name, and never picks one at random.
- **Read back before posting.** After filling in the form, the extension reads the description, product, privacy setting and schedule back from the page. If one value doesn't match, it stops and doesn't click post.
- **Clear about which videos are done and which failed.** The queue table shows the status of each video. A failed video records exactly which step broke and saves evidence: what the page showed at that moment.
- **No data lost.** The queue, results and history are saved right in the working folder. Close the browser, open it again, and everything is still there.

## What a business gets

Staff do the part that needs a person: choosing videos and writing descriptions. The repetitive part (filling in forms, attaching products, clicking post, recording results) is done by the tool, and the tool doesn't guess. When the posting page changes its interface, the tool stops safely and shows what needs fixing, instead of posting the wrong thing to the shop.

## How I worked

- The first version was a desktop app. The current version moved to an extension so it runs right in the user's browser.
- Before writing code, I wrote ten specification documents for ten groups of features. Where the documents weren't clear, the desktop version's behavior was the reference.
- Tests run with `node:test` and jsdom against HTML samples of the posting page, so they need no network or real accounts.
- In a few weeks of real use, the posting page changed its interface several times. Each time, the saved evidence helped fix the right spot the same day.

---
title: A desktop app that turns a list of links into named product photos
client: A product photo downloader for online sellers
summary: Paste a list of links or open an Excel file, then click Start. The app fetches every image from each photo post, the user clicks to pick the images they need, and the app saves them as JPEGs named by product code, along with a products.csv file.
role: All development, Windows installer packaging
period: 06/2026 – 11/2026
status: Version 1.2.0
facts:
  - { value: "4", label: "ways to fetch images, each a fallback for the others when the page changes its structure" }
  - { value: "1 installer", label: "for Windows, which sets up its own browser on first run" }
  - { value: "1 CSV file", label: "with product codes, product names and image names, ready to import into a catalog" }
previewNote: "The app window while it downloads a list of links. Real links and product codes are hidden."
prb:
  problem: "Product photos were downloaded one link at a time."
  built: "A desktop app that fetches the photos and names them by product code."
  result: "4 fallback ways to get each photo; 1 CSV ready to import."
---

## The manual work every day

Sellers take product photos from photo posts to build their catalog and repost them on their own channels. By hand, that means opening each post, saving each image, renaming each file, then typing the product code into a spreadsheet. A few dozen products take half a day, and it is easy to give a file the wrong name.

## The tool I built

A Windows app for people who aren't technical, doing exactly one job in one window:

1. **Load the list.** Paste links into the box, or click "Import from file…" to open a `.txt` or Excel file with a `url` column and a `prefix` column for the product code. The app comes with a sample Excel file.
2. **Start.** The app opens each link in turn and fetches every image in the post. A progress bar shows which link it is on. If some links fail, click "Retry failed" to run just those links again.
3. **Pick images.** Each link is one row: product name, product code, a prefix box and a strip of thumbnails. Click an image to select it, and hover to see it large.
4. **Save.** Click "Save selected": the images are saved as `tien-to_001.jpg`, `tien-to_002.jpg`… (where `tien-to` is the prefix), along with `products.csv` containing the product code, product name and list of image names.

## Robust when the page changes

Images are fetched in four ways, each a fallback for the one before: data embedded in the page, data read through the page's JavaScript, a scan of the page source, and reading straight from the slideshow. If the page changes its structure in one place, the app keeps working.

Fetching and downloading images run on a separate thread, so a long list still scrolls smoothly and you can keep picking images while the app is downloading.

## What a business gets

A staff member with no technical skills turns a list of links into a set of images named with the right codes, plus a CSV file ready to import into the catalog. Half a day of work becomes a few minutes of clicking.

## Packaged so you just install it

PyInstaller bundles the app into an executable, and NSIS builds an installer with version information. On first run, the app sets up the browser it needs. Users don't have to install Python or type any commands.

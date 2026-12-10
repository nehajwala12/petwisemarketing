# PetWise: profitable growth (board packet)

A site in three sections, ready to deploy on Vercel.

1. **Slides**: the 49-page board deck. It scrolls sideways; the arrow keys and the Back and Next buttons also work, and the menu jumps to a part.
2. **Simulator**: sales and profit after marketing for a year, with sliders for fill rate (confirmation × ship), every kind of ad at Amazon, Chewy and Walmart, shopper price, deals, dropped items and the best sellers, for all brands or one.
3. **Workbook**: every sheet of the Excel workbook shown in the page, with a button to download the file.

## Password

The site asks every reader for a password before it shows anything.

Password: `Timber-Quill-Quill-41`

It is the same password as the first PetWise packet. To change it, edit the `PASSWORD` line in `middleware.js` and deploy again. The lock exists only on the deployed site: `index.html` opened from this folder asks for nothing, so share the link and never the files.

## Deploy

Open Terminal and run:

```bash
cd "/Users/vidyajwala/Desktop/PETWISE/petwise-board-site-v1.0" && npx vercel --prod
```

When Vercel asks, create a new project (or link to an existing one you want this to replace). Then open the Production link in a private window: the password page should appear, and after the password, the Slides section.

## What is in the folder

- `index.html`, `app.js`: the page and its three sections
- `slides.html`: the deck
- `sim-model.js`, `data/sim-base.js`: the simulator's model and its base year
- `data/workbook.js`: the workbook's sheets for the viewer
- `files/`: the Excel workbook and the deck as a PDF, for download
- `fonts/`: the typefaces
- `middleware.js`: the password lock
- `vercel.json`, `package.json`, `robots.txt`: settings that keep the site out of search engines

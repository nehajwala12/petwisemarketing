# PetWise eCommerce and Performance Marketing Analysis

Management edition. It shows margins, profit and stock, so share it inside PetWise only. The agency has its own edition, in its own folder and on its own link. Marked DRAFT for Discussion. A site in four sections, ready to deploy on Vercel.

1. **Slides**: the analysis in 100 pages. It scrolls sideways; the arrow keys and the Back and Next buttons also work, the menu jumps to a part, the box beside it goes to a slide number, and Full screen fills the display.
2. **Simulator**: sales and profit after marketing for a year, with sliders for fill rate (confirmation × ship), every kind of ad at Amazon, Chewy and Walmart, shopper price, deals, dropped items and the best sellers, for all brands or one. A switch cuts the Walmart campaigns the plan holds, and a slider adds repeat sales.
3. **Workbook**: every sheet of the Excel workbook shown in the page, with a button to download the file.
4. **Questions**: 1062 questions and answers taken from the analysis, in 31 topics. Search by any word, narrow by topic, retailer or brand, and open the page an answer rests on.

The bar under the masthead names the four sections and shows which one is open. The keys 1, 2, 3 and 4 also switch between them.

## Password

The site asks every reader for a password before it shows anything.

Password: `Timber-Quill-Quill-41`

To change it, edit the `PASSWORD` line in `middleware.js` and deploy again. The lock exists only on the deployed site: `index.html` opened from this folder asks for nothing, so share the link and never the files.

## Deploy

Open Terminal and run:

```bash
cd "/Users/vidyajwala/Desktop/PETWISE/petwise-ecommerce-analysis-v3.6" && npx vercel --prod
```

When Vercel asks, create a new project, or link to the existing project this should replace. Then open the Production link in a private window: the password page should appear, and after the password, the Slides section.

## What is in the folder

- `index.html`, `app.js`: the page and its four sections
- `questions.js`, `data/faq.js`: the questions section and its questions and answers
- `slides.html`: the slides
- `sim-model.js`, `data/sim-base.js`: the simulator's model and its base year
- `data/workbook.js`: the workbook's sheets for the viewer
- `files/`: the Excel workbook, for download
- `fonts/`: the typefaces
- `middleware.js`: the password lock
- `vercel.json`, `package.json`, `robots.txt`: settings that keep the site out of search engines

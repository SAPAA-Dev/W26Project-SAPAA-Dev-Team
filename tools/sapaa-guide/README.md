# SAPAA App Guide (PDF)

The guide text is in `docs/sapaa-guide/sapaa-guide.md`. The PDF is `docs/assets/sapaa-app-guide.pdf`.

## Rebuild the PDF

1. Install the webapp dependencies once: `cd webapp && npm ci`.
2. Make sure Google Chrome or Chromium is installed. On Linux, or if Chrome is in a different place, set `CHROME_PATH`.
3. From the repository root, run `node tools/sapaa-guide/build.mjs`.
4. Commit the changed Markdown file and the new PDF together.

## Edit the guide

* Each `# ` heading starts a new chapter on a new page. The builder makes the cover, the contents page,
  the chapter numbers, the page numbers and the PDF bookmarks.
* Images: `![Caption](../images/user-guide/screen-reference/<file>.jpg)`. The text in the brackets becomes the caption.
  The build stops if an image file does not exist.
* Callouts: start a quote with `> **Tip:**`, `> **Note:**`, `> **Important:**` or `> **Warning:**`.
* Links to other docs files open the file on GitHub, because the PDF does not contain the docs folder.
* The colours in `style.css` come from the app palette in `webapp/app/globals.css`.

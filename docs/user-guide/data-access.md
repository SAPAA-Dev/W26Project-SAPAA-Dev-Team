# Data Access Guide (API and command-line tool)

This guide is for people outside the team who read SAPAA data for visualizations (US 6.0.2 and
US 6.0.3). You do not need a web app account or the source code. You need a personal access token
from a SAPAA Admin.

The token can only **read** data. It cannot add, change or delete anything, and it cannot open
account pages or manage tokens.

## Quick start: get all the data as spreadsheets

1. Get a token from a SAPAA Admin. Refer to [1. Get a token](#1-get-a-token).
2. Install Node.js 20 or newer.
3. Download the tool and sign in with the token:

    ```bash
    curl -fsSLo sapaa.mjs https://w26-project-sapaa-dev-team.vercel.app/cli/sapaa.mjs
    node sapaa.mjs login
    ```

4. Write every dataset to a folder:

    ```bash
    node sapaa.mjs dump --out-dir sapaa-data
    ```

5. Open the CSV files in Google Sheets or Excel.

## 1. Get a token

An Admin makes the token in the web app:

1. Select **Manage** in the tab bar.
2. Under **Data**, select **API tokens** (**Read-only data access for outside groups**).
3. Under **New token**, type the name of the person or group in **Name**, for example
   "Visualization group". The limit is 100 characters.
4. In **Expires on**, select an expiry date. The token stops working at the end of that day.
   The latest date is one year from today.
5. Select **Create token**.
6. The page shows the token **once**. Select **Copy** to copy it. The token starts with `sapaa_pat_`.
7. Send the token to the user by a private channel.

![The API tokens page with the New token form: Name, Expires on and Create token](../images/user-guide/screen-reference/manage-api-tokens.jpg)

Do not put the token in a shared file, a repository, an email thread or a chat channel.

If a token is lost or leaked, the Admin who made it selects **Revoke token** beside it under **Your tokens**,
then makes a new one. A revoked or expired token stops working at once.

| Message on the API tokens page | What to do |
| --- | --- |
| **Give the token a name.** | Type a name. |
| **Pick an expiry date within the next year.** | Select a date that is less than one year ahead. |
| **The token was not created. Try again.** | Select **Create token** again. |
| **The token was not revoked. Try again.** | Select **Revoke token** again. |

## 2. Use the command-line tool

You need Node.js 20 or newer (`node --version`).

```bash
curl -fsSLo sapaa.mjs https://w26-project-sapaa-dev-team.vercel.app/cli/sapaa.mjs
```

```bash
node sapaa.mjs login
```

Paste the token when it asks. It is not shown on the screen. The tool checks the token, then saves
it in `~/.config/sapaa/config.json`. On macOS and Linux only your user can read that file. On Windows
the tool cannot set this, so keep the file in your own user folder and do not share the computer
account.

The tool reads from the SAPAA web app at `https://w26-project-sapaa-dev-team.vercel.app`. To use
another address, log in with `node sapaa.mjs login --url <address>` or set `SAPAA_URL`. The tool
sends the token only to an `https://` address, or to this computer (`localhost`).

### Get everything for a spreadsheet

```bash
node sapaa.mjs dump --out-dir sapaa-data
```

This writes one CSV file for each dataset, and two files that need no joining:

| File | One row for | Columns |
|---|---|---|
| `report-headers.csv` | each inspection report | report id, site, county, inspection date, inspection number, time submitted, active, naturalness, number of answers |
| `report-answers.csv` | each answer of each report | report id, site, inspection date, inspection number, section, question key, question, answer, comment |

Open them in Google Sheets or Excel with **File → Import**. A dataset that the server does not have
yet is skipped and named at the end (today: `organizations`, `site_assets`, `site_conditions`,
`work_orders` and `work_order_time_entries`, the proof-of-concept tables). If a dataset fails for
another reason, the tool still writes the others, then lists what is missing and exits with an
error, so you know the folder is not complete.

### All commands

| Command | What it does |
|---|---|
| `node sapaa.mjs whoami` | The token name and its expiry date |
| `node sapaa.mjs datasets` | The datasets you can export |
| `node sapaa.mjs sites list` | The active sites as a table (`--json` for JSON) |
| `node sapaa.mjs sites get <site name>` | One site |
| `node sapaa.mjs reports list --site <site name> --from 2025-01-01 --to 2025-12-31` | The inspection reports of one site in a date range |
| `node sapaa.mjs reports get <report id>` | One inspection report with its answers |
| `node sapaa.mjs dump --out-dir <folder>` | Every dataset, plus the two report files above |
| `node sapaa.mjs export <dataset> --format csv --out <file>` | Every row of a dataset, as CSV or JSON |
| `node sapaa.mjs get /api/v1/<path>` | Any other read route, as JSON |
| `node sapaa.mjs logout` | Deletes the saved token |
| `node sapaa.mjs help` | All commands and options |

For a script or a scheduled job, give the token without typing it on the command line, where the
shell would keep it in its history. Either pipe it to `login` once:

```bash
node sapaa.mjs login --token-stdin < token.txt
```

or set `SAPAA_TOKEN` from a file in the job:

```bash
SAPAA_TOKEN="$(cat token.txt)" node sapaa.mjs dump --out-dir sapaa-data
```

If the tool says to run `sapaa login` again, the token is expired or revoked. Ask the Admin for a
new one.

A request that gets no answer for 60 seconds stops with an error, so a scheduled job does not hang.
Set `SAPAA_TIMEOUT_SECONDS` for a slower connection.

## 3. Use the API directly

Send the token in the `Authorization` header of each request. Only `GET` requests are allowed.

```bash
curl -H "Authorization: Bearer $SAPAA_TOKEN" https://w26-project-sapaa-dev-team.vercel.app/api/v1/data
```

| Route | Result |
|---|---|
| `GET /api/v1/data` | The token name, its expiry and the list of datasets |
| `GET /api/v1/data/{dataset}` | One page of a dataset (see below) |
| `GET /api/v1/sites` | The active sites, with their county, status and last inspection |
| `GET /api/v1/sites/{site name}` | One site |
| `GET /api/v1/sites/{site name}/reports` | The inspection reports of one site, with their answers |
| `GET /api/v1/reports` | All inspection reports, without answers |
| `GET /api/v1/reports/{id}` | One inspection report, with its answers |
| `GET /api/v1/form` | The questions of the inspection form |
| `GET /api/v1/map/boundaries` | The site boundaries as GeoJSON |

A token can read only the routes in this table. Any other route answers 403 `A token cannot read
this route.` On `GET /api/v1/sites/{site name}`, a token gets the default site links, not the
links that an Admin changed.

### Datasets

`GET /api/v1/data/{dataset}` returns the rows of one table, ordered by `id`. The query options:

| Option | Default | Meaning |
|---|---|---|
| `after` | `0` | Return the rows whose `id` is greater than this value |
| `limit` | `1000` | Rows in one page, 1 to 1000 |
| `format` | `json` | `json` or `csv` |

A JSON page is `{ "dataset": "...", "rows": [...], "nextAfter": 1234 }`. To read the next page,
send `after=1234`. On the last page `nextAfter` is `null`. A CSV page has a header row. The
`X-Next-After` response header gives the next `after` value, and it is missing on the last page.

| Dataset | What it holds |
|---|---|
| `sites` | Sites (protected areas and organization sites), their centre point and priority scores |
| `counties` | Alberta counties |
| `protected_areas` | Protected areas with their boundary geometry |
| `form_sections`, `questions`, `question_options` | The inspection form |
| `inspections` | Inspection reports (site and date) |
| `answers` | The answers of each inspection report |
| `photos`, `homepage_photos` | Photo records (caption, site, question), not the image files |
| `gpx_tracks` | GPX track records of site visits |
| `organizations`, `site_assets`, `site_conditions`, `work_orders`, `work_order_time_entries` | Proof of concept data |

### Personal information

A token gets no personal information that has its own field. On the routes, the fields `steward`,
`submittedBy`, `stewardName`, `reporterName`, `reporterPhone`, `photographer`, `email` and `phone`
are `null`, and an answer that a steward hid is not sent. Answers to the inspection form's personal
questions are never sent, on the routes or in the `answers` dataset: emergency details (Q02),
email (Q11), steward's name (Q12), guest names (Q13), phone (Q14) and non-public details (Q83).
The datasets have no people, steward or account tables. Each dataset returns a fixed list of columns. The list leaves out the
ids of accounts (such as `user_id`, `created_by` and `reviewed_by`), names and phone numbers
(`reporter_name`, `reporter_phone`, `photographer`, `identifier`), file paths (`storage_key`,
`storage_path`, `photo_path`), because a file path starts with the id of the person who uploaded
it, and file names (`filename`, `original_file_name`), because a photo's file name holds the
photographer's name and an uploaded GPX file keeps the name its owner gave it. A column that SAPAA adds to a table later is not sent until it is added to the list. SAPAA
decides if this changes.

Free text is not filtered. A comment, caption or description can still hold a name.

### Dates and spreadsheets

A token expires at the end of its expiry date, Edmonton time. `whoami` and the API tokens page show that date. The API sends the exact instant, in UTC.

A CSV text value that starts with `=`, `+`, `-` or `@` gets a `'` in front, so a spreadsheet
does not run it as a formula. Numbers are not changed.

### Errors

| Status | Meaning |
|---|---|
| 401 | The token is missing, wrong, expired or revoked |
| 403 | The request is not a `GET`, or the route is not in the table above |
| 404 | The dataset or the site does not exist, or the dataset is not in this database yet (`This dataset is not available on this server yet.`). The proof-of-concept datasets `organizations`, `site_assets`, `site_conditions`, `work_orders` and `work_order_time_entries` answer this until their tables are added to production |
| 400 | An option value is wrong |
| 429 | More than 600 requests in a minute from one token or one address. Wait a minute and try again |

# Activity points

The app gives you **Activity points** for your inspection reports and site photos. This page
tells you how you earn points, when the points change, and where you can see them. It also
answers three common questions:

1. Do the points reset?
2. Is there a dashboard or a leaderboard for the points?
3. Can a person download the points?

The app calculates the points from the reports and the photos that exist now. It does not store
a separate point balance.

## Quick start: see your points

1. Select **You** in the tab bar.
2. Read **Activity points**. The box shows your total, for example **5 points**.
3. Read the list under the total. It shows your five most recent contributions that still count.
   Each row shows the contribution, the site, the date and the points, for example
   **Inspection report 2026-024**, **Riverlot 56 (NA) · Sep 26, 2026**, **+5**.

![The You tab with Reports filed, Sites visited, Season goal, and Activity points with a total of 5 points](../images/user-guide/screen-reference/you-profile.jpg)

## How you earn points

| Action | Points | What counts |
| --- | --- | --- |
| Submit an inspection report | The site's report point value. The default is 5. A site can have 0. | The report is active and not archived. The site is active and not archived. |
| Upload a photo directly to a site (with **Add photos**) | 2 | The photo still exists. The site is active and not archived. |
| Attach a photo to an inspection report | No extra points | The report earns its own points only. |

To submit a report, refer to [Do a site inspection](steward.md#8-do-a-site-inspection). To
upload a photo, refer to [Add photos](steward.md#add-photos).

A database maintainer sets the report point value of a site. The app has no screen for it.
The value applies to every eligible report of that site.

## When the points change

The app calculates the total each time a profile opens. A total can go down only when its source
goes away:

* An admin archives or disables a report: its points leave the total.
* An admin restores a report: its points come back if the report and its site are eligible.
* An admin archives a site or makes it inactive: the points of its reports and photos leave the
  total while the site is unavailable.
* An admin deletes a photo: its 2 points leave the total.
* The report point value of a site changes: every eligible report of that site uses the new value.

An edit to the answers of a report, or to the details of a photo, does not change the points.
The dates use Alberta local time.

## Do the points reset?

No. Activity points are an all-time total. There is no season, no round, no end date and no
scheduled reset.

The **Season goal** on the **You** tab is a different number. It counts your visits in the current
calendar year, against a goal of 10. It starts again at 0 on January 1. The season goal does not
change the points total.

## Where to see the points

| View | Who sees it | What it shows |
| --- | --- | --- |
| **You** tab | The person | The point total and the five most recent contributions that still count. |
| Person sheet on the **People** page | Admin | The **Activity points** of one person. Refer to [Read activity points](admin.md#read-activity-points). |
| **Dashboard** in the admin tools | Admin | Counts of inspection reports. It has no points. |

There is no points dashboard and no leaderboard. To compare people, an admin opens each person
sheet.

## Can a person download the points?

No. No export contains the activity points. The exports that exist are:

| Export | Where | Contains points? |
| --- | --- | --- |
| People CSV (**Export all** or **Export selected**) | **People** page (admin) | No. It has the member details, membership, groups, logins and extra fields. |
| Site reports as CSV or JSON (**Download CSV**, **Download JSON**) | Site **Manage** menu (admin) | No. It has the reports of one site. |
| Report or site PDF (**Export PDF**) | Report page, or the report or site **Manage** menu | No. It has the inspection answers. |
| All files ZIP | **Manage**, **System settings** (admin) | No. It has the images, GPX tracks and finished PDF exports. |

## If something goes wrong

| Problem | What to do |
| --- | --- |
| The total is lower than before | A report or photo was archived, disabled or deleted, or its site is not active. Refer to [When the points change](#when-the-points-change). |
| A new report gives 0 points | The site has a report point value of 0. Ask an admin. |
| A photo gives no points | Photos attached to an inspection report give no extra points. Only photos added with **Add photos** give 2 points. |
| **This profile did not load** | Check your connection, then reload the page. |

## Related pages

* The point rules for developers: [User Model](../user-model.md#activity-points-and-contribution-metrics).
* The **You** tab: [Steward guide](steward.md#11-use-the-you-tab).

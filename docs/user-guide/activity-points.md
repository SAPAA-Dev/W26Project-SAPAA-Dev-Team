# Activity points and the gamification questions

The app calls its gamification feature **Activity points**. This page answers these questions:

1. How and when do the points reset?
2. Is there a master dashboard for the points?
3. Can a person download the results?

The answers describe the app on `sprint-4` and in production. Points are calculated from the
inspection reports and the photos that already exist. The app does not store a point balance.

## How a person earns points

| Action | Points | What counts |
| --- | --- | --- |
| Submit an inspection report | The site's report point value. The default is 5; a site can be set to 0. | The report is active and not archived. The site is active and not archived. |
| Upload a photo directly to a site | 2 | The photo still exists. The site is active and not archived. |
| Attach a photo to a report | None extra | The report earns its own points only. |

A database maintainer sets the site's report point value in SQL. This release has no admin screen
or API for it. The value applies to every eligible report of that site.

## When the points change

The server calculates the total each time a profile opens. A point total can go down, but only
when its source data goes down:

* A report is archived or disabled: its points leave the total.
* A report is restored: its points return if the report and its site are eligible.
* A site is archived or made inactive: the points of its reports and photos leave the total while
  the site is unavailable.
* A photo is deleted: its 2 points leave the total.
* An admin changes the site's report point value: every eligible report of that site uses the new
  value.

An edit to the answers of a report or to the details of a photo does not change the points.
Awards use Alberta local time.

## Does the score reset?

No. Activity points are an all-time total. There is no season, no round, no end date and no
scheduled reset. The app has no job that clears the points.

The **Season goal** is a different figure. It counts the visits that a person made in the current
calendar year, against a goal of 10. It starts again at 0 on January 1 because the count selects
the current calendar year. The season goal does not change the points total. The two figures are
independent.

## Where to see the points

| View | Who sees it | What it shows |
| --- | --- | --- |
| **You** tab (or the classic profile page) | The person | The point total and the five most recent contributions that still count. Recent contributions show the site and the date. |
| Person sheet on the **People** page | Admin | The **Activity points** of one person. Open each person separately. |
| **Dashboard** in the admin tools | Admin | Counts of inspection reports: total reports, naturalness distribution, top sites, and the Active SIR summary by site, by steward name and by visit reason. It has no points. |

There is no master gamification dashboard and no leaderboard. To compare people, an admin opens
each person sheet. The plan in early documents added a scoreboard and the mockup metrics (top
contributor, most counties, site variety, first reporter). This release does not have them.
The classic profile page shows counties visited for one person; it does not rank people.

## Can a person download the results?

No. No export contains the activity points. The exports that exist are:

| Export | Where | Contains points? |
| --- | --- | --- |
| People CSV (Export all or Export selected) | People page | No. It has the member details, membership, groups, logins and custom fields. |
| Site reports as CSV or JSON | Site **Manage** menu | No. It has the reports of one site. |
| Report or site PDF | Report or site **Manage** menu | No. It has the inspection answers. |
| All files ZIP | Manage, System settings | No. It has the images, GPX tracks and finished PDF exports. |

The profile API returns the points of the signed-in member only. No admin endpoint returns the
points of all people.

## Related documents

* The point rules and the contribution metrics: [User Model](../user-model.md#activity-points-and-contribution-metrics).
* The profile steps: [Steward guide](steward.md#11-use-the-you-tab).
* The person sheet and the dashboard: [Admin guide](admin.md#read-activity-points).

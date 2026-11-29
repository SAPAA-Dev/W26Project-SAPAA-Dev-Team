# Activity points for the winter team

Frank asked for a way to change award values for future years, a clear year-end rule, and a way to
reward inspections of higher-priority sites. He moved this work to the winter team on November 20.
The choices below need his approval before development. [Issue #551](https://github.com/UAlberta-CMPUT401/F26project-SAPAA/issues/551) · [November 20 client meeting](meetings/week12/2026_11_20_meeting_frank.txt)

## What Sprint 5 does

- An eligible inspection report earns the site's current report value. The default is 5 points, and
  a database maintainer can set a site to 0. A photo uploaded directly to an eligible site earns 2
  points. The report award covers its attachments.
- **Activity points** is an all-time total calculated from eligible records. Changing a site's
  report value changes its past awards too. Archived or inactive reports and deleted contributions
  drop out of the total. So do points from an inactive or archived site. The **Season goal**
  separately counts visits in the current calendar year.
- An Admin scores a site's **To-visit priority** from 0 to 15 for visit planning. The report value
  and the priority score are separate. [Current point rules](user-model.md#point-rules) · [Site priority guide](user-guide/admin.md#score-the-to-visit-priority)

## Decide how award values change

| Option | Trade-off |
| --- | --- |
| Set values by calendar year. An Admin can set a direct photo to earn 1 point from January 1. Earlier photos keep their 2 points. | Members can tell when a rule takes effect. A change requested mid-year waits until the next year. |
| Set values for an effective date. An Admin can make the same change during the year. Earlier photos keep the value in force on their award date. | Changes take effect sooner. Members in the same season may earn different values for the same action. |

Frank should confirm whether the value for a report comes from a shared schedule or still allows a
site override, including the current 0-point setting. Agree who can change values and what to do
with awards from before the first schedule. An import of old awards can only use values on record.

## Decide what rolls over on January 1

| Option | Trade-off |
| --- | --- |
| Keep one lifetime total. | Recognizes years of work. The separate **Season goal** remains the measure of this year's visits. |
| Show this year's points and keep past seasons available by year. | Makes it easy to start again in January. Long-term contributions are less visible. |
| Show this year's points beside a lifetime total. | Gives members a fresh goal and keeps their long-term total visible. The profile needs two clearly labelled figures. |

For an annual option, count January 1 through December 31 in `America/Edmonton`. The new year's
total starts at zero, and prior records remain available. Frank should decide which date places a
report in a season. For example, a December visit submitted on January 2 counts in December by
visit date or January by submission date. Decide whether the same date also selects the award
value. Confirm the rule for older undated records and whether an archive or restore can change a
past season's displayed total.

## Decide whether priority adds points

| Option | Trade-off |
| --- | --- |
| Keep priority as visit guidance. | The report award stays easy to explain. A high-priority visit earns no extra points. |
| Add a capped bonus to eligible reports in higher score bands. For example, a priority of 11–15 could add 2 points. | A steward can predict the award from the site page. Sites just inside a band earn more than sites just outside it. |
| Scale eligible report points by priority, with a cap and a rounding rule. | Awards change more gradually with priority. The bonus is harder to predict and depends on the base value. |

If Frank chooses a bonus, confirm the calculation and what happens when a site is unscored or due
for reassessment. Decide whether to keep the priority that applied on the award date or recalculate
when priority changes. Keeping the earlier value prevents later site edits from moving points
between reports. Recalculation lets the latest priority change older totals.

## Checks for the chosen rules

1. Test a value change across Edmonton midnight on December 31 and January 1, including a
   late report for a visit in the previous year. Check the displayed totals and prior season.
2. Test the same report on a high-priority, unscored and overdue site. Change the priority afterward
   and check the agreed historical behavior. Check a 0-point site and a report with an attached photo.
3. Check that a retry awards a contribution once, that archive and restore follow the agreed policy,
   and that only the approved role can change a schedule.

## Frank's decisions

Status: waiting for Frank. Do not start the build until each row has a choice. Record the date and
the source (meeting minutes or email) for each choice.

| Decision | Frank's choice | Date and source |
| --- | --- | --- |
| How award values change (calendar year or effective date) | Not decided | - |
| Shared value schedule, or a site override as well (including 0-point sites) | Not decided | - |
| Who can change award values | Not decided | - |
| What rolls over on January 1 (lifetime, yearly, or both) | Not decided | - |
| Which date places a report in a season (visit date or submission date) | Not decided | - |
| Whether priority adds points (none, a capped bonus, or a scaled award) | Not decided | - |
| Which priority applies to past awards (on the award date, or recalculated) | Not decided | - |

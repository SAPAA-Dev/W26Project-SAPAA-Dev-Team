# My details and the members roster

This page tells a SAPAA member how to read their membership, keep their own details current,
accept the yearly terms and find other members. You must be signed in and approved.

The design is in [Person Management](../person-management.md#project-2b-requirements-f016).

## Your membership card

1. Select **You** in the tab bar.
2. Read the membership card under your name. It shows:
    * your photo, or your initials;
    * your **SAPAA member number**, for example `SAPAA-000123`. It never changes, even when your
      name or email changes;
    * your type: Individual, Household or Organization;
    * your membership level, for example Paid annual or Lifetime, with a dot in the level's
      colour. The name is always written out; the colour only helps you spot it;
    * the state: **Pending** (an admin has not approved your membership yet), **Current**,
      **Due soon** (within 30 days), **Overdue**, **Lapsed**, **Waived**, **Lifetime** or
      **No membership**, and the date your membership expires;
    * **Member since**: the month you first had a membership level.

SAPAA memberships run from January 1 to December 31. If you pay on or after July 1, your
membership also covers the next year. A lapsed member keeps access to the app.

Only an admin can change your type or your membership. To pay or to ask for a change, contact an
admin. The app does not take payments. SAPAA does not use groups in 2026, so the card shows none.

## Accept this year's terms

Once a year, every member agrees to the SAPAA terms and conditions.

1. Open **You** and find **Membership**. If acceptance is due, the section shows
   **Accept this year’s terms**.
2. Select **Read the terms** and read them. Return to **You**.
3. Select **Accept**. If the save fails, check the error and select **Accept** again.

The **Membership terms** section shows the accepted year and stays visible when you return to
**You**. The next acceptance is due when the next calendar year begins in Edmonton. These are
the annual membership terms. The terms you accept when requesting access follow their own rules.

For a household or an organization, the person who set up the account accepts the terms for
everyone. Frank's supplied transcript asks members to click **Accept** each year.
The app also has an admin action to record acceptance. Its future use is an
[open decision](../poc-client-requirements.md#source-conflicts-and-open-decisions).

A new membership is **Pending** until an admin approves it, and an admin approves it only after
this year's terms are accepted.

## Complete your profile

SAPAA keeps a few details for every member: your first and last name (a household or organization
needs only its name), an email, your street address and city, and this year's terms. An admin adds
your type, your membership level and the date it expires. The emergency contact is optional.

1. Select **You**. If a detail is missing, a banner says **Your profile is missing:** and lists
   it, for example "Email, Street address".
2. Select **Edit my details** in the banner.
3. Fill in what you can, and select **Save**. You can fill in one detail at a time.

Once a required detail is set, you cannot clear it. The app says, for example,
"Email is required." Change it to the new value instead.

This is the current app rule. Frank called the address optional in the supplied transcript.
The [source review](../poc-client-requirements.md#source-conflicts-and-open-decisions) records
that difference with the earlier Annex. The rule has not changed as part of the docs update.

## Edit my details

1. Select **You**, then **Edit my details**.
2. Change what you need:
    * **Pronouns**.
    * **Emails**: add one or more, and mark one as **Primary**. These are contact emails. To sign
      in with a new email, ask an admin.
    * **Phones**: add one or more, pick the kind (mobile, home, work or other), and mark one as
      **Primary**.
    * **Address**.
    * **Emergency contact**: name, relationship, phone and notes. Other members never see it.
    * **Biography**: what you want other members to know, at most 500 characters.
    * **Photo**: a JPEG, PNG or WebP file, at most 5 MB, so other members can find you in the
      field. Select **Remove photo** to delete it.
3. Select **Save changes**. To stop without a change, select **Close**.
4. If the sheet has **More details** at the bottom, fill in those fields and select
   **Save details**. These are extra fields that SAPAA asks members to keep up to date, for example
   **Important to me**, **Volunteer interests** and **Certificates**. Only the fields that an admin
   lets members edit show here. A required field must be filled in.
   **T-shirt size** has these choices: XS, S, M, L, XL, 2XL and 3XL. An admin must first add the field.
5. If none of the choices fits, tick **Other** and type your own answer, at most 80 characters.
   An empty Other is not saved.

Approved members see your emails and phones in the members roster, as the Alberta Societies Act
asks. Until November 9, 2026 there was a switch to hide them; it is gone. Your address and your
emergency contact are never shown to other members.

You can do this from any of your logins. All your logins open the same details.

After a successful save, the sheet closes. **Edit my details** is disabled while the page says
**Loading saved details…**. When the button is available again, reopen the sheet to see the saved
values. You do not need to reload the page. If a save fails, the sheet keeps your typed text and
shows an error. Correct the problem, then save again.

Uploading a photo keeps the sheet open. If the profile cannot load after the upload, the sheet
shows an error and **Try again**. Your unsaved text stays in the sheet during the failed read
and the retry. **Try again** only loads the profile; it does not save your other details or
upload the photo again.

To change your display name, select **Edit profile**. Edit my details has no display name field.
T-shirt size is the only new form field for US 9.0.1.

The **You** page shows your saved display name, contact emails, phone numbers, T-shirt size and
emergency contact below the membership card. A blank detail shows **Not set**. T-shirt size shows
only when its custom field is active. The emergency contact shows only on your own page.
After a save, open the page again to check the stored details. If an email has an invalid format,
the app refuses the save and marks the email field with an error. Correct it, then save again.

## Find other members

The Alberta Societies Act lets every member inspect the list of members. Members also use it to
meet each other and plan trips.

1. Select **You**, then **Members**.
2. Type a name, a member number, an email or a phone number in **Search members**.
3. Read the member cards. Each card shows the photo or initials, the name, the pronouns, the member
   number, the type, the membership level, the biography, the emails and the phones. It also shows
   the extra fields that an admin shows to every member.

The search also finds the values of the extra fields. A card with no email or phone says
"No email or phone on file". The roster never shows an address or an emergency contact.

## Questions

| Question | Answer |
| --- | --- |
| My family shares one membership. Who is the member? | The household is one Person with one member number. Each of you can have your own login to it. |
| My child wants their own membership. | Ask an admin to branch your child to a new Person. Your child then gets their own member number. |
| I see two records for me in the roster. | Ask an admin to merge them. Your reports stay with you. |
| I do not want to be in the roster. | The roster shows every member with a membership, with their emails and phones, as the Societies Act asks. Ask an admin if you have a concern. |
| Can my family share one email? | Yes. A household is one Person, and its members can share one email. |
| Why does my membership say Pending? | Your level needs an admin's approval. Accept this year's terms, then an admin approves it. |

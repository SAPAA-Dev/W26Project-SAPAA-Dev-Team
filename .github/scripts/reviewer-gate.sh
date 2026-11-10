#!/bin/sh
# Decides whether a PR's reviewers are valid. Reads AUTHOR, ASSIGNEES, APPROVED and SHALLOW
# (newline-separated logins; APPROVED = current approvals on the head commit; SHALLOW = people
# whose review text on the PR is under MIN_REVIEW_WORDS words, so their approval does not count).
# Exit 0 = ok. The PR author never counts as a reviewer.
req=$(printf '%s\n' "$ASSIGNEES" | grep -v '^$' | grep -vxF "$AUTHOR")
ok=$(printf '%s\n' "$APPROVED" | grep -v '^$' | grep -vxF "$AUTHOR")
shallow=""
for s in $SHALLOW; do
  printf '%s\n' "$ok" | grep -qxF "$s" && shallow="$shallow $s"
  ok=$(printf '%s\n' "$ok" | grep -vxF "$s")
done
note=""
[ -n "$shallow" ] && note=" Not counted, under ${MIN_REVIEW_WORDS:-40} words of review comments:$(echo $shallow | sed 's/^/ /; s/ /, /g; s/^, / /')."
n=$(printf '%s' "$req" | grep -c .)

if [ "$n" -eq 0 ]; then
  a=$(printf '%s' "$ok" | grep -c .)
  [ "$a" -ge 2 ] && { echo "No assignees: $a approvals from anyone (need 2). Assign 2 reviewers."; exit 0; }
  echo "No assignees: need 2 approvals from anyone, have $a.$note Assign 2 reviewers to pick who."; exit 1
fi
if [ "$n" -lt 2 ]; then
  echo "Only 1 assignee besides the author. Assign at least 2 reviewers, or none to let any 2 people review."; exit 1
fi
missing=""
for r in $req; do
  printf '%s\n' "$ok" | grep -qxF "$r" || missing="$missing $r"
done
[ -z "$missing" ] && { echo "All $n assigned reviewers approved."; exit 0; }
echo "Waiting on assigned reviewers: $(echo $missing | sed 's/ /, /g'). Only assignees' approvals count.$note"; exit 1

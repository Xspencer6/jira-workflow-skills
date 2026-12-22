---
name: review-tickets
description: Ticket review for any project tracked in Jira. Reviews every open Jira ticket assigned to the user, cross-checks each against merged PRs, commits and other tickets to find work already done by another ticket's fix, partial overlaps and tickets that touch the same code, recommends an order, draws an execution board (lanes and steps, showing what runs one after another and what can run at the same time), then writes one paste-ready handoff per ticket the user picks, and keeps a tracker of progress. Use when the user types /review-tickets or says "review my tickets", "what should I work on next", "which ticket next", "write a handoff for ABC-123", or pastes a finished ticket session's progress row to record.
---

# Review my tickets

- **Project settings:** read [project-settings.md](project-settings.md) and the project's settings file first. It
  gives the Jira site (`cloudId`), project key, repos, tracks and the tickets folder. Below, `ABC` is the project
  key, `ABC-123` a ticket, `<owner/repo>` the GitHub repo and `<checkout>` its local folder.
- **Jira:** Atlassian MCP tools (load with ToolSearch if deferred).
- **Code host:** the commands use `gh` for GitHub. On another host, use its own CLI or connector for pull
  requests; the `git` commands stay the same. Run `git -C "<checkout>" fetch origin --quiet` first.
- **A track** is a line of work with its own base branch. Most projects have one; then skip the parts about
  telling tracks apart.
- **Tracker (state):** `<tickets folder>/TRACKER.md`. Current facts per track, decisions, the agreed order, the
  progress table. Read it first, every time. Where it and the settings file disagree on a track, the tracker wins.
- **Handoffs:** `<tickets folder>/handoffs/HANDOFF-ABC-123.md`.
- **Review snapshots:** `<tickets folder>/reviews/review-YYYY-MM-DD.md`.
- **Process (this skill's folder):** [ticket-loop.md](ticket-loop.md) is what every ticket session follows;
  [handoff-template.md](handoff-template.md) is the handoff shape.

The tickets folder is outside every repo and worktree on purpose: worktrees get removed, and a session in one
worktree may not be able to write into another. It is not in git. Never put secrets in it.

This skill reads Jira, GitHub and git. It writes only in the tickets folder. It never changes code,
commits, merges, deploys, edits or comments on Jira, or moves a status. Jira changes it finds worth making
(close as done, trim scope, link a duplicate) are **offered**, and made only on the user's yes for each ticket,
in the `ticket-to-done` skill's formats if it is installed.

## Pick the mode

- **Review** (default, or "review my tickets"): steps 1 to 6.
- **Handoff for ABC-123** (a key named, review done recently): steps 1, then 3 for that ticket only, then 6.
  If the last review snapshot is older than 2 days or the ticket isn't in it, run its overlap check first.
  Always run the base check (step 1.6) and the work-in-flight list (step 2) fresh; they go stale in hours.
- **Record** (the user pastes a progress row or a ticket session's report): update the tracker's progress table
  and the facts it changes, check the claim (PR state with `gh pr view`, Jira status), say what changed, and
  name the next ticket in the agreed order. Offer its handoff. Then show the execution board again from the
  tracker's Order table: finished tickets greyed with a tick, the tickets that can start now outlined. If the
  recorded ticket changed a file list or a blocker, say the board may be stale and offer a fresh review.

## Step 1: Read the state

1. `TRACKER.md`. If it is missing, create it with the sections in "Tracker shape" below and say so.
2. The newest file in `reviews/`, to see what changed since.
3. Jira, all open tickets assigned to the user:
   ```
   project = ABC AND assignee = currentUser() AND statusCategory != Done ORDER BY priority DESC, key ASC
   ```
   If the user has more than one Jira project, review the one asked for.
   Fields `summary, status, priority, labels, created, updated, issuelinks`. Then the descriptions and comments in
   batches (`view: "evidence"`, `fields: ["summary","description","comment","issuelinks","created"]`, 5 to 8 keys
   per call). A large result is saved to a file: parse it with `node -e` or `jq`.
4. **Track** per ticket, by the rule in the settings (often a label). Each track's base branch, environment and
   rules are in the tracker. **Labels are not always set**: a ticket whose text names code, branches or
   environments of another track belongs to that track. Say so in the report and offer to add the label.
5. Also list other people's open tickets on the same tracks (`assignee != currentUser()`): title, status
   and a best guess of the files each will touch. They are needed for the overlap check, not for picking up.
6. **Check each track's base in git.** The base is what the tracker's Tracks section says, never a branch name
   remembered from an old handoff. Check that it still exists and still gets merges. If a track's base is a
   long-lived branch that will one day merge into another (`<target>`), test for that every review:
   ```
   git -C "<checkout>" merge-base --is-ancestor origin/<base> origin/<target>   (exit 0: the base is in the target)
   gh pr list --repo <owner/repo> --state merged --base <target> --head <base> --json number,mergedAt,url
   ```
   If the base has moved: tell the user first. On their yes, fix the tracker (base, what a merge deploys, a dated
   Fact) and mark every handoff written against the old base `stale: base moved` in Progress; each needs its
   starting points re-checked before a session starts from it. Write each base's short hash
   (`git -C "<checkout>" rev-parse --short origin/<base>`) in the report and the snapshot.

## Step 2: Cross-check every ticket against what was done

The point: a ticket can be fixed, or half fixed, by another ticket's PR (for example, a
deploy set-up ticket that also covers most of a "publish the website" ticket). Find that before anyone starts work.

For 8 or more tickets, split them over parallel subagents (general-purpose, 4 to 6 tickets each). Give each the
ticket text (key, title, created date, description, comments, track), the commands below and the result shape.
Tell them: read-only, no Jira or GitHub writes, quote evidence, never paste secrets. Do fewer than 8 yourself.

**Once per review, before the tickets: work in flight.** Work that is pushed but not merged doesn't show in the
merged-PR searches below, and people often push a branch before opening a PR. List it:
```
gh pr list --repo <owner/repo> --state open --json number,title,author,baseRefName,headRefName,isDraft,updatedAt,files
git -C "<checkout>" for-each-ref refs/remotes/origin --sort=-committerdate --format="%(committerdate:short) %(authorname) %(refname:short)"
git -C "<checkout>" diff --name-only origin/<track base>...origin/<branch>
```
Leave out bots such as dependabot. Take the branches with commits in the last 14 days that are not merged into their track's
base (`git branch -r --no-merged origin/<track base>`; the track is the one whose paths the branch changes).
For each: author, ticket key from its name, last commit date, PR or "no PR", files changed. Give this list to
the subagents too. A branch that shares files with a ticket is an overlap, the same as an open ticket.

For each ticket:

1. **Its own trail.** PRs and commits that name the key:
   ```
   gh pr list --repo <owner/repo> --state all --search "ABC-123 in:title,body" --json number,title,state,baseRefName,mergedAt,url
   git -C "<checkout>" log --all --oneline --grep="ABC-123"
   ```
   Also Jira comments and links on the ticket.
2. **Fixed alongside.** Take 3 to 5 signals from the ticket: the files, workflows, routes, screens, tables or
   error text it names, and 2 or 3 plain keywords. Then, since the ticket's `created` date, on the ticket's track:
   ```
   gh pr list --repo <owner/repo> --state merged --base <track branch> --search "<keywords> merged:>=<created>" --json number,title,url
   git -C "<checkout>" log origin/<track branch> --since=<created> --format="%h %ad %s" --date=short -- <paths named in the ticket>
   ```
   Open any PR that looks related (`gh pr view <n> --json body,files`) and compare it with the ticket's
   acceptance criteria one by one.
3. **Related tickets.** Jira, any assignee and any status, sharing the keywords:
   ```
   project = ABC AND key != ABC-123 AND (summary ~ "<kw>" OR text ~ "<kw>") ORDER BY updated DESC
   ```
   (about 15 results). Look for duplicates, a done ticket that covered it, and an open ticket that will.
4. **Check the code where cheap.** If a criterion can be checked by reading one or two files on the track branch
   (`git -C "<checkout>" show origin/<branch>:<path>`), do it. Say "checked in code" or "not checked".
   Also check the other way: a ticket **marked Done** that the tracker relies on (for example a branch move) may
   not be true in git. When a Done ticket
   would change a track fact, check git before changing the tracker.
5. **Found by another session.** Ticket sessions often open new tickets for what they find. New tickets since the last snapshot that name a ticket in the order: link them in
   the report and in that ticket's handoff.
6. **GitHub and Jira in step.** Compare what GitHub shows for the ticket with its Jira status:

   | GitHub | Jira should be (real names in the settings) |
   |---|---|
   | no branch, no PR | not started |
   | branch pushed or PR open | started |
   | PR merged into the track base | ready to test |

   Later statuses (in testing, passed, finished) depend on checks that GitHub can't show. Out of step means: Jira behind
   GitHub (PR merged, ticket not started or only started), Jira ahead of GitHub (ready to test or later with the
   PR not merged, or finished with no PR and no "done by other work" evidence), a merged PR with no "What was
   done" comment on the ticket, or a branch or PR that doesn't name its key. For the user's tickets, offer the
   fix per ticket (one status step at a time, on their yes). For other people's tickets, report only.
   **Some workflows only move forward.** Then a ticket that is ahead of GitHub can't be moved back, so
   the fix to offer is a comment saying where the work really stands, never a status move.
7. **Verdict**, one of:
   - **Started, not finished**: a branch is pushed (or a PR is open) for this ticket. Say whose, the last
     commit date, and which criteria it seems to cover. The user's own: the next session continues that branch
     instead of starting a new one.
   - **Done by other work**: every criterion is met; name the PR or ticket that did it.
   - **Partly done**: which criteria are met (and by what), which are left.
   - **Overlaps ABC-456**: shares files or criteria with another open ticket or a branch in flight. Say which files, and whether one
     should absorb the other, go first, or run in the same session.
   - **Blocked**: by what or whom, and what would unblock it.
   - **Ready**: nothing found that does it; can start.
   - **Check on environment**: ready to test or later, merged; say where it can be checked now.
8. **Files it will touch** (best guess, as paths or folders). Two tickets whose lists intersect never run in
   parallel sessions.

**Verify before reporting.** A subagent's "done by other work" or "overlaps" is a claim. Open the PR it names and
check at least one criterion against the diff yourself before telling the user. Downgrade to "Partly done" or
"Ready" if it doesn't hold.

## Step 3: Recommend an order

Rules, in this order:

1. Something broken or slow that users, testers or other developers hit now.
2. **Check on environment** tickets: cheap, and they close loops. Group them into one check session per track.
3. Tickets that unblock other tickets.
4. Overlapping tickets go next to each other, in one lane, the absorbing one first. Never in parallel.
5. Jira priority, then age.
6. Partly done tickets: offer to trim the ticket to what is left before writing its handoff.
7. Blocked and "done by other work" tickets are not in the order. They go in "Waiting" and "Close or trim" lists.

Also say which tickets can run **at the same time** (different tracks or no shared files).

### Lanes and steps (what the execution board shows)

Turn the order into lanes and steps, the same way every time, so the board in step 4 is worked out and not
guessed. A **lane** is one session at a time: its tickets run one after another. A **step** is a column:
tickets in the same step, in different lanes, can run at the same time.

1. **What goes on the board.** Only tickets in the order. All "Check on environment" tickets of one track are
   one card ("Check session, <environment>: ABC-111, ABC-222"). Waiting and Close or trim tickets stay off it.
2. **Tie** two tickets when any of these is true: their "files it will touch" lists intersect; one has the
   verdict Overlaps for the other; both need a migration on the same shared database. Tied tickets, and
   whatever is tied to those, are one **group**. A ticket tied to nothing is a group of one.
3. **Groups into lanes.** Each group starts as its own lane, in the order of its first ticket. Run at
   most **3 sessions at once** (unless the settings or the tracker's Decisions give another number). More groups than that:
   put the lowest-ranked groups at the end of the lane that finishes earliest, same track first. Inside a
   lane the tickets keep the order from the rules above, the absorbing ticket first.
4. **Steps.** A ticket's step is 1 more than the later of: the ticket before it in its lane, and any ticket in
   another lane it needs first ("unblocks"). So a ticket that waits on another lane sits further right, with
   an empty cell before it. Note on its card: "after ABC-456".
5. **Other people's work.** A ticket that shares files with someone else's branch in flight keeps its
   place but its card says "after <branch>" or "coordinate with <branch>", whichever rule step 2.7 gave.
6. **Check it.** For every step, compare the file lists of the cards in it, pair by pair. Any shared file
   means a tie was missed: fix the lanes. Two cards in one step are a promise that they are safe together.

## Step 4: Report in chat

1. One table: key (linked), title, status, track, verdict, overlap or blocker, files area.
2. **Recommended order**, numbered, one line of reason each. Mark what can run in parallel.
3. **Execution board** (see below), right after the order.
4. **Close or trim** (Jira changes to offer): each with the evidence (PR link, criterion met). Ask per ticket.
5. **Waiting**: ticket, on what, who.
6. **Out of step** (GitHub and Jira disagree): ticket, what GitHub shows, what Jira shows, the fix offered.
7. **In flight**: each track's base and short hash, then the unmerged branches and open PRs (author, ticket,
   last commit, files area), and which of the user's tickets each one touches.
8. What changed since the last review snapshot (new tickets, statuses, the order, a moved base).
9. What could not be checked, plainly.

### The execution board

A swimlane board drawn from "Lanes and steps": lanes are rows, steps are columns. No dates and no durations;
a step is "what comes next", not a day. Read it as: left to right is the order, top to bottom is what can run
at the same time.

- **Draw it inline** with the visualize tools: `mcp__visualize__read_me` once (modules `diagram` and
  `interactive`), then `mcp__visualize__show_widget` (load both with ToolSearch if deferred). HTML, a CSS grid:
  the first column holds the lane labels, then one column per step (`minmax(0, 1fr)`). More than 5 steps:
  wrap to a second board (steps 6 and on) instead of shrinking the cards.
- **Lane label:** "Lane 1", then the track and the files area in a few words ("main, web app").
- **Card:** the key, the title cut to about 5 words, and one small line when it applies: "after ABC-456",
  "after <branch>", "continue branch", "trim first". The card's colour is its track (one colour per
  track, a neutral one for check sessions), with a one-line legend under the board. Don't colour by verdict.
- **Clicking a card** calls `sendPrompt('Write a handoff for ABC-123')`. A check session card asks for the
  check session handoff for that track.
- **Under the grid**, in small text: one line "Waiting: ABC-111 (on what), …" and one line "Close or trim:
  ABC-222, …". Leave a line out if it is empty.
- No title or explanation inside the widget. In chat, under it, one sentence: how many lanes, and which step 1
  tickets can start now.
- **If the visualize tools aren't available**, give the same board as a markdown table (rows are lanes,
  columns are steps, a cell is "ABC-123 title" plus its note, an empty cell is a wait).
- **Fewer than 3 tickets in the order:** no board; one sentence says whether they can run at the same time.

The markdown table form always goes into the review snapshot and the tracker (step 5), whether or not the
widget was drawn, so the next review and Record mode can redraw it.

Then write `reviews/review-<today>.md` with the same content plus each ticket's signals and search results, so
the next review compares against it. Same day again: overwrite.

Ask the user to confirm or change the order, and which tickets get a handoff now (AskUserQuestion, multi-select,
the first two in the order pre-listed). Wait for the answer.

## Step 5: Record the order

Write the agreed order into `TRACKER.md` ("Order", with the date), with the board under it as a markdown table
(lanes as rows, steps as columns). If the user changed the order, work out the lanes and steps again and show
the new board before writing it. Add a row per chosen ticket to "Progress"
(`handoff written`). Record new decisions or facts that came up (they go in "Facts" or "Decisions", dated).

## Step 6: Write each handoff

For each ticket the user chose, write `handoffs/HANDOFF-ABC-123.md` from [handoff-template.md](handoff-template.md):

- The ticket's acceptance criteria as a numbered list (from Jira, or proposed if it has none).
- **What other work already did** (step 2 findings, with PR links) and what not to redo.
- **Overlaps**: which open tickets and which branches in flight touch the same files, and the rule (wait,
  absorb, or coordinate).
- **Base**: the track's base branch from the tracker and its short hash today. The ticket session compares
  against it and writes its plan against the base as it is then.
- Starting points in the code, checked on the track branch at that commit. Starting points, not conclusions.
- Track-specific risks from the tracker: migrations, what a merge deploys, sign-ins.
- Proof expected, out of scope, and the report-back line.

Then give the user, per ticket, the paste block in a code block with every path filled in as an absolute path, and say which folder to start the new session in
(the track's checkout, from the tracker). If two chosen tickets may run at once, say so; if they overlap, say
which goes first.

## Tracker shape

A new tracker takes its Tracks from the settings file, then fills the gaps from the repo's own docs and the user.

`TRACKER.md` sections, in order: How to use (two lines), Tracks (per track: repo, base branch, what a merge
deploys, environments and addresses, test accounts rule, migration rule, commands), Facts (dated, newest first,
drop ones that stop being true), Decisions (dated, who decided), Order (dated, with the board as a lanes by
steps table), Progress (ticket, track, session
date, PR, E2E result, Jira comment, status, handoff link), Loose ends.

Keep it current: when a fact changes (an environment appears, a model changes), fix it in place and date it.
One tracker only. Old master files elsewhere get a one-line pointer to it, if this session may write there.

## Writing

Plain language, short sentences, no em dashes. Use the glossary words in the settings, and name each environment
the way the project does. Ticket keys linked as `https://<site>/browse/ABC-123`. Never passwords,
tokens or customer data in the tracker, handoffs or chat.

## Working with the other skills

- **ticket-to-done** supplies the ticket formats, the screenshot evidence and the status rule that
  [ticket-loop.md](ticket-loop.md) uses. Not installed: the loop says what to do instead.
- **end-of-day** reads this skill's tracker and newest review snapshot, and never writes to them.
- Each skill works without the others.

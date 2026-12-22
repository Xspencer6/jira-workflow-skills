# The loop for one ticket (every ticket session follows this)

Read first: the project's settings file (how to find it: [project-settings.md](project-settings.md)), the tracker
`<tickets folder>/TRACKER.md` (your track's section, Facts, Decisions) and your ticket's handoff. Where the handoff says something different for this ticket, the
handoff wins. Where the repo's own `CLAUDE.md` gives commands and scopes, follow it.

**The base branch** is the one the tracker's Tracks section names today. If the handoff names a different base,
the tracker wins: the base moved after the handoff was written. Tell the user, and treat every starting point in the
handoff as unchecked.

## Build tickets

1. **Jira first.** Run the `ticket-to-done` skill (not installed: do its part by hand, as the steps below say).
   Open the ticket and restate its acceptance criteria as a
   numbered list. They are approved together with the plan in step 3. No testable criteria, or they differ from
   the handoff's: propose them and ask now, before planning.
2. **Check the state again.** The handoff is a picture from the day it was written. Fetch, then:
   - **Overlaps.** Re-run the handoff's two searches (`gh pr list --search "ABC-123"` and the merged-PR search
     on the named paths since the handoff date).
   - **Drift.** What changed on the base since the handoff's commit, on the handoff's starting points:
     ```
     git fetch origin
     git log --oneline <handoff hash>..origin/<base branch> -- <starting-point paths>
     ```
     Anything listed: re-read those files on `origin/<base branch>` before planning.
   - **Work in flight.** Open PRs and unmerged branches that touch the same files, anyone's:
     ```
     gh pr list --repo <owner/repo> --state open --json number,title,author,headRefName,baseRefName,files
     git branch -r --no-merged origin/<base branch> --sort=-committerdate
     git diff --name-only origin/<base branch>...origin/<branch>
     ```
     Leave out bots and branches with no commit in 14 days. A branch for **this** ticket already pushed:
     continue it, don't start a second one.
   - **GitHub and Jira in step.** The ticket's Jira status matches what GitHub shows (no branch: not started; branch
     or open PR: started; merged: ready to test). If not, say so and offer the fix.

   If something new landed or is in flight on the same files, tell the user before planning.
3. **Plan, in plan mode.** Enter plan mode (`EnterPlanMode`; load it with ToolSearch if deferred) and write the
   plan against `origin/<base branch>` as it is now. Read code with `git show origin/<base branch>:<path>` and
   `git grep <text> origin/<base branch>`; no worktree yet, no edits. The plan holds:
   - Base branch and short hash it was written against.
   - The numbered criteria from step 1.
   - Per criterion: the files to change or add, and the approach in one or two lines.
   - Tests to add or change, and the check command.
   - Migration: yes or no. If yes, the track's migration rule and when it runs.
   - What the merge deploys, and what to re-check on the environment afterwards.
   - Clashes: each branch in flight or open ticket that touches the same files, whose it is, and the rule
     (wait, go first, coordinate).
   - Out of scope, and anything still unknown.

   No code until the user approves the plan (that yes covers the criteria too). A small ticket gets a short
   plan, not no plan. If plan mode isn't available, write the same plan in chat and wait for their yes. If the
   work turns out to differ from the plan (another file, a migration, a new dependency), stop and say so.
4. **Worktree and branch**, from the base the plan was written against:
   ```
   git fetch origin
   git worktree add "<folder inside this session's folder>" -b <type>/ABC-123-short-description origin/<base branch>
   ```
   The branch name carries the ticket key, so GitHub and Jira can be matched. Say where the worktree is. If
   the base hash differs from the plan's, run the drift check again first. First-time set-up commands are in
   the tracker. Offer to move the ticket to the started status once the branch is pushed.
5. **Build it.** Unit tests, `CHANGELOG.md` under Unreleased if the track keeps one, the track's check command
   clean.
6. **Refresh, then open the PR** into the track's base branch. First `git fetch origin`; if the base moved,
   bring it in (`git merge origin/<base branch>`, or rebase if nothing is pushed yet), and run the check
   command again. Title in the repo's style, with the ticket key (without a style: `type(scope): ABC-123 summary`). Check the base in the `gh pr create` command every
   time. Don't merge.
7. **End-to-end test by a subagent** on the local stack. Use the `e2e-testing-patterns` skill if it is installed. Brief it with the criteria (not your conclusions), the
   worktree path, how to start the stack, the URL and the seeded role. It runs
   the repo's own e2e tests where they cover the criteria, otherwise drives the browser with a one-off
   Playwright script kept in the scratchpad (not the repo), and returns: criterion,
   pass or fail, screenshot file, what was seen; the commands run; anything not tested. Backend-only tickets
   use text proof (command, output, numbers before and after). Screenshots: `.claude/evidence/ABC-123/NN-name.png`
   with a red numbered box and label (`ticket-to-done` skill, `evidence.md`).
8. **Verify the report yourself.** Open every screenshot. Re-run at least one criterion and every failed or
   uncertain one.
9. **Migration?** Follow the track's migration rule in the tracker before the merge.
10. **Merge only on the user's yes.** Fetch first. If the base moved since the PR's last push on files this PR
    touches, bring it in, re-run the check command and the affected criteria, and say so before asking. If a
    merge deploys on this track, check the deploy run afterwards and re-check the change on that environment
    (the user signs in where a sign-in is needed).
11. **Post to Jira.** "What was done" comment from the `ticket-to-done` templates (not installed: PR, what changed,
    tests, how to check it, evidence, what is left), with the PR link, so the ticket shows what GitHub shows. Once the evidence is verified and shown to the user (SendUserFile), post
    it without a second ask. If anything failed or was skipped, ask first. Then move the status without asking,
    one step at a time, to the one that matches the facts (merged, still to check on the environment: ready to
    test; every criterion passed there: finished), and say where it went. At any other time, ask first.
12. **Report back** to the user, in a code block, for the manager session's Record mode:
    ```
    ABC-123 | <date> | PR <link or none> | E2E <pass/fail/partial> | Jira comment <link or not posted> | status <Jira status> | notes: <facts that changed, follow-ups>
    ```
    Remove the worktree once the PR is merged.

## Investigation tickets ("Investigate …")

1. Jira first, as above. Check the state again (Build step 2). Agree with the user what will be measured or
   checked before starting; that list is this session's plan.
2. Read-only first. No resize, move, config change or code change on a guess.
3. Write findings with numbers and how each was measured.
4. Propose fixes, one per confirmed cause, with the expected gain. The user picks.
5. A small confirmed fix may be its own PR in the same session (one change per PR, measured before and after),
   planned as in Build step 3. Bigger fixes become follow-up tickets, drafted for the user's yes.
6. Post findings as the "What was done" comment; offer to update the ticket's Findings section. Report back as
   above.

## Check sessions (ready-to-test tickets on an environment)

1. For each ticket: open it, list its criteria, check each on the environment named in the handoff. First
   confirm its PR is merged and deployed (`gh pr view`, the deploy run); if not, the ticket is out of step.
2. The user signs in; never type a password.
3. Evidence per criterion; post one comment per ticket, then move its status as in Build step 11: finished when
   every criterion passed or the user accepted the gaps.
4. A failed criterion: leave the status, tell the user, offer a bug ticket or a fix session. Report back one row per ticket.

## Never

- Type a password into chat, a ticket, a screenshot, a script or a sign-in page.
- Use real customer data.
- Change another track's environments, branches or databases (tracker → Tracks lists them).
- Run a migration on a shared database outside the track's rule.
- Add a major dependency without the user's yes.
- Write code before the plan is approved.

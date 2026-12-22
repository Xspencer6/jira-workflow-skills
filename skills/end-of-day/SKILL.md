---
name: end-of-day
description: End-of-day wrap-up for any project tracked in Jira. Collects what happened today across the project's repos, pull requests and Jira, then gives a high-level update, the Jira tickets for reference, a short message for a teammate, and a minimalist black and silver artifact page with a kanban board, open questions and links. Use when the user types /end-of-day or says "I'm done for the day", "wrap up the day", "daily update", "what did we do today" or "sync message for" a teammate.
---

# End of day

**Project settings:** read [project-settings.md](project-settings.md) and the project's settings file first. It gives the Jira site (`cloudId`), project key, repos and their folders, time zone, teammate, message app and links. Below, `ABC` is the project key, `<checkout>` a repo's local folder and `<skill>` the absolute path of the folder this file is in. Works from any folder, as every path is absolute.

Produce four things:

1. **Today's update** in chat: high level, grouped by topic.
2. **Jira tickets for reference** in chat: a table with links.
3. **Teammate message** in chat: short, ready to copy, for the teammate in the settings or the one the user names. No teammate: skip it.
4. **Artifact page**: the day as a kanban board with decisions and links, published privately, link given in chat. The teammate message is not on it. No artifact tools in this session: write the HTML file and give its path.

This skill only reads the repos and Jira. It never commits, pushes, merges, deploys, edits Jira or sends a message. The only thing it publishes is the private artifact page.

## Step 1: Theme

Always **Graphite**, without asking. Black and silver, uppercase grotesque headline, large 01 to 04 column numerals, square outlined cards. The other three themes (Paper, Notebook, Ledger) stay in the example file but are used only if the user asks for one by name.

## Step 2: Collect

"Today" is the user's local calendar day in the time zone from the settings. Take the date from the session.

**Git, every repo in the settings:**

```
git -C "<checkout>" fetch origin --quiet
git -C "<checkout>" log --all --since="<date> 00:00" --date=format:'%H:%M' --pretty='%h %ad %an | %s'
```

Leave out commits by bots such as dependabot. Run `git status -sb` in each and note uncommitted work that matters (not files that have been untracked for a long time).

**Pull requests and deploys** (GitHub shown; on another host use its own CLI or connector). Once per repo. If `gh` times out, retry once, then say so instead of guessing:

```
gh pr list --repo <owner/repo> --state all --search "updated:>=<date>" --limit 40 --json number,title,state,author,mergedAt,url,baseRefName
gh run list --repo <owner/repo> --branch <base branch> --limit 8 --json workflowName,conclusion,createdAt,headSha
```

From the runs, work out what reached the test environment today (which deploy succeeded, which commit) and whether anything failed.

**Jira** (Atlassian MCP tools; load with ToolSearch if deferred):

```
project = ABC AND updated >= "<date> 00:00" ORDER BY updated DESC
```

- Do **not** use `startOfDay()`. Jira may run in another time zone, so it can already mean tomorrow and return nothing. If a dated search misses tickets that were changed today, search from the day before and filter on `updated`.
- Fields `summary, status, assignee, labels, created, updated`, `maxResults` 100. A large result is saved to a file: parse it with `node -e` or `jq`.
- Many tickets updated within the same minute or two is a bulk edit (a label, a mass close). Report it as one line, not one row each.
- A ticket updated today with no status change usually means it was reworded. Say "wording updated", and open it with `getJiraIssue` only if the new wording changes the plan.
- If Jira is not available, say so and build the list from the keys in commits and PR titles.

**Context:** the current-work section of each repo's `CLAUDE.md` if it has one, any handoff or plan files changed today, and what was done in this session. If the settings name a tickets folder with a `TRACKER.md` (from `review-tickets`), read its Progress, Facts and Decisions dated today and the newest file in `reviews/`. Decisions made today matter more than commit counts.

## Step 3: Write the chat update

- Group by topic: decisions, shipped, in progress, blocked or waiting.
- For each shipped item say where it is: merged, on the test environment, on production. Never "done" for something only merged or only on a branch.
- Name who did it when it was not the user.
- Use the glossary words in the settings.
- Plain language, short sentences, no em dashes. Around 8 to 15 lines.
- End with **Open for tomorrow**: 2 to 4 items with ticket keys.
- Say exactly what could not be checked.

Then the **Jira table**: key (linked to `https://<site>/browse/ABC-123`), short title, status now, owner, what changed today. Real changes only; bulk edits as one row. If the project has more than one track, say which one each ticket is on.

## Step 4: Teammate message

- In a code block, in a form the message app in the settings can show: plain text, `*bold*` is fine in WhatsApp and Slack, no tables.
- 5 to 8 short lines, under about 90 words, first name, friendly and direct.
- Order: what the user finished that affects them; anything that changed on a shared environment or database; what the user saw of their work; what the user picks up next; one question only if something waits on them.
- Ticket keys yes, commit hashes no. Never passwords, tokens, account emails or customer data.

## Step 5: Artifact page

Read the artifacts server's `guide` (topics `pages` and `design`) before the first publish of a session.

**Start from `page-example.html` in this skill's folder.** It holds the page structure and the theme styles. Keep the whole `<style>` block and the script unchanged. Change only:
- `<body data-themes="d">` stays as it is (d is Graphite).
- `<title>`, the `claude:search` meta, the wordmark and the date.
- The content inside `<template id="day">`: headline, kanban cards, decisions, links.

What the page contains, top to bottom: wordmark and date, one headline, the kanban board, then Open questions, then two lists side by side: Decided today and Links. **Nothing else.** The teammate message is never on the page; it is given in chat only.

**Kanban board** (the progress view, always four columns in this order). **The user's work only:** tickets assigned to them, or with their commits, PRs or sessions today. Leave out tickets other people worked on, even when the user will review them; that work is mentioned in the chat update and the teammate message, not on the page. Do not print other people's names on the page.
- **To do**: open tickets that came up or matter today, blockers first.
- **In progress**: Jira status started, or work with commits today and no PR yet.
- **In QA**: ready to test, in testing, or an open PR in review. Say "On Staging" (or the project's name for its test environment) when it is deployed there.
- **Done**: moved to a finished status or closed today.
- Each card: ticket key, one line of about 8 words, one plain status line ("On Staging"). The card links to its Jira ticket, or to the PR when there is no ticket.
- **More than one track:** tickets on a labelled track show the label after the key: `<span class="key">ABC-123 <b class="tag">[label]</b></span>`. Tickets on the main track get no tag.
- At most 4 cards per column. Fold a bulk edit into one card or leave it out. Update the count in each column head.

Style rules (they keep the page from looking machine-made):
- **No pills, chips or badges.** Status is plain text. No rounded buttons, no coloured status backgrounds.
- No shadows, no glow, no gradients except the single faint background sheen already in Graphite. No emoji, no icons, no summary tiles, no charts.
- Corners are square, or at most 4 to 6px where the example already has them.
- Colour is ink, paper and one grey. Do not add accent colours.
- **One headline**, a plain sentence of at most 10 words. No subtitle, no tagline, no intro paragraph.
- Section labels are one or two words. Links are plain underlined text.
- **Clickable things react on hover**, and this is the only motion on the page: a card lifts 2px, its border brightens and a small arrow appears in its corner; text links brighten and their underline drops. It is already in the example's styles, so keep them; do not add other animation.
- If a section is empty, drop it.

**Open questions** (drop the section if there are none): things that came up in today's sessions and are still undecided or unknown. It is its own full-width section between the board and the two lists, numbered, in two columns. At most 10 on the page, the ones that block the most first; give the rest in chat. Each is one plain question of about 10 words, with its ticket key as a small link when it has one.

How to find them (read every session from today in full; do not sample):
1. Run `node "<skill>/extract-sessions.mjs" <date> "<scratchpad>/sessions" "<session folders from the settings>" <first 8 characters of this session's transcript file name>` (forward slashes and quotes work in every shell). It writes one small text file per session in this project with only the conversation (no tool output). The day is the computer's local day. Without the settings line, use the repo folder names, joined with `|`.
2. Hand the files to subagents in parallel, about 60 KB each, and ask each for: open questions at session end (question, who answers, ticket, a supporting quote with its time, confidence), questions resolved in the session, and decisions the user made. Tell them to leave out passwords and email addresses.
3. Add this session's own open questions, plus lines in handoff, plan and tracker files changed today that say ask the user, on hold, not decided or waiting on someone.
4. Drop anything a later session answered the same day (check the resolved lists against the open lists).
5. Same day run again: the script prints each session's message count and size. Re-read only the sessions whose numbers changed since the earlier run, and keep the earlier findings for the rest.

An open question is something someone still has to answer or decide. Not a to-do item (those are cards), not a question already answered, and nothing invented: your own inferences go in chat, not on the page.

Links list, always: Jira changed today (the Step 2 query), the Jira backlog (`statusCategory != Done`), pull requests, deploys, then the links in the settings. Add at most two more when they were used today.

Publish:
1. Write the page to `<current repo>/.claude/end-of-day/<date>.html`. If `git status` lists the folder, add `.claude/end-of-day/` to `.git/info/exclude`.
2. Title `<Project name> <D Mon YYYY>`, icon `calendar`. Publish with `publish_files`. If it answers that the files could not be attached, retry once, then send the same HTML with `publish_version`.
3. Same day run again: find the existing page with `list_artifacts` (query the title) and republish to its slug with `base_version` and its `shared_live` value, so the link stays the same. A new day is a new artifact.
4. Give the link in chat with one sentence. The page starts private; the user shares it from the page's share menu.

## Step 6: Offer, don't do

After the four parts, ask once whether to update the current-work section of `CLAUDE.md` (if there is one) if today changed direction, status or dates and the file does not show it yet. Do not edit it without a yes. Do not move Jira statuses or post Jira comments from this skill; that is the `ticket-to-done` skill. A ticket that was finished today without a "What was done" comment, or whose status doesn't match its PR: name it under Open for tomorrow. A finished ticket session that isn't in the tracker yet: suggest `/review-tickets` to record it.

## Working with the other skills

- **ticket-to-done** writes the tickets, comments and statuses this report reads.
- **review-tickets** keeps the tracker and review snapshots this report reads. This skill never writes to them.
- Each skill works without the others.

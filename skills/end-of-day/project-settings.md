# Project settings (shared by ticket-to-done, review-tickets and end-of-day)

The skills hold the process. Everything about one project (Jira site, repos, branches, environments, people)
is in a settings file on the user's own computer, outside any repo:

`~/.claude/jira-workflow/<PROJECT KEY>.md`, for example `~/.claude/jira-workflow/ABC.md`

One file per Jira project. All three skills read the same file, so it is set up once.

## Find the right file

1. The user named a project or a ticket key: use that key's file.
2. Otherwise match the current folder or its `git remote -v` against the **Repos** in each file. A git worktree
   counts as its main checkout.
3. One match: use it. None or several: ask which Jira project this is. Never guess between two projects.

Read the file at the start of every run. If a fact in it turns out to be wrong, say so and offer to fix it.

## No file yet: set it up

1. **Check the Jira connection.** The Atlassian MCP tools must be available (load with ToolSearch if deferred)
   and signed in (`atlassianUserInfo`). If not, ask the user to connect Atlassian in Claude, and stop.
2. **Find out what you can without asking:**
   - Jira site: `getAccessibleAtlassianResources`. Project key: from branch names, commits and PR titles.
   - Repo, default branch, open base branches: `git remote -v`, `gh repo view`, recent PRs.
   - Title style, labels and statuses in use: the last 20 or so tickets.
   - Rules, environments and commands: `CLAUDE.md`, `CONTRIBUTING.md`, `README.md`, CI workflow files.
3. **Ask only for the rest**, in one go: a teammate for update messages, the tickets folder, test addresses,
   what a merge deploys. "None" is a fine answer.
4. Show the filled-in file, and write it once the user agrees.

Never put passwords, tokens or customer data in it. Leave out a line that doesn't apply; the skills skip what
isn't there.

## Template

```markdown
# <Project name> (<KEY>)

## Jira
- Site: <company>.atlassian.net (pass as `cloudId`)
- Project key: <KEY>
- Ticket title: <format, e.g. "[AREA] Short plain summary">
- Areas: <list used in titles>
- Labels: <label: when to use it>
- Status order: <Open → In Progress → Ready for QA → Done>
- Status meanings: started = <In Progress>; ready to test = <Ready for QA>; finished = <Done>
- Status rules: <e.g. one step at a time, forward only>

## People
- Teammate for update messages: <first name, or none>
- Time zone: <e.g. UTC+8>
- Message app: <WhatsApp, Slack, Teams>

## Repos
- <name>: checkout `<absolute path>`, GitHub `<owner/repo>`

## Tracks
<One line per line of work that has its own base branch. Most projects have one.>
- <name>: tickets <all, or with label X>; repo <name>; base branch `<branch>`; a merge deploys <where, or nothing>;
  test environment <address>; production <address and approval rule>

## Tickets folder
- <absolute path outside every repo, for the tracker, handoffs and reviews; e.g. ~/ticket-reviews/<KEY>>
- Sessions at once: 3

## Checks and evidence
- Commands: <tests, type check, how to start it locally>
- Test accounts: <which kind to use, never the passwords>
- Migrations: <the rule, or none>
- Safe to show in screenshots: <test data that needs no blurring>

## Words and rules
- Glossary: <file, or none>
- <words to use or avoid; documents never to quote; roles>

## End of day
- Session folders: <text that appears in this project's folder names, separated by |>
- Page wordmark: <project name>
- Links: <name: address>, ...
```

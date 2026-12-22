# Jira workflow skills

Three Claude Code skills for any project tracked in Jira. Install one, two or all three. They work alone, and better together.

| Skill | What it does | Run it with |
|---|---|---|
| **review-tickets** | Reviews your open tickets, finds overlaps, recommends an order and writes a handoff for each one | `/review-tickets` |
| **ticket-to-done** | Ties each piece of work to a ticket, checks it end to end, posts the evidence to Jira and moves the status | `/ticket-to-done` |
| **end-of-day** | Sums up the day in chat, with a message for a teammate and a kanban page | `/end-of-day` |

A usual day: `review-tickets` picks the work, `ticket-to-done` carries each ticket through, `end-of-day` reports it.

## Install

You need Node and Git.

**Choose from a list:**

```
npx skills add Xspencer6/jira-workflow-skills -g -a claude-code
```

**Or name the ones you want:**

```
npx skills add Xspencer6/jira-workflow-skills -g -a claude-code --skill ticket-to-done
```

**Or take all three:**

```
npx skills add Xspencer6/jira-workflow-skills -g -a claude-code --skill "*"
```

`-g` makes them available in every project. Leave it out to install into the current project only.

`ticket-to-done` and `review-tickets` also use a testing skill. It is optional but recommended:

```
npx skills add wshobson/agents -g -a claude-code --skill e2e-testing-patterns
```

## First run

1. Connect Atlassian (Jira) in Claude and sign in with your own account.
2. Start a new Claude Code session in your project and run one of the skills.
3. The first run in a project looks up your Jira site, repo and branches, asks for what it can't find, and saves the answers to `~/.claude/jira-workflow/<PROJECT KEY>.md`. All three skills share that file, so you set up each project once.

The settings file stays on your computer. Don't put passwords or tokens in it.

## Good to know

- `ticket-to-done` asks before creating a ticket or posting a comment. After a "What was done" comment is posted, it moves that ticket's status without asking.
- `review-tickets` and `end-of-day` don't change code. They offer Jira changes instead of making them.
- Pull request checks use the GitHub CLI (`gh`). Sign in first with `gh auth login`.
- Web screenshots need Node 22 or later and Chrome or Edge. Phone screenshots need Python with Pillow (`pip install pillow`).

## Update or remove

```
npx skills update -g
npx skills remove -g
```

## Changing the skills

Each skill is a folder in `skills/`. `project-settings.md` is the same file in all three, so each skill can be installed alone. If you change one copy, change all three.

## License

[MIT](LICENSE)

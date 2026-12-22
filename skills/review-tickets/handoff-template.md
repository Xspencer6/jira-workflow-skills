# Handoff template

Copy the block below into `<tickets folder>/handoffs/HANDOFF-ABC-123.md` and
fill every `<…>`. Paths in the paste block are absolute, so a new session can open them from any folder. Drop a section only when it truly has nothing (say "none found" for Overlaps rather than
dropping it). Keep it under about 150 lines: findings with links, not file dumps.

````markdown
# Handoff: ABC-123, <ticket title in plain words>

Written <date> by the ticket review (`review-tickets` skill). Track: <name>. Kind: <build | investigation | check>.

Base: `<base branch from the tracker>` at `<short hash>` on <date>. If the tracker names a different base by the
time this is used, the tracker wins and the starting points below need re-checking.

Start a new session in `<track checkout folder from the tracker>` and paste:

```
Read these four files and follow them, in this order.
<absolute path of the project's settings file>
<absolute path of this skill's folder>/ticket-loop.md
<tickets folder>/TRACKER.md
<tickets folder>/handoffs/HANDOFF-ABC-123.md
This session's ticket: ABC-123.
```

## The ticket

https://<site>/browse/ABC-123 (<priority>, <status>). <one or two sentences: the problem>

Criteria to put to the user (restated in step 1, approved with the plan in step 3):

1. <criterion>
2. <criterion>

## What other work already did

<For each: PR or ticket link, what it did, which criterion it meets. Then: "Don't redo: …". Or "Nothing found"
with the searches that were run.>

## Overlaps with open tickets

<ABC-456 (owner): shares <files>. Rule: <wait for it | this absorbs it | do in the same session | coordinate with
owner>. Or "None found".>

## Work in flight on the same files

<Unmerged branch or open PR (author, ticket, last commit date): shares <files>. Rule: <wait | go first |
coordinate>. This ticket's own branch, if one is already pushed: continue it. Or "None found" with the date
checked.>

## Starting points in the code (<branch> at <short hash>)

Starting points, not conclusions. Check each one.

- `<path>`: <what is there and why it matters>

## Track risks for this ticket

- <migration? what a merge deploys? sign-ins needed? shared database?>

## Proof

<what evidence proves each criterion: screenshots on which screen and role, or text proof>

## Out of scope

- <item>

## When done

Report back the progress row (ticket-loop.md, "Report back" step) so the user can record it with `/review-tickets`.
````

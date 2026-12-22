---
name: ticket-to-done
description: Jira-first workflow for any project tracked in Jira, from finding the ticket to proving the work. Before starting any change or real piece of work (code, SQL or migrations, deploys, config, investigations), search the project's Jira for related tickets, link the work to one, or offer to create a new ticket in the agreed format. When the work is done, verify it end to end using the e2e-testing-patterns skill, take screenshot evidence with highlighted boxes, post a "What was done" comment with them, and move the status to match. Use at the start of every implementation, fix, deploy or investigation in a Jira-tracked project, and when the user says "check Jira", "is there a ticket", or "make a ticket".
---

# Ticket to done

Every real piece of work is tied to a Jira ticket, and every ticket is documented so anyone can understand it.

- **Project settings:** read [project-settings.md](project-settings.md) and the project's settings file first. It gives the Jira site (`cloudId`), project key, title format, statuses, environments and rules. `ABC` and `ABC-123` below stand for the project key and a ticket.
- **Tools:** the Atlassian MCP tools (`searchJiraIssuesUsingJql`, `getJiraIssue`, `createJiraIssue`, `editJiraIssue`, `addOrEditJiraIssueComment`, `transitionJiraIssue`). Load them with ToolSearch if they are deferred. If they are not available or not signed in, tell the user and ask whether to carry on without Jira; don't skip the check silently.
- **Formats and writing rules:** [templates.md](templates.md). Read it before writing any ticket or comment.

## When this applies

Run the check **before** starting:
- code changes, SQL, migrations, access rules
- deploys, config, secret names, CI changes
- investigations and diagnoses ("why is X slow", "why does Y fail")

Skip it for quick questions, reading or explaining code, small follow-up tweaks inside a task that already has its ticket, and projects that don't use Jira. If unsure, run the check; it is cheap.

## Step 1: Find related tickets

1. Take 2 to 4 keywords from the task (feature words, screen names, error text, ticket keys mentioned). Use the project's glossary words if it has one.
2. If the user or the branch name already gives a key (e.g. `fix/ABC-123-...`), open it with `getJiraIssue` and skip to step 2.
3. Otherwise search, open tickets first:
   ```
   project = ABC AND statusCategory != Done AND (summary ~ "kw1 kw2" OR text ~ "kw1 kw2") ORDER BY updated DESC
   ```
   Then a second search without the status filter (last ~25), to catch done work, duplicates and related history. Also check parent tickets and epics for wider work.
4. Show the user a short list: key, title, status, assignee, and one line on why it looks related. Mark the best match.

## Step 2: Decide with the user

- **A good match exists:** say which ticket the work will go under, and use its key in the branch name, commits and PR title. If the work goes beyond the ticket's scope, say so and ask whether to widen the ticket or make a new one.
- **Related but not the same:** offer to create a new ticket linked to it ("relates to"), or a sub-task if it is part of a parent.
- **Nothing found:** ask: "No ticket covers this. Create one?" Most of the time the answer is yes.

Never create, edit or comment on a ticket without the user's yes in chat for that ticket. Show the draft (title, type, description) first.

## Step 3: Create the ticket (after a yes)

- **Title:** the format and areas in the project settings. None set: a short plain summary, in the style of recent tickets.
- **Type:** Task for features and changes, Bug for something broken, Task for an investigation (title starts with "Investigate"). If the project doesn't have a type, use its closest one.
- **Description:** the template for that type from [templates.md](templates.md).
- **Assignee:** the user, unless they say otherwise (get their account ID with `atlassianUserInfo`). **Labels:** as the project settings say.
- **Links:** link related tickets found in step 1; set the parent if it is a sub-task.
- After creating, give the link `https://<site>/browse/ABC-123` and use the key in the branch and PR title. Follow the repo's own naming rules; without any, use `<type>/ABC-123-short-description` and `type(scope): ABC-123 summary`.

## Step 4: While working

- If the cause or plan changes a lot (for example a bug's cause is found), offer to update the description's Cause / Findings section.
- Keep notes of what changed (PR, files, migrations, deploys, test results) for the done comment.

## Step 5: When the work is done

1. **Verify it end to end.** Load the `e2e-testing-patterns` skill with the Skill tool and use it to plan and run the checks. If it isn't installed, say so, give the install command (`npx skills add wshobson/agents --skill e2e-testing-patterns`), and carry on with the rules below.
   - **What to check:** turn each acceptance criterion into a user flow: starting page, role, actions, and the result the user should see. Add one nearby flow that must still work. For a bug, repeat the ticket's steps to reproduce.
   - **How:** if the app already has an e2e setup (Playwright, Cypress), run the related tests and add or update one for a critical flow. If it has none, walk the flow in a real browser or on the phone. Don't add a test framework without asking the user.
   - **Good tests:** find elements by role, label or `data-testid`, wait for a condition instead of a fixed time, keep tests independent, and assert what the user sees.
   - **Where:** a local dev server or the test environment, with test accounts and test data only. Never production unless the user asks. Clean up the test data you created; ask before deleting anything else.
   - **Backend-only work:** e2e isn't needed if no screen uses it. Run the unit and integration tests and check the real API response or query result.
   - **Result:** record pass, fail or not checked for each criterion. If one fails, fix it and run its flow again, plus any flow the fix could affect. Don't call the work done while a check fails. If something can't be checked, say what and why.
2. **Take screenshot evidence** of the verified flows, following [evidence.md](evidence.md). Each screenshot has a red numbered box around the spot that proves the work (Before/After for bugs). If a page needs a sign-in or anything else only the user can do, stop and ask them, naming the page and role. Never type passwords. Backend-only work uses text evidence (test output, query result) instead.
3. Draft a **"What was done"** comment using the template in [templates.md](templates.md): PR link, what changed, migration or deploy, tests run, the end-to-end result for each acceptance criterion, how to check it on the test environment, the screenshots with captions, anything not done.
4. Show the comment and the screenshots to the user and post them on their yes (upload steps in evidence.md).
5. **Move the status without asking**, right after the comment is posted, then say where it went and why. The status must match the facts:

   | What is true | Move to |
   |---|---|
   | Work started, PR not merged | started (In Progress) |
   | Merged, or on the test environment, with criteria still to check there | ready to test |
   | Every criterion passed on the test environment, or the user accepted the gaps | finished (Done) |
   | A check failed | leave it, and say so |

   - The project settings give the real status names. A status the user names always wins.
   - **Step by step.** Many workflows offer only the next status, so walk every step in order with `transitionJiraIssue`, with no extra ask and no comment about the steps between. If a target is refused, the error lists what is allowed: step to it and try again.
   - Never move a ticket backwards to make it fit; say where the work really stands instead.
   - This covers only the ticket the comment was posted on. At any other time, ask before moving a status.

## Working with the other skills

- **review-tickets** picks the order and writes handoffs. When a session follows its `ticket-loop.md`, that file sets the steps of the session and when the comment may be posted; this skill supplies the ticket format, the evidence and the status rule.
- **end-of-day** only reports. It picks up the tickets, comments and statuses this skill leaves behind.
- Each skill works without the others.

## Never

- Paste secrets, tokens, passwords, connection strings or real customer data into Jira. Use test data names or describe the record ("one test customer with an expired booking").
- Quote a document the project settings mark as private.
- Guess ticket keys or account IDs. Look them up.

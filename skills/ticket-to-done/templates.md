# Ticket templates and writing rules

Pick the template by ticket type. All three end with the same "What was done" section, added as a comment when the work finishes.

## Writing rules (all tickets)

- **Plain words first.** The first section should make sense to a director or tester. Put file names, functions and SQL in the lower sections.
- **Short.** One idea per bullet. Sentences under about 20 words. No filler ("it should be noted that").
- **Say who is affected**, by role (customer, admin, tester). Use the roles and glossary words in the project settings.
- **Say where:** the environment (test or production) and which app or part of the system.
- **Absolute dates** ("8 Dec 2026"), never "yesterday" or "next week".
- **Checkable acceptance criteria:** each one is something a person can confirm yes or no.
- **Steps are numbered** and start from where the reader is (which app, which account type, which page).
- **Links over pasting:** link PRs, files in the repo, other tickets and docs instead of pasting long text.
- **No secrets and no real customer data**, ever.

---

## 1. Task / Feature

```
<Title in the project's format: short plain summary>

<1 to 3 sentences: what's missing or needed today, and why it matters. Plain words.>

Context: <where it lives (app/unit), related tickets, parent work or epic, key files or docs.>

**Scope of work**
* <one bullet per piece of work>

**Requirements**
1. <rule the change must keep, e.g. "No change to API request or response shapes.">
2. <role access, environments, data rules>

**Acceptance criteria**
* <checkable outcome>
* <tests that must pass>

**Out of scope** (optional)
* <what this ticket deliberately doesn't do>
```

## 2. Bug

```
<Title in the project's format: what's broken, in plain words>

**What's wrong**
<one line: what the person sees.>

**Where and who**
<app or page, environment (test or production), which role sees it, since when if known.>

**Steps to reproduce**
1. <sign in as ... on ...>
2. <open ...>
3. <click ...>

**Expected**
<what should happen>

**Actual**
<what happens; error text, status code, screenshot or log link>

**Cause** (fill in once known)
<plain explanation first, then the technical detail: file, function, query.>

**Fix**
<what will change, and what will not.>

**How to test**
1. <steps on the test environment that prove it's fixed>
2. <the regression check: what else to make sure still works>
```

## 3. Investigation

```
<Title in the project's format: Investigate the question>

**Question**
<what we need to find out, and why (what decision depends on it).>

**What we checked**
* <source, query, log, measurement; read-only or not>

**What we found**
* <finding, with numbers and dates>

**Recommendation**
<what to do next, in plain words.>

**Next step**
* <follow-up ticket(s) to create or link, or "no action">
```

---

## "What was done" comment (all types, posted when the work finishes)

```
**What was done** (<date>)
* PR: <link> (branch `<branch>`), merged / open
* Changed: <plain summary>; files: <main files>
* Database: <migration name and where applied, or "none">
* Deployed: <test environment / not deployed / production (with approval)>
* Tests: <what ran and the result; any known failures>
* End-to-end check: <each acceptance criterion: pass / fail / not checked and why; where it ran and as which role>

**How to check it**
1. <numbered steps on the test environment, starting from which app and account type>

**Evidence**
<screenshot 1>
*Screenshot 1 (<environment>, <role>): box 1 shows <...>; box 2 shows <...>.*
<screenshot 2> ...
(Bugs: Before and After of the same page. Backend-only: test output or query result in a code block.)

**Not done / follow-ups**
* <anything left, with ticket keys>
```

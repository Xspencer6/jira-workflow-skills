# Screenshot evidence

Every finished feature or fix gets screenshots that prove it works, with a red numbered box around the exact spot to look at. They go on the ticket with the "What was done" comment.

Scripts are in `evidence/` next to this file. `<skill>` below is the absolute path of the folder this file is in (it may be in the project or in the user's home folder); keep the quotes, as paths can contain spaces. Output paths are from the repo root. On Windows, run the `node` and `python` commands from Git Bash.

## What to capture

- **UI changes (web or phone):** one screenshot per acceptance criterion where possible. Box the thing that proves it (the new button, the corrected value, the success message).
- **Bugs:** a **Before** shot while reproducing (if it can still be reproduced) and an **After** shot once fixed, same page, same box.
- **Backend / database only (no screen):** screenshots aren't needed. Use text evidence instead: the test run summary, the query result or the API response, in a code block in the comment (no tokens, no personal data). If the change shows up somewhere on a screen, screenshot that too.
- **Where:** the test environment in the project settings after the merge deploys, or a local dev server before merging. Say which in the caption. Never production unless the user asks.

## Web screenshots

1. Start the evidence Chrome. It is a separate Chrome window with its own profile on port 9333, so it doesn't touch the user's normal Chrome, and sign-ins stay for next time:
   ```
   powershell -ExecutionPolicy Bypass -File "<skill>/evidence/start-evidence-chrome.ps1" -Url <test page>
   ```
   On Mac or Linux, start Chrome with `--remote-debugging-port=9333 --user-data-dir=<a separate folder> <test page>`.
2. **Sign-in check.** If the page shows a login screen, or the capture lands on `/login`, **stop and ask the user** to sign in in the evidence Chrome window. Name the page and the role needed (e.g. "Sign in on staging.example.com as an Admin test account"). Never type passwords yourself. Carry on when they say it's done. Ask the same way for anything else only they can do (2FA code, choosing a workspace, test data to create).
3. Capture with highlights. Prefer CSS selectors; `text=` finds the smallest visible element containing that text:
   ```
   node "<skill>/evidence/capture-web.mjs" \
     --page "https://staging.example.com/orders" --navigate \
     --out .claude/evidence/ABC-123/01-documents-tab.png \
     --highlight "text=Documents|New Documents tab" \
     --highlight "css=[data-testid=upload]|Upload button" \
     --redact "css=.customer-email"
   ```
   - `--page` without `--navigate` uses an already-open tab whose URL contains that text. That's the way to capture a state you clicked into, such as an open drawer.
   - It prints JSON with `found` / `missing` and exits 2 if a target wasn't found. Fix the selector rather than posting a shot without its box.
   - To get the page into the right state first (open a drawer, fill a form), click through in the evidence Chrome window or ask the user to.
4. Open the PNG (Read it) and check that the box sits on the right thing and nothing private shows.

## Phone screenshots

- **Android (phone connected with adb, over USB or Wi-Fi):** in Git Bash run
  `adb exec-out screencap -p > .claude/evidence/ABC-123/01-raw.png`. (PowerShell corrupts the bytes, so use Git Bash.) If `adb devices` is empty, ask the user to connect the phone.
- **iOS:** ask the user to take the screenshot and save it into `.claude/evidence/ABC-123/`.
- Then open the image, read off the pixel coordinates of the evidence, and draw the boxes:
  ```
  python "<skill>/evidence/annotate.py" <raw.png> <out.png> --box "x,y,w,h|Label" [--box ...] [--blur "x,y,w,h"]
  ```
  `annotate.py` also works for any web shot the capture script can't box.

## Privacy

- Blur (`--redact` / `--blur`) any real person's name, email, phone, passport, visa or document contents. Test data the project settings list as safe can stay.
- Never capture tokens, keys, secrets pages or password fields with content.

## Files

- Save to `.claude/evidence/<TICKET>/NN-short-name.png` (e.g. `01-before-error.png`, `02-after-fixed.png`). Never commit them: if `git status` lists the folder, add `.claude/evidence/` to `.git/info/exclude`.

## Posting to Jira

1. Show the user the screenshots (SendUserFile) together with the draft "What was done" comment. Post only on their yes.
2. Upload each file with the Atlassian `uploadAttachmentToJiraIssue` operation (find it with `discover`, run it with `executeWrite`). Phase 1 returns an `uploadCommand`; run it in the shell to get a `fileId`.
3. Embed the images in the comment (`addOrEditJiraIssueComment` with `inlineFileId`, or HTML media nodes to place each image under its caption). If embedding fails, attach the files instead (phase 2) and name them in the comment.
4. Each image gets a caption line saying what the boxes show, e.g.
   *Screenshot 1 (Staging, Admin): box 1 is the new Documents tab; box 2 is the Upload button, now enabled.*

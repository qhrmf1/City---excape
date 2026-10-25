# Project instructions

## Game and delivery

- Keep the game modular, offline-capable, and playable as a single HTML file.
- `npm test` runs gameplay/model tests. `npm run build:html` builds the game and updates `play.html` plus the existing sibling `도시대탈출.html` artifact.
- For gameplay changes, verify relevant behavior in a real browser when browser tools are available. Report browser verification separately from model tests; disclose any unavailable check.
- Never upload `node_modules/`, `dist/`, credentials, temporary diagnostics, or `.git/`.

## User-authorized synchronization

The user authorized synchronization to `qhrmf1/City---excape`, branch `main`, after completed modification tasks. Do not create a timer, scheduled job, or continuous watcher. This is task-completion synchronization, not immediate file-save synchronization.

1. Inspect local changes and the current remote branch head before editing or publishing. Read existing remote project instructions if they change. Preserve collaborators' changes.
2. Make requested changes, run relevant tests, build the single HTML, and update documentation when needed. Include `play.html` whenever its source changes.
3. Commit and upload completed changes without asking for the same authorization again. Use normal authenticated Git if available, or the connected GitHub tools when local credential access is unavailable. Upload Git's staged blob contents so line endings and tree hashes match.
4. Publish with a fast-forward update and an expected-head SHA. Never force-push over unknown changes. If the remote has moved, fetch its new state and reconcile before retrying. If reconciliation requires a user decision, report the conflict.
5. After uploading, verify the remote commit/tree and reconcile the local branch and index with the same commit. Keep a clean working tree; do not discard unrelated local edits.
6. Report the commit link and actual test results. If authentication, permissions, checks, or conflicts prevent synchronization, explicitly report that upload did not finish.

This authorization does not permit changing repository visibility, granting account permissions, merging unrelated pull requests, or deleting unrelated files.

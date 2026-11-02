# Project instructions

## Game and delivery

- Keep the game modular, offline-capable, and playable as a single HTML file.
- `npm test` runs gameplay/model tests. `npm run build:html` builds the game and updates `play.html` plus the existing sibling `도시대탈출.html` artifact.
- For gameplay changes, verify relevant behavior in a real browser when browser tools are available. Report browser verification separately from model tests; disclose any unavailable check.
- Never upload `node_modules/`, `dist/`, credentials, temporary diagnostics, or `.git/`.

## User-authorized synchronization

### Latest repository state is the starting point

For every task, use the latest accessible state of `qhrmf1/City---excape`, not a cached local snapshot. Before substantive work, read the current remote commit, tree, applicable project instructions, and relevant open PRs. Default to the latest remote `main`. For an explicitly requested branch or a follow-up to an open PR, use that branch's latest head and also check `main` for changes. Do not treat an unmerged PR as if it were already part of `main`.

Reconcile remote changes into the local workspace before editing. Preserve uncommitted changes and other task branches; never use a destructive reset to obtain the latest version. If the requested working branch is ambiguous or changes conflict, ask only for the unresolved decision. If current remote state cannot be verified, report the limitation instead of presenting cached files as current. Record the actual starting branch and commit in the task result when it helps identify the version used.

The user authorized synchronization to `qhrmf1/City---excape` after completed modification tasks, using task branches and pull requests targeting `main`. This supersedes the earlier direct-to-main workflow. Do not create a timer, scheduled job, or continuous watcher. This is task-completion synchronization, not immediate file-save synchronization.

1. Inspect local changes, remote `main`, the task branch, and any existing task PR before editing or publishing. Read existing remote project instructions if they change. Preserve collaborators' changes. Start a new task branch from the latest reconciled `main`; continue an existing branch only for follow-ups to its open PR. Never reset a branch with unmerged work.
2. Make requested changes, run relevant tests, build the single HTML, and update documentation when needed. Include `play.html` whenever its source changes.
3. Commit and upload completed changes to a descriptive task branch (for example `codex/player-balance`) without asking for the same authorization again. Use normal authenticated Git if available, or the connected GitHub tools when local credential access is unavailable. Upload Git's staged blob contents so line endings and tree hashes match.
4. Publish the task branch with a fast-forward update and an expected-head SHA. Never force-push over unknown changes or upload directly to `main`. If the remote has moved, fetch its new state and reconcile before retrying. If reconciliation requires a user decision, report the conflict.
5. After uploading, verify the remote commit/tree and reconcile the local branch and index with the same commit. Keep a clean working tree; do not discard unrelated local edits.
6. Open or update one PR for the task, targeting `main`. Explain the change, validation, and any limitations; attach the PR to this chat when supported. Report the PR link and actual test results. If authentication, permissions, checks, or conflicts prevent synchronization, explicitly report that upload did not finish. Do not auto-merge: merging requires an explicit user request.

This authorization does not permit changing repository visibility, branch protection, account permissions, or deleting unrelated files. These instructions are a collaboration policy, not server-enforced branch protection.

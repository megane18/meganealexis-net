---
name: Commit and Push
description: Find, review, commit, and push changes when the user says "run it" or asks to commit and push. Exclude unrelated changes, protect secrets, and never force-push.
---

# Commit and push

Use this skill when the user explicitly asks to find their changes, commit them, and push. A trigger such as **“run it”** means run this workflow; it does not require asking for commit/push permission again.

## Scope

- Include only changes relevant to what the user asked to commit. Preserve unrelated staged, unstaged, and untracked work.
- Never stage everything blindly, commit secrets or credentials, discard changes, stash work, create an empty commit, pull, rebase, reset, rewrite history, force-push, or push other branches.
- Do not push generated build output, caches, local configuration, scratch files, or binaries unless the user explicitly requests them.
- Ask a short question only when it is impossible to tell which changes belong in the commit, a secret may be involved, selected files contain mixed unrelated changes, or the repository state blocks a safe commit or push. Otherwise proceed.

## Workflow

1. **Inspect the repository before changing anything.**
   - `git status --short --branch`
   - `git diff`
   - `git diff --stat`
   - `git diff --cached`
   - `git ls-files --others --exclude-standard`
   - `git log -5 --oneline`
   - `git remote -v`
   - `git branch --show-current`
   - Check upstream with `git rev-parse --abbrev-ref --symbolic-full-name '@{upstream}'`, if configured.

   Read untracked files that are candidates for committing. Review actual diffs, not just filenames. Account for both user changes and changes made during this session. If provenance or intent cannot be established, identify separate change groups and ask which to commit.

2. **Protect sensitive and irrelevant files.**
   - Check `.gitignore` and inspect candidates for API keys, tokens, passwords, private keys, credentials, `.env` files, personal data, logs, and local overrides. Never print secret values.
   - Exclude irrelevant or generated changes. If a secret may already be staged or committed, stop and report it without revealing its contents; do not silently include it in this commit.

3. **Select files and verify.**
   - Stage explicit relevant paths with `git add -- <path...>`; never use `git add .`, `git add -A`, or shell expansion to sweep in unrelated files.
   - If unrelated changes are already staged, preserve them. Commit only selected changes (for example, `git commit --only -m "<message>" -- <path...>` for selected tracked files, plus only selected untracked files after staging them). If selected files contain mixed unrelated staged or unstaged changes, inspect carefully; ask rather than including or losing anything.
   - Review `git diff --cached`, run `git diff --cached --check`, and run `git diff --check`.
   - Run the repository's relevant existing checks, such as lint, tests, type checks, and build. Check available `package.json` scripts or repository instructions first. At minimum run `git diff --check`. If a check fails, fix in-scope problems or stop and report; do not claim success or weaken the check. Distinguish pre-existing failures from failures caused by these changes when that can be established.
   - Re-check `git status --short` immediately before committing so last-minute unrelated changes are not swept in.

4. **Create one commit.**
   - Write a concise message describing what changed. Follow repository conventions (including Conventional Commits when used); inspect recent `git log` entries first. Do not invent issue references or claim checks that were not run.
   - Commit only the selected changes. Do not commit unrelated pre-existing staged or unstaged changes.
   - If there is nothing new to commit, do not create an empty commit. If there are no working-tree changes but relevant commits already exist locally, proceed to check whether they need pushing; otherwise report that there is nothing to commit or push.

5. **Push normally to the current branch.**
   - Confirm a non-detached current branch, available remote, and committed changes.
   - If upstream is configured, run `git push`.
   - If no upstream is configured and `origin` exists, run `git push -u origin HEAD`; never guess a remote URL or force remote creation.
   - Use no `--force`, `--force-with-lease`, `+refspec`, or history-rewriting command. If push fails because remote history diverged or cannot be verified, stop and report; do not pull, rebase, merge, reset, or force-push unless separately requested with a safe scope.
   - If push hooks or checks fail, report that the commit exists locally but was not pushed, with the actual error.

6. **Verify and report.**
   - Run `git status --short --branch` after committing and pushing.
   - Confirm the commit with `git rev-parse HEAD`, and inspect push output. Do not claim pushed unless `git push` succeeded.
   - Report commit message and hash, files committed, checks run and results, push destination/branch, and any uncommitted changes left untouched. If commit succeeded but push failed, say exactly that; if checks failed, report failures rather than implying completion.

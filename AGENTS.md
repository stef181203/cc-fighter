# Agent Rules

These are **hard rules** for every AI agent working in this repository. They are not suggestions.
If a rule cannot be followed, stop and ask the user. Do not work around it.

## 1. Never work on `main`

- **NEVER** commit directly to `main`.
- **NEVER** push to `main`.
- Before making any change, check the current branch (`git branch --show-current`).
  If it is `main`, create a new branch first (see rule 2).
- Changes reach `main` only through a pull request that the user merges.

## 2. Branch naming

Every piece of work gets its own branch, created from an up-to-date `main`:

```bash
git checkout main
git pull
git checkout -b <type>/<short-branch-description>
```

The branch name **MUST** have the form `<type>/<description>`:

**`<type>`** is exactly one of:

| Prefix | Use for |
|---|---|
| `feat/` | A new feature or new content: a new fighter, move, mode, stage, menu option |
| `fix/` | A bug fix: broken behaviour, wrong hitbox, crash, visual glitch |
| `chore/` | Maintenance that does not change gameplay: tooling, config, `.gitignore`, dependencies |
| `refactor/` | Restructuring code without changing behaviour |
| `docs/` | Documentation only: README, `docs/`, `AGENTS.md` |
| `test/` | Adding or changing tests in `tools/` only |
| `balance/` | Tuning numbers only: damage, speed, frame data, AI difficulty |

**`<description>`** **MUST**:
- be **1 to 3 words**,
- be **lowercase kebab-case**: words joined with `-` (`short-branch-description`),
- use only `a-z`, `0-9` and `-` (no spaces, underscores, capitals, slashes or dots),
- describe the work, not the ticket or the agent.

Valid: `feat/dare-ultimate`, `fix/throw-break`, `chore/gitignore`, `balance/sheva-damage`, `docs/controls`
Invalid: `feature/new-character` (wrong prefix), `fix/Throw_Break` (case, underscore),
`feat/add-new-ultimate-move-for-dare` (more than 3 words), `my-branch` (no prefix), `fix/` (no description)

**One branch = one type of work.** If a task mixes a feature and an unrelated fix, use two branches.
If unsure which prefix fits, pick the one that describes the main purpose, or ask.

## 3. Commits

- **Ask before committing and pushing.** When the work is done and verified (rule 4), stop and ask the user for
  permission to commit and push, so they can review the changes first. Give them a short summary: the branch, the
  files changed, what changed and how it was verified. Do not commit, push or open a pull request until the user
  says yes. Approval covers only the changes it was given for: ask again for any later changes.
- Commit messages use the same type prefix: `<type>: <short summary in imperative mood>`.
  Example: `fix: let throws be broken during the first frame`.
- Keep the summary line under 72 characters. Add a body if the *why* is not obvious.
- Commit only files that belong to the work. Never commit `.DS_Store`, logs, screenshots or other generated output.
- Use the repository's local git identity. **NEVER** change git config (local or global).
- **NEVER** rewrite history that has been pushed (`--force`, `rebase` of pushed commits, `reset` of pushed commits) unless the user explicitly asks.

## 4. Verify before finishing

Before opening a pull request, the agent **MUST**:

1. Run `node tools/test.js`. All tests must pass. If a test fails, fix it or report it to the user; never delete or weaken a test to make it pass.
2. For gameplay, AI or balance changes, also run `node tools/sim.js` and check that matches still finish with no errors.
3. For visual changes, open `index.html` (or use `tools/shot.js` / `tools/preview.js`) and confirm the change looks right.
4. Update `README.md` / `docs/` if controls, fighters, moves or developer tools changed.

## 5. Pull requests

- Once the user has approved the commit and push (rule 3), push the branch and open a pull request into `main` with `gh pr create`.
- The PR title follows the commit format: `<type>: <short summary>`.
- The PR description states **what** changed, **why**, and **how it was verified** (which commands were run and their result).
- **NEVER** merge the pull request yourself. The user reviews and merges.
- After the PR is opened, give the user its link.

## 6. Scope

- Do only what was asked. Note unrelated problems you find and tell the user; do not fix them on the same branch.
- Do not add build steps, frameworks or dependencies. The game is plain JavaScript and must keep working by opening `index.html`.

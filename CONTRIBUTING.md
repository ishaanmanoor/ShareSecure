# Contributing to ShareSecure

Bug reports and fixes are welcome. Report security problems by email, as [docs/SECURITY.md](docs/SECURITY.md) says.

## Setup

You need Node.js 22 or newer.

```sh
npm install
npm start           # self-hosted server at http://localhost:3000
npm run desktop     # the desktop app
npm test
```

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) first. The website (`functions/`) and the self-hosted server (`server/`)
are two backends for the same browser code in `public/`, so most API changes belong in both.

## Ground rules

- ShareSecure can't read people's files. Nothing may send a key, a passcode or an unencrypted file to a server.
- No analytics, ads, cookies or scripts from other sites.
- A new dependency needs a reason in the pull request.
- A change to encryption, sign-in, sharing or the MCP tools comes with a test.

## Branches and pull requests

Branch from the latest `main` as `type/short-name`, in lower case with hyphens:

| Type | For |
| --- | --- |
| `feature/` | Something new people can use |
| `fix/` | A bug |
| `docs/` | Docs only |
| `chore/` | Tooling, CI, dependencies, refactors nobody sees |

Open a pull request against `main` and fill in the template. The `test` check should pass. Only the owner can update
`main`, because pushing it deploys the website and the relay, so the owner merges.

## AI tools

AI coding tools are welcome. A person is responsible for every change and reads it before it is merged. When a tool
wrote most of a pull request, say so in one line of the description.

## Repository settings (owner)

The rules on `main`, `v*` tags and the `key-log-witness` branch are kept in [.github/rulesets/](.github/rulesets).
Change the file first, then apply it. `gh api repos/ishaanmanoor/ShareSecure/rulesets` lists the ids:

```sh
gh api -X PUT repos/ishaanmanoor/ShareSecure/rulesets/<id> --input .github/rulesets/main.json
```

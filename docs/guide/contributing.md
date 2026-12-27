# Contributing

avwx-ts is an npm workspaces monorepo: every package is in `packages/*`, and this
site is in `docs/`. The conventions are in
[AGENTS.md](https://github.com/jjwtay/avwx-ts/blob/main/AGENTS.md). In short: tests come
first, types are strict, `oxlint` has no warnings, and `oxfmt` formats.

## Commands

You need Node.js 24.

```sh
npm install
npm test            # behavior and types
npm run check       # generated code, formatting, lint, types, tests, build and this site
npm run check:live  # reads all current reports of the Aviation Weather Center
npm run docs:dev    # this site, on your computer
```

## Generated code

`npm run generate` writes everything in `packages/*/src/generated/` from the schemas, and it
is committed. Do not edit it. When the Aviation Weather Center sends something that its
schema does not have, add a correction in `scripts/generate/`, with the reason. The copies in
`schemas/` stay as published.

The schemas that state no terms, such as those of WMO, are not in the repository. The generator
downloads them the first time, and checks that they are the expected ones.

## Test files

Documents of the Aviation Weather Center are in the public domain, and can be added with their
source. Add those of others only when their license allows it.

## Releases

[Changesets](https://github.com/changesets/changesets) manages the versions. Describe a change
that users will notice with `npm run changeset`, and commit the file that it makes.

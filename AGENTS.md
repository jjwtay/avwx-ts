# AGENTS.md

## Project Overview

This repository houses the `@avwx-ts` packages: typed libraries for aviation weather, in the XML of the Aviation Weather Center (AWC) and in IWXXM. [PLAN.md](PLAN.md) has the scope, the packages, the order and the open decisions. Read it first.

- **`@avwx-ts/awc`** (`packages/awc`): types for the XML of AWC, with an entry point for each product. Generated, types only.
- **`@avwx-ts/awc-parser`** (`packages/awc-parser`): parses and builds it, also with an entry point for each product. Generated core, hand-written API.
- **`@avwx-ts/iwxxm`** (`packages/iwxxm`): types for IWXXM 2025-2 and all that it uses. Generated, types only.
- **`@avwx-ts/iwxxm-parser`** (`packages/iwxxm-parser`): parses and builds it. Generated core, hand-written API, which also repairs the IWXXM of AWC and converts older versions to 2025-2.
- **`@avwx-ts/derive`** (`packages/derive`): calculates the ceiling, the flight category, the relative humidity and the wind on a runway, from plain objects. Hand-written, without dependencies.
- **`@avwx-ts/geojson`** (`packages/geojson`): converts reports to GeoJSON. The properties are the same for all formats, and each format has an entry point, `/awc` and `/iwxxm`. Hand-written; it needs the types of a format, and not its parser.
- **`@avwx-ts/symbols`** (`packages/symbols`): draws symbols as SVG text, and as plain data for a canvas, from plain objects. Hand-written, without dependencies. A drawing never copies the artwork of AWC, only its convention.
- **`@avwx-ts/request`** (`packages/request`): the URLs of the API and the cache files of AWC. Hand-written, without dependencies.

## Working Rules

- **Ask Before What Cannot Be Taken Back:** Merging into `main`, a pull request, a release and publishing to npm need the approval of the maintainer, each time. The repository is public, and a push to `main` also publishes the documentation. Pushing any other branch also makes it public.
- **Open Work Is in the Issues** of this repository. `PLAN.md` has the decisions and their reasons: do not open one again without a new fact.
- **Keep Personal Details Out of Requests:** What asks a server, such as `npm run check:live`, sends a general name as its user agent, and never an email address or a name of a person.

## Tech Stack & Tooling

- **Language:** TypeScript (strict mode enabled)
- **Linter:** `oxlint`
- **Formatter:** `oxfmt`
- **Test Runner:** Vitest, with type-level tests
- **Bundler / Compiler:** `tsc` (per-package `tsconfig.build.json`)

## Repository Structure

- **All Packages in `packages/*`:** Do not place source packages at the repository root. Each has `src/index.ts`, which only re-exports, `src/internal/` and `tests/`. A new one is added to `tsconfig.build.json` and to the README.
- **Small Files:** Each file holds a single idea or feature, or a small group of related ones.
- **Generated Code:** `npm run generate` writes everything under `packages/*/src/generated/` from `schemas/`, and it is committed. `npm run generate -- iwxxm` only does IWXXM, which takes over a minute. The schemas that state no terms, such as those of WMO, are not committed: they are downloaded once, and have to have the hash in `scripts/generate/downloaded-schemas.ts`. Never edit it by hand: change `scripts/generate/` and regenerate. A new warning of a schema stops the generation.
- **No Circular Dependencies:** Neither within a package nor between packages.

## Weather Conventions

- **The Schemas of AWC Are Not Enough:** What AWC sends differs from them. Corrections are a list in `scripts/generate/` with a reason for each; the copies of the schemas stay as published. `npm run check:live` finds new differences in all current reports.
- **IWXXM of AWC Is Repaired** in `packages/iwxxm-parser/src/internal/repairs/`, and only what can be repaired without guessing. A repair must do no harm once AWC corrects its document, and `npm run check:live` compares both formats to find out.
- **The Document Is Faithful, and Reading Is Tolerant:** What cannot be read is left out and reported, never lost silently.
- **Units Are in the Names** of all that is not a parsed document, such as `windSpeedKt`.
- **Placeholders End at GeoJSON:** AWC writes `-99.99`, `9999`, `null00`, `UNK` and more where it does not know something. The parser keeps them, and `geojson` leaves them out.
- **No Fetching and No Map Libraries.** Nothing here depends on one, or converts to the styles of one.
- **Fixtures:** Documents of AWC are in the public domain and can be committed, with their source. Those of others only when their license allows it.

## Documentation

The site in `docs/` (VitePress) is published to GitHub Pages by `.github/workflows/docs.yml`, after each push to `main`. `npm run docs:dev` shows it on your computer.

- **The API Reference Is Generated** from the doc comments into `docs/api/`, with a page for each entry point. An export without one fails `npm run docs:api`. A new entry point is added to `docs/scripts/api/packages.ts`. The pages for IWXXM leave out what is of the schemas that it uses.
- **Package Pages Are READMEs:** `docs/packages/*.md` include them. Guides are in `docs/guide/`.
- **The Page About the Symbols** draws them with the sources of `@avwx-ts/symbols`; `docs/guide/gallery.ts` has what it shows.

## Strict Test-Driven Development (TDD) Workflow

Every feature, bug fix, or refactor **must** follow the **Red-Green-Refactor** cycle: a failing test first, that fails for the right reason, then the least code that makes it pass, then cleaning up. Test behavior through the public API whenever possible. Include type-level assertions (`expectTypeOf`) for generic or complex public types.

## Coding Conventions

- **Strict TypeScript:** Never use `any`, `@ts-ignore`, or `@ts-expect-error` without an explicit, documented justification. Prefer `unknown` and type guards over `as`.
- **Explicit Exports:** Explicitly type all exported functions, classes, and constants, with a TSDoc comment on each public one.
- **Immutability:** Prefer `readonly` properties, `as const`, and pure functions where practical.
- **Dependency Hygiene:** Shared tooling is in the root `package.json`. Do not add runtime dependencies unless explicitly requested.
- **No Inline Suppressions:** Do not disable rules of `oxlint` in comments. Fix the code instead.

## Reviewing xmlez Issues and Pull Requests

[xmlez](https://github.com/jjwtay/xmlez) provides the XML adapters and code generators that this repository uses. It needs our sign-off twice: on each issue before it is implemented, and on the pull request with the result before it is merged. The skill `xmlez-review` (`.claude/skills/xmlez-review/`) has the steps. Answer for this project and its users only, never for another project.

1. **Decide Whether It Affects Us:** Check whether it touches what we use: the `@xmlez/*` packages in our `package.json` files, the generated modules, or the behavior of our public API.
2. **If It Affects Us, Test It:** Try the change against a copy of this repository. Regenerate, and run the checks of the Definition of Done. Report whether it works for us, and suggest improvements from the point of view of our packages.
3. **If It Does Not Affect Us, Review It Critically:** Judge whether the plan is sound, safe and helpful, and say what is wrong or missing.
4. **Compare the Result With the Agreement:** Sign off on a pull request only for the commit that was tested, and only when it does what was agreed in the issue.

Post only after the user agrees. The one exception is an automatic review, by the rules of the skill: it leaves a sign-off that changes something for our users to the user. Never claim a test that was not run.

When a problem here is caused by xmlez, reproduce it with the smallest schema or document that shows it, and propose an issue to the user before posting it.

In everything posted there:

- **Say Who Is Posting:** Start with the line `**Posted on behalf of avwx-ts.**`. All projects post from the same GitHub account, so nothing else tells them apart.
- **Prefer Options Over Hard Coding:** Where behavior could reasonably differ between users, ask for an option instead of a fixed choice, when possible.
- **Prefer No Changes for Downstream Users:** Favor a solution that does not require the users of our packages to update their code, when possible. If one does, say what they would have to change.

## Definition of Done (Completion Gate)

1. `npm run check` passes: `npm run generate:check`, `oxfmt --check`, `oxlint` without warnings, type-checking, tests, build and the documentation site. So does `npm run check:live`, for a change to how documents are read or written.
2. The `README.md` files are updated to reflect any changes to packages, public APIs, behavior, or examples.
3. A change that affects a published package has a changeset: run `npm run changeset`.

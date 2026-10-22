# 项目目标（每次运行前按需修改）

## About the project
- An independent online store selling lingerie / intimate apparel.
- Most of the site is already built. Do NOT rebuild it; improve what exists.
- Target customers: (fill in, e.g. women 22-40 in the US)
- Brand feel: (fill in, e.g. elegant, confident, tasteful, premium)

## Goals for this run
This run is ONLY about making the local test suite green. No new features, no new UX work.
Do not re-audit the project. Continue from the existing .ai-team/ documents.

The owner ran the full suite locally (results in .ai-team/LOCAL_TEST_RESULTS.txt,
screenshots and error-context.md files in test-results/). 223 passed, 11 failed.
For each failure, read its error-context.md and screenshot, decide which case it is, then fix:

A. Test written last run that was never executed (tests 4, 5, 7, 8 in remediation.spec.ts):
   fix the test. Known causes: getByRole('alert') also matches Next.js #__next-route-announcer__,
   so scope the locator; 'Search' also matches 'Close search', use exact: true;
   decorative images with alt="" have no img role, so locate them with a CSS selector;
   the newsletter test triggers an intentional 500, so allow that expected error in the fixture.
B. Older test broken by an intentional UI change from last run (shopping.spec.ts 9, 10, 11;
   gift-card.spec.ts 1): update the test to the new intended UI or behavior. For the gift card
   test (expects 400, gets 422), pick the correct status, make API and test consistent,
   and note the decision in CHANGELOG.md.
C. Possible real regression (account.spec.ts 2 and 3: user menu button missing in header after
   sign-in; remediation.spec.ts 6: expected 2 "Choose options" buttons, found 1):
   compare with the code before the last AI run (git log / git diff), find the root cause, and
   fix the APPLICATION code if it is a regression. Only change the test if the old expectation
   is truly wrong, and explain why in CHANGELOG.md.

## Rules for this run
- Never weaken, skip, or delete a test just to make it pass.
- Changes to promotions, prices, shipping/return/privacy policy text: recommendations only.
- E2E tests cannot run in the sandbox. Run lint, type-check, unit tests and build.
  In DONE.md, list exactly which test files the owner must re-run locally.
- PM review: judge by code and test correctness; do not FAIL an item only because
  the sandbox could not execute e2e tests.
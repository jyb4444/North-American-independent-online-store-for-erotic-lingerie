# 项目目标（每次运行前按需修改）

## About the project
- An independent online store selling lingerie / intimate apparel.
- Most of the site is already built. Do NOT rebuild it; improve what exists.
- Target customers: (fill in, e.g. women 22-40 in the US)
- Brand feel: (fill in, e.g. elegant, confident, tasteful, premium)

## Goals for this run
Local suite: 233 passed, 1 failed (see .ai-team/LOCAL_TEST_RESULTS.txt and
test-results/e2e-remediation-search-siz-f8e01-backdrops-and-restore-focus-e2e-chrome/).
Fix only this: tests/e2e/remediation.spec.ts:25 — after closing Search by clicking the
backdrop at (4, 700), focus is not restored to the header Search button.
First check the screenshot and error-context.md: did the click actually hit the backdrop
and close the dialog? If the app fails to restore focus on backdrop close, fix the app.
If the click position misses the backdrop, fix the test to click the real backdrop.
Do not change anything else.

## Rules for this run
- Never weaken, skip, or delete a test just to make it pass.
- Changes to promotions, prices, shipping/return/privacy policy text: recommendations only.
- E2E tests cannot run in the sandbox. Run lint, type-check, unit tests and build.
  In DONE.md, list exactly which test files the owner must re-run locally.
- PM review: judge by code and test correctness; do not FAIL an item only because
  the sandbox could not execute e2e tests.
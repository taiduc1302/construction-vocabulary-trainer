import fs from 'node:fs';
import assert from 'node:assert/strict';

const deploy=fs.readFileSync(new URL('../.github/workflows/deploy-pages.yml',import.meta.url),'utf8');
const ai=fs.readFileSync(new URL('../AI_INSTRUCTIONS.md',import.meta.url),'utf8');

assert.match(deploy,/workflow_run:/,'Pages deploy must be triggered by the validation workflow, not by raw pushes');
assert.match(deploy,/permissions:[\s\S]*actions:\s*read/,'Pages deploy should have read-only Actions metadata access');
assert.match(deploy,/workflows:\s*\[["']Validate vocabulary["']\]/,'Pages deploy must wait for Validate vocabulary');
assert.match(deploy,/types:\s*\[completed\]/,'Pages deploy must run only after validation completes');
assert.match(deploy,/branches:\s*\[main\]/,'Pages deploy workflow_run must be scoped to main');
assert.doesNotMatch(deploy,/\n\s*push:/,'Pages deploy must not publish directly from push events');
assert.match(deploy,/workflow_run\.conclusion\s*==\s*['"]success['"]/,'Pages deploy job must require a successful validation result');
assert.match(deploy,/workflow_run\.head_sha\s*\|\|\s*github\.sha/,'Pages deploy must checkout the exact validated commit SHA');
assert.match(deploy,/github\.event_name\s*==\s*['"]workflow_dispatch['"][\s\S]*npm run validate/,'Manual Pages deploy must run the full validation gate');

assert.match(deploy,/workflow_run\.event\s*==\s*'push'/,'A pull request run, also from a branch named main in a fork, must never deploy');
assert.match(deploy,/workflow_run\.head_sha\s*==\s*github\.sha/,'A rerun for an older main commit must not replace a newer release');

// The browser suites run on every pull request, with the Playwright version of the lock file.
const validate=fs.readFileSync(new URL('../.github/workflows/validate.yml',import.meta.url),'utf8');
const browserJob=validate.slice(validate.indexOf('  browser_regression:'));
assert.match(validate,/\n  pull_request:\n/,'validation must run on pull requests');
assert.doesNotMatch(browserJob,/head_ref/,'the browser job must not depend on the branch name');
assert.match(browserJob,/if: github\.event_name != 'push'\n/,'the browser job runs for every pull request');
assert.match(browserJob,/run: npm ci\n/,'the browser job installs what package-lock.json says');
assert.doesNotMatch(browserJob,/playwright@/,'no second Playwright version in the workflow');
for(const suite of ['regression-browser','a11y-browser'])assert.ok(browserJob.includes(`node scripts/${suite}.mjs`),`browser job must run ${suite}`);

assert.match(ai,/atomic/i,'AI maintenance rules must explicitly require atomic vocabulary changes');
assert.match(ai,/partial/i,'AI maintenance rules must explicitly forbid partial main-branch states');

console.log('Delivery contract OK: only validated main commits deploy, manual deploys revalidate, and AI vocabulary changes are atomic.');

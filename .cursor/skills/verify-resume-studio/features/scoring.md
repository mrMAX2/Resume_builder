# Check the live ATS score

Read Live ATS score and expand Scoring breakdown or Match a job description.

## Sub-features

+- `score-update`
- `breakdown`
- `job-match`

## How to get to it (user POV)

Read Live ATS score and expand Scoring breakdown or Match a job description.

## Driving it with Playwright

Start from the running editor in a fresh browser context.

Open the app in a fresh browser context and confirm the blank draft has a score of 1. Fill Personal details with a name and email and check that the score increases. Paste AWS in Job description after adding AWS to the résumé and verify the breakdown records a match.

## Gotchas

The scoring estimate uses visible text. Hiding the only matching section removes the match.

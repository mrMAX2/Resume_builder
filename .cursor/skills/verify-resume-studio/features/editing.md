# Edit and preview a résumé

Expand any built-in section. The preview updates as you type.

## Sub-features

+- `edit-contact`
- `edit-summary`
- `edit-experience`
- `edit-education`
- `edit-skills`
- `edit-projects`

## How to get to it (user POV)

Expand any built-in section. The preview updates as you type.

## Driving it with Playwright

Start from the running editor in a fresh browser context.

In a fresh browser, select the Summary button and fill the Summary textbox. Assert that the preview contains the new text. Repeat with the remaining section labels. Reload and assert the text is still present.

## Gotchas

A fresh browser profile starts blank. Refreshing in the same profile restores its saved draft.

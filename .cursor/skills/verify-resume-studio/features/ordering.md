# Order and hide sections

Use the arrows and Hide controls beside each section title.

## Sub-features

+- `move-up`
- `move-down`
- `hide`
- `show`

## How to get to it (user POV)

Use the arrows and Hide controls beside each section title.

## Driving it with Playwright

Start from the running editor in a fresh browser context.

Click Move Summary up. Assert Summary is first in the section list and above Contact in the preview. Click Move Summary down and verify the previous order. Hide Summary, verify its preview disappears, then choose Show Summary to restore it.

## Gotchas

The first and last rows disable the arrow that would move beyond the list.

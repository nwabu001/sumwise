# Burn The Chat entry: Sumwise

## Key dates (checked on burnthechat.com, 13 Dec 2026)
- Entries close **Sunday 20 December 2026, 11:59 PM PT** = **Monday 21 December, 8:59 AM in Lagos**.
  Aim to submit by **Friday 19 December** so a rejected or reviewed entry still has time.
- Voting (Hottest Build, by upvotes) closes 21 December; winners 22 December.
- Changing the track, repo link or demo video after submitting needs a new post and another review.

## Entry form

**Name:** Sumwise

**One-line description:**
Ask a money question, get a working screen: affordability checks, loan comparisons, bill splits, budgets and debt plans that recalculate as you drag.

**Track:** Application

**Repo link:** https://codeberg.org/nwabu001/sumwise  (must be public before you submit)

**Try-it link (optional):** https://sumwise-165.pages.dev  (live model: Workers AI)

**Demo video:** about 1 minute, uploaded to YouTube or Loom (required)

**Longer description (if the form has room):**
Most AI money help is a paragraph of numbers you can't trust. Sumwise answers every money question with one live screen built from 22 OpenUI components. The model chooses the screen and fills in your numbers in OpenUI Lang; the screen does all the arithmetic in the browser with tested code, so totals are never hallucinated. Drag a slider and the verdict changes. Tap a follow-up and the next screen starts from the numbers you set. Pin a screen to your Board and it keeps your changes, so you come back next month and update it. Built for real life in Lagos, London or anywhere: any currency, runs live on Cloudflare Workers AI and also works with OpenUI Gateway, OpenAI or any OpenAI-compatible model.

## Public post (X or LinkedIn; it must be live, and tag @openuidev)

**X (under 280 characters):**
I built Sumwise for #BurnTheChat 🔥
Ask a money question, get a working screen, not a paragraph.
Can I afford it? Which loan is cheaper? Who owes what? Drag a slider, the answer updates.
Built on @openuidev
https://sumwise-165.pages.dev

**LinkedIn:**
Most AI money advice is a wall of text with numbers you can't check.

For OpenUI's Burn The Chat buildathon I built Sumwise: every money question gets a live screen instead of a paragraph.
• "Can I afford a ₦1.2m laptop?" → a verdict with sliders and a cash vs. instalments switch
• "Bank loan or dealer finance?" → the true cheapest, fees included
• "Split dinner" → tap who had what, copy the totals to the group chat
• Pasted transactions → where the money went

The model picks the screen; the screen does the maths, so the numbers are always right. Pin any screen to your board and come back to it.

Built with @OpenUI (OpenUI Lang + React renderer). Try it: https://sumwise-165.pages.dev  Code: https://codeberg.org/nwabu001/sumwise
#BurnTheChat #GenerativeUI

## Demo video script (about 60 seconds)

Record in the browser at 1400×900 on https://sumwise-165.pages.dev (live model). Clear the board first
(You → Clear my data). Keep the cursor slow.

| Time | On screen | Voice-over |
| --- | --- | --- |
| 0:00–0:06 | Home screen, cursor over the headline | "Ask an AI about money and you get a paragraph. Sumwise gives you a screen." |
| 0:06–0:18 | Type "Can I afford a ₦1.2m laptop? I take home ₦450k, spend ₦320k and have ₦600k saved." Press Enter; the screen streams in | "It streams as OpenUI Lang. The model picks the screen and fills in my numbers." |
| 0:18–0:27 | Drag Price down until the verdict turns amber, then switch to Instalments | "The maths runs in the browser, so the answer updates as I drag. No made-up totals." |
| 0:27–0:36 | Click "Compare two loans" starter; hover the "Cheapest overall" ribbon | "Every question gets the right tool. Here the lower monthly payment is actually the more expensive loan." |
| 0:36–0:46 | Click "Split a bill"; tap Tobi off the wine line; click "Copy summary" | "Split a bill by tapping who had what, and copy it to the group chat." |
| 0:46–0:54 | Click "Pin to board", open Board | "Pin any screen. It keeps my numbers, so I come back next month and update it." |
| 0:54–1:00 | Logo / wordmark | "Sumwise. Burn the chat. Built on OpenUI." |

## Checklist (yours, in order)
1. Done: repo on Codeberg, live site on Cloudflare Pages. Make the repo public before submitting.
2. Open burnthechat.com, join, and save the build with the form text above.
3. Record the ~1 minute video and upload it where the form asks.
4. Publish the post on X or LinkedIn tagging @openuidev with the project link.
5. Share the post so friends can upvote (Hottest Build is by upvotes).

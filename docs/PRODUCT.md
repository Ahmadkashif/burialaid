# Burialaid

**Buyer.** The owner or manager of an independent funeral home that serves families with little money. The arranger uses it, with the family beside them.

**Their job today.** A family can't pay. The arranger rings the county, the state, VA and Social Security, reads a different leaflet for each, and guesses at a price. Three things go wrong:
1. The bill goes a little over a limit and the state pays nothing.
2. Someone counts each fund in full, though one shrinks when another pays.
3. A deadline passes, or a form comes back.

**Promise.** Type the bill once. See what each fund will pay, what to change before anyone signs, and print the claims ready to sign.

**Better for one group.** Free guides list funds for families. Funeral home software writes contracts. Neither works out the money for one real bill. We do that for funeral homes with public-assistance cases, in five states, with the official rule beside each figure.

**Where.** VA and Social Security in every state. State burial aid in Wisconsin, Indiana, Colorado, Pennsylvania and Massachusetts. Elsewhere we show the federal part and say plainly that we don't cover the state.

## The journey

1. Try a sample family with no account, or sign up and name the funeral home.
2. Enter the funeral home's details once. They go on every form.
3. Start a family: name, state, date of death. Six short questions, each with "Not sure".
4. Enter the bill line by line, and what has been paid.
5. The plan: what each fund pays and why, what is left to find, and **the edge**: the size of bill where the state's money stops.
6. Change a line and see it move. Take the advice or not.
7. Fill in the form details. Print the forms and the family's page.
8. Track each claim: sent, paid, turned down. The plan recounts after each answer.
9. Send the family a private link in plain words: what happens next, what to bring, who to call.

## Acceptance criteria

1. A new user goes from sign-up to a printed claim for a real bill without help, on a laptop and on a 360 px phone.
2. The engine gives the agency's own answer on every worked example in the Wisconsin and Indiana manuals.
3. For each covered state, one cent over the limit changes the plan, and the advice names the amount to take off and what it brings back.
4. In Pennsylvania, VA and Social Security money reduce the state's payment, and the plan recounts when VA says no.
5. Every figure and refusal shows its official source, with the date we read it.
6. A state we don't cover gets the federal funds and a plain "we don't cover this state".
7. The Wisconsin F-10141 and VA 21P-530EZ come out filled in. For funds whose blank form we can't get, a claim sheet has every answer the rules ask for (in the form's order for Massachusetts, the one form we could read). Signature lines are always left empty.
8. Every deadline is on the case and on the list of families, nearest first.
9. Everything can be corrected or undone, and the history shows who changed what.
10. One funeral home can never see another's families. Tests try every address.
11. The family's link shows only what that family needs, never a Social Security number, and can be switched off.
12. Every page passes axe (WCAG 2.1 AA) and works by keyboard.

## Not in version one

- State aid outside the five states, and county funds inside them.
- Sending claims for the user. They print, sign and send.
- FEMA disaster funeral help, crime victim funds, tribal and union funds. The help page says to ask.
- Links to other funeral home software. Lines can be pasted from a spreadsheet.
- Legal or benefits advice. The agency decides.

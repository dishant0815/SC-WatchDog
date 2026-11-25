# Roadmap

Each item names the user problem it solves. The user is a procurement or supply-chain manager watching a supplier portfolio. "Now" is being worked on, "Next" is committed and ordered, "Later" is planned but not scheduled. Shipped work moves to [CHANGELOG.md](./CHANGELOG.md).

## Now

- **README screenshot + CI on every push.** *Problem:* a reviewer can't see the dashboard without clicking through, and nothing stops a matching regression from shipping. Add a screenshot of a mock scan and a GitHub Actions workflow running lint, build and tests.

## Next

1. **Severity tiers from exposure.** *Problem:* every alert is "HIGH", so a $35K protest and a $3.8M earthquake look equally urgent. Tier alerts by `cost_estimate_usd`.
2. **Suppliers in `data/suppliers.json`.** *Problem:* changing the portfolio means editing TypeScript; a non-engineer can't do it.
3. **Filter / sort / search alerts.** *Problem:* on a busy news day the manager has to scan every card to find the largest exposure.
4. **Cache NewsAPI results.** *Problem:* each scan makes 5 parallel calls, so repeat scans burn the free-tier quota for no new information.

## Later

- **Sourced disruption-day and revenue estimates.** *Problem:* today's numbers are illustrative; a manager can't defend them in a meeting.
- **LLM headline classification behind the keyword rules.** *Problem:* keyword matching misses headlines like "monsoon devastates Chennai" and can't judge whether an event actually touches the supplier.
- **Supplier management UI + saved portfolios (accounts, database).** *Problem:* the tool only works for the one hard-coded portfolio.
- **Alert history and notifications (email / Slack).** *Problem:* a manager has to remember to press Scan; disruptions should come to them.
- **Map view with active-threat overlay.** *Problem:* geographic concentration risk is invisible in a list.
- **Modeling depth:** exposure ranges instead of point estimates, inventory-buffer awareness, supplier dependency graph, recovery curves. *Problem:* a supplier with 30 days of buffer is not as exposed as one with 5.
- **Export (CSV / PDF).** *Problem:* findings have to be retyped into the procurement report.

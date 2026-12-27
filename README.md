# ECO

Source snapshot from ChatGPT Sites version 3, commit f6b660d0cd657f630fce6087864aa250efd59ee2.

Use Node.js 22 or newer. For a test build, run these commands from the repository root in a fresh checkout.

    node -e "require('node:fs').writeFileSync('worker/owner.sha256', '0'.repeat(64), {flag:'wx'})"
    node scripts/build.mjs
    node --input-type=module --check < dist/server/index.js

The placeholder disables normal owner matching. For production, keep the original private owner file and Sites hosting configuration in the Sites checkout. The worker expects trusted Sites identity headers and a D1 database bound as DB. The schema is in drizzle. Never expose the worker directly with client-controlled identity headers.

Branch from develop for each feature and open a pull request back to develop. Review releases into main. GitHub changes do not deploy to Sites automatically. Before releasing, reconcile any newer Sites edits, rebuild in the Sites checkout and review the preview with the owner.

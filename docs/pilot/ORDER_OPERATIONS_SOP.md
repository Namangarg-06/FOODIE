# SOP — Daily Order Operations & Escalation

> **Scope:** Live monitoring inside `Admin → Pilot Ops → Ops Alerts` and `/tracking`.

## Automated Alert Thresholds (`POST /v1/pilot/alerts/scan`)
| Alert Type | Trigger Condition | Severity | Immediate Action |
| :--- | :--- | :--- | :--- |
| **`RESTAURANT_NO_ACCEPT`** | `PLACED` > **5 min** | HIGH | Call restaurant manager; if unreachable in 3 min, cancel & trigger full refund |
| **`PREP_DELAYED`** | `PREPARING` > **30 min** | MEDIUM | Confirm revised ETA with kitchen; notify customer proactively |
| **`RIDER_UNASSIGNED`** | `SEARCHING_RIDER` > **5 min** | CRITICAL | Contact nearest online approved rider or assign backup pilot rider |
| **`PICKUP_DELAYED`** | `ASSIGNED` > **20 min** without pickup | HIGH | Call rider to check traffic/issue; reassign if stalled |
| **`DELIVERY_DELAYED`** | `PICKED_UP/OUT_FOR_DELIVERY` > **45 min** from placement | HIGH | Verify live tracking; call rider & update customer |
| **`FAILED_DELIVERY`** | Status `FAILED_DELIVERY` | CRITICAL | Confirm contact attempt logs; escalate to support/refund review |

## Escalation Matrix
- **Level 1 (Ops Coordinator):** Resolves acceptance, prep, and dispatch delays directly within 5 minutes.
- **Level 2 (Pilot Lead):** Handles multi-order zone congestion, temporarily disables zone if rider shortage persists, approves goodwill credit if needed.
- **Level 3 (Founder / Grievance Officer):** Handles food-safety hazards, accidents, police/legal matters, or regulatory complaints.

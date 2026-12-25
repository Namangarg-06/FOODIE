# BiteRoute — Referral & Loyalty Growth Plan

> **Architecture Reuse:** Uses existing `referral_codes`, `referrals`, `reward_wallets`, and `reward_transactions` (`LoyaltyService`). **All rewards are non-cashable promotional credits — never withdrawable cash or fake referral activity.**

## 1. Configurable Campaign Designs
| Campaign Type | Trigger (Verified Only) | Example Reward Config *(Adjust per Budget)* | Anti-Abuse Gate |
| :--- | :--- | :--- | :--- |
| **Invite a Friend (On-Demand)** | Friend completes 1st delivered order ≥ ₹199 | ₹30 referrer + ₹30 referee credit | Self-referral blocked; unique `refereeUserId` |
| **Repeat-Order Milestone** | Customer completes 5 delivered orders in 30d | ₹50 non-cashable credit (expiry 30d) | Idempotent ledger key |
| **Subscription Referral** | Friend activates verified paid weekly/monthly plan | ₹75 referrer + ₹50 referee credit | Razorpay payment verification gate |
| **Restaurant Referral** | Existing partner refers verified new kitchen | Manual fee waiver (1st month partial) | Admin verification required |
| **Festival Campaign** | Opted-in limited window (Diwali/Holi/New Year) | Time-bound coupon + cap | Paid campaign admin approval gate |

## 2. Campaign Cost vs Expected Contribution Check (Rule of Thumb)
- Never issue total referral rewards exceeding **50–70% of expected 30-day contribution margin** per acquired customer.
- Example: If steady-state contribution is **₹27/order** and an average retained customer places **4 orders** in 30 days (**₹108 contribution**), a combined **₹60** referral reward (**₹30 + ₹30**) leaves **+₹48 net margin** in Month 1! *(Illustrative assumption only — re-verify monthly with real cohort data!)*

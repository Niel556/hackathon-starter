# SPEC — Settle

> Working title. Swappable until day 2.

## Problem

A utility bill arrives and the number is different from last month, and nobody
explains why. People pay it, resent it, and have no idea whether they can
afford the next one. The anxiety is not "I can't read the bill" — it's **"I don't
know what changed, and I don't know if I'll have the money when it's due."**

## Who

One specific person: a household where the bill is a monthly surprise — a
salaried earner paying rent and utilities, who keeps the bill in a drawer and
finds out the amount when it's already late.

## The 15-second pitch

> Photograph your utility bill. It tells you what you owe, in plain language,
> what made the number go up — and how much to put aside each week so the due
> date stops being a surprise.

## Demo path (the only thing that must work)

1. Show a stack of three real bills.
2. Upload the newest one → within ~6 s a card appears: provider, amount due,
   due date, and **three plain-language lines** about what is in it.
3. Tap **"Why did it go up?"** → units vs. rate/slab vs. taxes vs. arrears.
4. Upload last month's bill → the same card now shows a **comparison**:
   "+18% units, but most of the increase is the slab change, not your usage."
5. Budget view: total due this month, and **"set aside X per week"** with a
   progress ring against today's date.
6. (Optional, high risk) upload a bill the judge hands us, live.

**Step 4 is the product.** Step 2 alone is an OCR demo; step 4 is the reason to
open the app next month.

## Scope

**Must work**
- Upload an image, extract structured fields, validate, show a simplified card
- Side-by-side: original image + parsed fields, with low-confidence fields
  visibly flagged
- Comparison between two bills for the same provider
- Weekly set-aside amount derived from the due date

**Should work**
- Due-date reminders (calendar export is enough — no push notifications)
- Multi-bill monthly total across providers
- Plain-language explanation of each charge line

**Explicitly out of scope — say no now**
- Income/expense tracking, category budgets, "Mint but simpler"
- Bank integration, payment processing, autopay
- Multi-user accounts, sharing, households
- Anything requiring a login on day 1

> **The cut that matters:** this is *not* a budgeting app. It does one narrow
> budgeting job — **forecasting this bill and provisioning for it**. If a feature
> needs you to enter income, it is out.

## Data model

```sql
-- one row per uploaded bill
create table bills (
  id                  bigint generated always as identity primary key,
  provider            text not null,
  currency            text not null default 'PKR',
  bill_number         text,
  issue_date          date,
  due_date            date,
  period_start        date,
  period_end          date,
  amount_due          numeric(12,2) not null,
  units_consumed      numeric(12,2),
  unit_rate           numeric(12,4),
  fixed_charges       numeric(12,2),
  taxes               numeric(12,2),
  arrears             numeric(12,2),
  confidence          numeric(3,2),          -- 0.00–1.00 from extraction
  needs_review        boolean not null default false,
  image_url           text,
  raw_extraction      jsonb,                 -- always keep the model's output
  created_at          timestamptz not null default now()
);

-- one row per printed charge line, so "why did it go up" is arithmetic, not a guess
create table bill_lines (
  id         bigint generated always as identity primary key,
  bill_id    bigint not null references bills(id) on delete cascade,
  label      text not null,
  amount     numeric(12,2) not null,
  category   text not null        -- usage | rate | tax | fee | arrears | other
);

create index bills_provider_period_idx on bills (provider, period_end desc);
```

## Extraction contract

The model must return this shape, enforced by Zod. Anything that fails
validation is retried once, then stored as `needs_review` with the raw output —
**never** invented numbers.

```ts
type Extraction = {
  provider: string;
  currency: string;
  amount_due: number;
  due_date: string | null;      // ISO date, null if genuinely absent
  period_start: string | null;
  period_end: string | null;
  units_consumed: number | null;
  unit_rate: number | null;
  fixed_charges: number | null;
  taxes: number | null;
  arrears: number | null;
  lines: { label: string; amount: number; category:
    "usage" | "rate" | "tax" | "fee" | "arrears" | "other" }[];
  confidence: number;           // model's self-report, 0–1
};
```

Rule: every nullable field is nullable **on purpose**. A missing due date shown
as "—" is honest; a guessed due date is a bug that loses the demo.

## Risks

| Risk | When it bites | Mitigation |
|---|---|---|
| Vision model misreads a local bill format | first real upload | 3 prepared bills, tested on day 2; parse lines independently |
| Scope creep into budgeting | day 3 | the cut above; no income field exists in the schema |
| Live upload fails on venue Wi-Fi | on stage | prepared images cached locally; never depend on live upload |
| Numbers don't reconcile | "why up" step | validate `sum(lines) ≈ amount_due`; show "—" when they don't |
| Cost | many re-runs | one image per bill, low-res preview, cache by image hash |

## Done

- [ ] Deployed URL works on a phone over mobile data
- [ ] 3 bills uploaded, correct fields, comparison renders
- [ ] README with before/after screenshot
- [ ] 3-minute demo recorded, rehearsed 5×

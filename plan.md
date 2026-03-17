# PH-Hub — Master Product Plan
**People Hearing | Web Application Hub**
_Last updated: 2026-03-17 | Status: Pre-Production Planning — Dashboard scope defined from MVP reference screenshots_

---

## Overview

PH-Hub is an internal + patient-facing web application hub for People Hearing, a hearing clinic. It centralizes data from multiple sources, automates patient outreach and marketing, empowers HCCs (Hearing Care Consultants) with a call intelligence dashboard, and provides patients with a branded self-service portal and community.

---

## Core Integrations

| System | Role |
|---|---|
| **Amazon S3** | Nightly Blueprint datafeed destination — PH-Hub reads from here for all dashboard data |
| **Blueprint** | Practice management — pushes nightly data export to S3 (not directly API-queried for dashboards) |
| **Email (SendGrid / AWS SES)** | Transactional and marketing email |

---

## Modules

---

### Module 1: Data Dashboard (S3 Datafeed — Blueprint Nightly Push)

**Audience:** Clinic directors, managers, admin staff, HCCs

**Purpose:** Full analytics hub mirroring the MVP (myVitals Pro) dashboard structure. Blueprint pushes a nightly data export to an S3 bucket. PH-Hub reads and parses that file each morning to power all dashboard views.

#### Data Pipeline:
```
Blueprint (practice management)
   ↓ nightly export (scheduled job)
Amazon S3 bucket (raw data file)
   ↓ PH-Hub ingestion job (runs at ~6am)
PostgreSQL (processed, queryable tables)
   ↓
Dashboard API endpoints
   ↓
PH-Hub frontend (charts, KPIs, tables)
```

#### Global Filters (available on all pages):
- **Provider** — filter by audiologist/HCC
- **Clinic** — filter by location
- **Company** — all or individual entity
- **Data Through** label — shows date of last S3 sync

---

#### Dashboard Page 1: Home

**Purpose:** Revenue snapshot and forecasting at a glance.

**Left panel filters:** Metric (Revenue / Payments / Units / HA Rev / Non-HA Rev), Context (Same Period LY / Smart Goal), Calculation (Total / Per Day)

**KPI cards (top row):**
| Card | Metric |
|---|---|
| Yesterday | Revenue yesterday vs prior day |
| This Week | Revenue this week vs prior week |
| Month-to-Date | Revenue MTD vs same period last year + % change |
| Quarter-to-Date | Revenue QTD vs same period last year + % change |
| Year-to-Date | Revenue YTD vs same period last year + % change |

**Charts:**
- **Revenue by Month — Previous 6 Months** — grouped bar chart (current year bar + prior year bar), scrollable to view more history
- **Monthly Revenue Forecast** — line chart: actual-to-date vs projected to month end, prior year reference line, forecast value displayed
- **90-Day Trend** — three gauge/speedometer widgets: Revenue, Units, Opportunities — each showing 90-day total and % change vs prior 90 days
- **Annual Revenue Forecast** — line chart: actual YTD vs projected to year end, prior year reference line

---

#### Dashboard Page 2: Patient Flow

**Purpose:** Appointment pipeline, scheduling efficiency, and daily opportunity tracking.

**Left panel filters:** Period (This/Last + Day/Week/Month/Quarter/Year), Clinic, Provider, Appt Type, Referral Source

**Sections:**
- **Sales Opps by Appt Type** — horizontal bar chart ranked by volume:
  - Hearing Test – New
  - Hearing Test – HA (Hearing Aid)
  - Hearing Test – ENT
  - Hearing Test – Out of Warranty
  - Consultation
  - Hearing Screening
  - Switchable views: Sales Opps / New Pt Appts / Total Appts / Clinical Hours, grouped by Clinic / Provider / Company

- **Monthly Schedule Calendar** — calendar grid showing per-day opportunity count, color-coded by volume (green = low, red = high), with week totals; tabs for Current / Last / Next Month

- **Schedule Summary** (right panel):
  | Metric | Description |
  |---|---|
  | Utilization Rate | Booked ÷ Capacity |
  | Total Appts | Total scheduled appointments |
  | Pipeline Appts | Future booked appointments |
  | Unit Projection | Projected hearing aid units |
  | Booked / Capacity | Raw numbers |
  | New Pts / Existing Pts | Breakdown |
  | Future / Open pipeline | Sub-counts |

- **Current Sales Pipeline** — three gauge widgets:
  - Pipeline (total active)
  - Future Opps (scheduled future)
  - Open Opps (not yet scheduled)
  - Each with baseline comparison and T-30 comparison

---

#### Dashboard Page 3: KPI Center

**Purpose:** Deep-dive KPI analysis across 6 tab categories. All tabs share the same left panel filters (Clinic, Provider, Calculation, Period) and context toggle (Same Period LY / Smart Goal).

**Period options:** YTD, QTD, MTD, Last Year, Last Quarter, Last Month, Last 6 Months, Last 12 Months, Rolling 90/12/24 Months, Last 3/5 Years, Custom

**Tab: Flash**
| KPI | Definition |
|---|---|
| Revenue | Total collected revenue |
| Payments | Total payments received |
| PP Units | Private pay hearing aid units sold |
| PP + TPA Units | Private pay + third-party administrator units |
| HA Rev | Hearing aid revenue |
| Non-HA Rev | Non-hearing-aid revenue |
| Opportunities | Total sales opportunities |
| ASP | Average selling price |
| New Pt Appts | New patient appointments |
| Rev / Hour | Revenue per clinical hour |

**Tab: Sales**
| KPI | Definition |
|---|---|
| New Pt Revenue | Revenue from new patients |
| New Pt % of Revenue | New patient share of total revenue |
| New Pt Units | Units sold to new patients |
| New Pt ASP | Average selling price — new patients |
| First Time Purchase Units | First-ever device purchases |
| Ex Pt Revenue | Revenue from existing patients |
| Existing Pt % of Revenue | Existing patient share |
| Ex Pt Units | Units sold to existing patients |
| Ex Pt ASP | Average selling price — existing patients |
| Upgrade Units | Units sold as upgrades |

**Tab: Funnel**
| KPI | Definition |
|---|---|
| Opportunities | Total opps in period |
| Conversions | Opps that converted to sale |
| Open Opps | Unconverted, still active |
| Missed Opps | Unconverted, no future appointment |
| Conversion % | Conversions ÷ Opportunities |
| Rolling Conversions | Rolling 12-month conversions |
| Rolling Conversion % | Rolling 12-month rate |
| PP Conversions | Private pay conversions |
| TPA Conversions | Third-party administrator conversions |
| PP Conversions % of Total | PP share of all conversions |
Segmented by: Total / New Pts / Existing Pts

**Tab: Effectiveness**
| KPI | Definition |
|---|---|
| Conversion % | |
| Rolling Conversion % | |
| Rev / Hr | Revenue per clinical hour |
| Payments / Hr | Payments per clinical hour |
| PP Units / Hr | Private pay units per hour |
| Return Rate | Devices returned ÷ sold |
| Refund Rate | Refunds issued |
| Upgrade Interval | Avg years between upgrades |
| Collection % | Payments ÷ Revenue |
| Binaural Rate | % of sales that are bilateral (both ears) |

**Tab: Managed Care (TPA)**
| KPI | Definition |
|---|---|
| TPA Units | Third-party administrator units |
| TPA Revenue | TPA revenue |
| PP + TPA Units | Combined units |
| Avg TPA Fee | Average TPA reimbursement |
| TPA % of Units | TPA share of total units |
| TPA % of Revenue | TPA share of revenue |
| TPA Patient Attrition | TPA patients lost |
| TPA → PP Conversions | TPA patients who converted to private pay |
| Ex Pt TPA Units | Existing patient TPA units |
| New Pt TPA Units | New patient TPA units |

**Tab: Patient Flow**
| KPI | Definition |
|---|---|
| Patients Seen | Total patients seen |
| Completed Appts | Appointments completed |
| Clinical Hours | Total hours of clinical time |
| FTE Status | Full-time equivalent utilization |
| New Pt Opps | New patient opportunities |
| New Pts Scheduled | New patients with future bookings |
| New Pt Appts | New patient appointments completed |
| Booking Delay | Avg days from referral to appointment |
| Booking Delay – New Pt Opps | Delay for new patient opps specifically |
| Ex Pt Opps | Existing patient opportunities |

All tabs share the bottom section:
- **Revenue & Units by Month** — dual-axis chart (bar = revenue, line = units), switchable by Day/Week/Month/Quarter/Year
- **Revenue by Clinic** — horizontal bar chart ranked by revenue, switchable to Provider or Company view

---

#### Dashboard Page 4: Goals

**Purpose:** Track actual performance vs manually set targets per provider/clinic. Goals are not in Blueprint — entered directly in PH-Hub by managers, with an optional weekly email push to update them without logging in.

**Goal entry methods:**
1. **In-app:** Manager logs in → edits goal values inline per provider/clinic/period
2. **Email push:** Manager sends a structured email to a dedicated PH-Hub address (e.g. `goals@hub.peoplehearing.com`) — system parses it and updates goals automatically

**Email push format:**
- Email must come from a `@peoplehearing.com` address (sender verification)
- Subject line: `GOALS [Week/Month] [YYYY-MM-DD]` (e.g. `GOALS Week 2026-03-17`)
- Body: CSV or simple key:value lines per provider or clinic (e.g. `Birchmount HA Units: 12`, `Dr. Smith Revenue: 45000`)
- PH-Hub parses the email, maps values to the goals table, and sends a confirmation reply with a diff of what changed

**Goal dimensions:**
- Revenue (HA + Non-HA)
- HA Units
- New Patients Scheduled
- Conversions
- Per: provider, clinic, company-wide

**Dashboard display:**
- Actual vs Goal — progress bars or gauge per metric
- Variance — absolute + % above/below
- Period selector: Week / Month / Quarter / Year
- Provider and clinic filter
- Last updated timestamp + "Updated via email" / "Updated in-app" indicator

---

#### Dashboard Page 5: Hearing Aids

**Purpose:** Hearing aid sales analysis by manufacturer, model, and technology level.

**Top filters:** ASP Range slider ($0–$10,000), Model, Clinic, Provider, Company
**Left panel filters:** Manufacturer, Technology Level, Period

**Charts:**
- **Units by Manufacturer** — pie chart with % labels (Unitron, Phonak, Signia, Oticon, Resound, Widex)
- **Units by Model** — horizontal ranked bar chart (e.g., Phonak 90, Unitron 3, Unitron 9…), switchable to Cleaned / Original model names, Pricing Analysis view
- **Units by Technology Level** — pie chart (Premium, Entry, Advanced, Basic, CROS)
- **HA Sales KPIs** — 6 metric cards:
  | KPI | Definition |
  |---|---|
  | Net Units | Units sold minus returns |
  | Return Rate | Returns ÷ gross units |
  | Monthly Units | Units sold this month |
  | ASP | Average selling price |
  | MVP ASP | Benchmark ASP comparison |
  | *(6th card TBD)* | |
  Plus COGS Analysis view

---

#### Dashboard Page 6: Marketing & Referrals

**Purpose:** Unified referral source performance, referring physician tracking, ENT-specific pipeline, and weekly lead intake tracking. MD Referrals is a referral source category — all referral intelligence lives here.

**Top filters:** Clinic, Provider, Company, Period

**Four tabs (A–D):**

---

**Tab A — Weekly Referral Report**

Answers: how many leads came in this week by channel, how many were scheduled, and are we on track vs goal?

**Update cadence:** Weekly (staff enter new leads manually each week; scheduled/created data pulls from S3 nightly)

**Date range selector:** Week picker (Mon–Sun), defaulting to current week. Shows selected week range in header (e.g. "05/03/2026 – 11/03/2026").

**Channel rows (manually configured, editable in Admin Panel):**
| Channel |
|---|
| Physician Referral |
| Patient Referral |
| Staff Referral |
| Digital Marketing |
| Outreach & Event |
| Signage & Walk-in |
| EarWorks |
| *(additional channels can be added)* |
| **Totals** |
| **GOAL** |
| **VARIANCE** |

**Columns per row:**

| Column | Source | Notes |
|---|---|---|
| New Leads | **Manual entry** | Staff enter weekly per channel — not in S3 |
| New Patient Created | S3 (ClientDemographics) | New patients added to Blueprint this week |
| Lead Follow Up Rate | Calculated | Followed-up leads ÷ New Leads |
| New Patients Scheduled | S3 (Events) | New patient appointments booked this week |
| Actual Booking % | Calculated | New Patients Scheduled ÷ New Leads |
| *Per-clinic columns* | S3 (Events / ClientDemographics) | One column per clinic location (9 locations) |
| *Accumulated per clinic* | Calculated | Running total since period start |
| New Leads Accumulated | Manual input running total | |
| Created Accumulated | S3 running total | |
| Scheduled Accumulated | S3 running total | |

**GOAL row:**
- Editable targets per column (staff or manager sets weekly goals)
- Stored in PH-Hub database — not from S3
- Editable inline or via a "Edit Goals" modal

**VARIANCE row:**
- Actual − Goal, with up/down arrow indicator (green = positive, red = negative)
- Calculated automatically

**Notes field:**
- Free-text footnote row at bottom (e.g. "*Lead Sources: 44_21 Call + 23 Forms // 12(ON) + 32(AB)…"*)
- Manually entered by staff, stored per week

**Data entry flow:**
- Staff open this tab at the start or end of each week
- Enter New Leads count per channel (all other columns auto-populate from S3)
- Save — data is locked for that week (editable by Admin)

---

**Tab B — Referral Sources (Revenue View)**

Answers: which channels are driving revenue and new patients over time?

**Left panel:** Metric (Revenue / Units / New Pts Scheduled / Opportunities / Conversions), Period

**Charts:**
- **Revenue by Referral Source** — horizontal ranked bar chart:
  - Physician Referral (all MDs), Patient Referral, Staff Referral, Digital Marketing, Outreach & Event, Signage & Walk-in, EarWorks, Other
  - Switchable metric (revenue / units / opps / conversions)
- **Pipeline by Patient Category** — breakdown by patient type (New, Existing, TNT, etc.)
- **Revenue/metric over time** — scrollable trend chart

- **Database Analyzer** — 6 metric cards:
  | Metric | Definition |
  |---|---|
  | Active PP Pts | Active private-pay patients |
  | 4+ Pts | Patients with 4+ devices in history |
  | 3+ Pts | Patients with 3+ devices |
  | TNT Pts | Tested-not-treated patients |
  | Opportunity Base | Total actionable opportunity patients |
  | T12 Upgrade % | % of T12 patients due for upgrade |

---

**Tab C — MD Referrals**

Answers: which referring physicians are sending the most valuable patients?

**Additional filters:** Referring Physician, Referral Tiers, Patient Search

**Summary KPI bar:**
| Metric | |
|---|---|
| Total MD Referrals | Count |
| Booked | Count + % Booked |
| Units Sold | |
| Opportunities | |
| HA Demos | |
| HA Revenue | |
| HA Rev / Referral | Average |
| HA Candidacy % | |

**Referral Table:**
- Rows: Referring Physician (last, first)
- Columns: Monthly breakdown + Total
- Metric switchable: Referrals / Booked / Units / Revenue / Opportunities / Conversions
- View: Detailed / Simplified
- View By: Month / Quarter / Year
- Expandable rows per physician
- Notes field per physician row (manual — HubSpot integration deferred)

---

**Tab D — ENT**

Answers: how is the ENT referral channel performing end-to-end?

ENT is a subset of MD Referrals where `referrer_type = 'ENT'` or `referral_source` matches ENT physician list. ENT appointments are Events where `event_type` contains `'ENT'` (e.g. `Hearing Test - ENT`).

**Additional filters:** ENT Physician, Clinic, Provider, Period

**Summary KPI bar:**
| Metric | Definition |
|---|---|
| ENT Referrals | Patients referred by ENT physicians |
| ENT Appointments | Events with `event_type = 'Hearing Test - ENT'` |
| Booked % | ENT referrals → booked appointment |
| Conversion % | ENT appointments → HA sale |
| HA Revenue | Revenue from ENT-sourced patients |
| Avg HA Rev / ENT Pt | HA revenue ÷ ENT referral count |

**Charts:**
- **ENT Referrals by Physician** — ranked bar chart (referral count per ENT doctor)
- **ENT Funnel** — Referred → Booked → Tested → Sold, with drop-off %
- **ENT Revenue Trend** — monthly HA revenue from ENT channel
- **ENT Appointment Volume** — monthly `Hearing Test - ENT` appointment count

**ENT Physician Table:**
- Rows: ENT physician name
- Columns: Referrals, Booked, Tested, Units Sold, HA Revenue, Conversion %
- Notes field per row (manual — HubSpot integration deferred)

---

#### Dashboard Page 7: Monthly Recap

**Purpose:** Automated monthly narrative and funnel summary.

**Filters:** Month, Provider, Clinic, Company
**Context:** Same Period LY / T12 Baseline

**Sections:**
- **Insights** — AI-generated or pre-built narrative summary of month performance
- **Funnel chart** — Opps → Missed → Conversions with counts and percentages, segmented New vs Existing

---

#### Dashboard Page 8: Patient Recall Report

**Purpose:** Analyze recall campaign activity and outcomes — how many patients were recalled, how many booked, how many showed up, and what revenue was generated by recall type.

**Filters (top bar):**
- Date Range (custom or preset: MTD, Last 30 Days, QTD, YTD, Custom)
- Clinic
- Provider
- Recall Type

---

**Section A — Recall Summary KPIs**

| KPI | Definition |
|---|---|
| Total Recalled | Total recall attempts (calls, SMS, emails) in period |
| Appointments Booked | Patients who booked after recall contact |
| Booking Rate % | Booked ÷ Total Recalled |
| Appointments Completed | Patients who actually showed up |
| Show Rate % | Completed ÷ Booked |
| Open Recall (No Booking) | Recalled but no appointment yet |
| Cancelled / No-Show | Booked but did not attend |

---

**Section B — Recall by Appointment Type**

Breakdown of booked appointments by the specific hearing test recall type:

| Recall Appointment Type | Booked | Completed | Show Rate | HA Sales | Non-HA Sales | Total Revenue |
|---|---|---|---|---|---|---|
| Hearing Retest TnT | | | | | | |
| Hearing Test – 3rd Party Recall | | | | | | |
| Hearing Test – Out of Warranty | | | | | | |
| Annual Check Up & Test | | | | | | |
| **Total** | | | | | | |

Displayed as both a data table and a grouped bar chart (Booked vs Completed per type).

---

**Section C — Sales Generated by Recall Type**

Two sub-views toggled side by side:

**HA Sales (Hearing Aid Sales):**
| Recall Type | Units Sold | Revenue | ASP | % of Total HA Revenue |
|---|---|---|---|---|
| Hearing Retest TnT | | | | |
| Hearing Test – 3rd Party Recall | | | | |
| Hearing Test – Out of Warranty | | | | |
| Annual Check Up & Test | | | | |
| Total | | | | |

**Non-HA Sales:**
| Recall Type | Revenue | % of Total Non-HA Revenue |
|---|---|---|
| Hearing Retest TnT | | |
| Hearing Test – 3rd Party Recall | | |
| Hearing Test – Out of Warranty | | |
| Annual Check Up & Test | | |
| Total | | |

Visualized as stacked bar chart — HA Sales vs Non-HA Sales per recall type.

---

**Section D — Recall Trend Over Time**

Line chart showing over the selected date range:
- Recalls sent per week/month
- Bookings per week/month
- Booking rate % trend

Allows spotting seasonal patterns or drops in recall effectiveness.

---

**Section E — Recall Outcome by Clinic / Provider**

Table showing recall performance broken down by clinic and provider:
| Clinic / Provider | Recalled | Booked | Booking % | Completed | Show % | Revenue |
|---|---|---|---|---|---|---|
Sortable columns, expandable by provider within each clinic.

---

#### Dashboard Page 9: Patient Referral Tracker

**Purpose:** Track patient-to-patient referrals — which existing patients referred new patients, who has been called to say thank you, and who has received a gift card. Replaces the current manual Excel sheet.

Referral data sourced from S3 (`referrer_type = 'Client'` or `'Patient'` in ClientDemographics). "Called" and "Gift Card" statuses are manual — stored in PH-Hub database, not in Blueprint.

**Filters:** Clinic (Location), Provider, Period (month/year range)

**Summary KPI bar:**
| Metric | Definition |
|---|---|
| Total Referrals | All patient referrals in selected period |
| Called % | Referrers marked "Called" ÷ total referrals |
| Gift Cards Handed Out | Count marked as gift card given |
| Gift Cards Pending | Referrals not yet marked as gift card given |
| Conversion % | Referrals where referee has a completed Event or Invoice |

**Referral Table:**
- Grouped by month/period (e.g. "2025 March / April") — collapsible sections
- Columns:

| Column | Source |
|---|---|
| Referral Date | S3 (ClientDemographics — patient created date with `referrer_type = 'Client'`) |
| Referrer Patient Name | S3 (`referral_source` field on referee's record) |
| Client ID | S3 (referee's `client_id`) |
| Referree Client Name | S3 (referee's `given_name` + `surname`) |
| Provider | S3 (Events — provider assigned to referee) |
| Location | S3 (`trip_name` / branch) |
| Called The Referrer Patient | **Manual checkbox** — staff marks when referrer has been thanked by phone |
| Handed Out Gift Cards | **Manual checkbox** — staff marks when gift card has been given |

- Inline checkbox editing — staff click directly in the table to update
- Changes auto-save with timestamp + staff member name recorded
- Sortable by any column

**Quick filters:**
- **Pending Gift Cards** — show only rows where gift card not yet handed out
- **Not Called** — show only referrers not yet called

**Actions:**
- **Export Excel** — full list matching current filters, including checkbox status

---

#### Confirmed Data Schema (from sample export `data_export_2025-08-18.zip`)

> Note: This is August 2025 sample data. Live S3 bucket will have significantly more records. All schemas and field names are confirmed from actual files.

---

**`ClientDemographics`** — Core patient record
```
branch_id, client_id, reference_number, gender, salutation, surname, given_name,
initial, birthdate, health_card_no, unit, street_no, street_name, city,
province_name, country_name, postal_code, email_address, home_telephone_no,
home_extension, work_telephone_no, work_extension, mobile_telephone_no,
do_not_mail, status, status_id, practitioner, trip_name, cash_sales_only,
referrer_type, referral_source, note, created_time, modified_time,
do_not_text, do_not_email, do_not_request_online_review,
do_not_send_commercial_messages, quick_add, quick_add_created_time
```
Key fields: `status` (Active/Inactive), `trip_name` = clinic location, `practitioner` = assigned provider, `referrer_type` + `referral_source` = marketing source, `do_not_text`/`do_not_email` = consent flags

---

**`Audiograms`** — Hearing test results (hearing loss severity lives here, NOT in ClientDemographics)
```
branch_id, client_id, entry_id, entry_date, user,
hearing_loss_severity_left (numeric 1-6), left_ear_loss_severity (text),
hearing_loss_severity_right (numeric 1-6), right_ear_loss_severity (text),
left_ear_loss_type, right_ear_loss_type, left_ear_loss_shape, right_ear_loss_shape,
test_method, noah_action_date, srt_right, srt_left, wr_percent_right, wr_percent_left,
[+ full audiometric fields: SRT, WR, tympanogram, etc.]
```
Severity scale: `1`=Normal, `2`=Mild, `3`=Moderate, `4`=Moderately Severe, `5`=Severe, `6`=Profound

---

**`Events`** — All appointments and calendar events (31MB — largest clinical file)
```
branch_id, event_id, event_type, start_time, end_time, client_id,
description, notes, status, practitioner, location_name,
arrived_time, completed_time, created_time, sales_opportunity,
referrer_type, referral_source, creator_id, in_progress_time,
journal_note_required, unaidable, third_party_present, online_booking
```
Key `event_type` values for dashboards:
- Hearing tests: `Hearing Test - NEW`, `Hearing Test - NEW (60)`, `Hearing Test - ENT`, `Hearing Test - Existing Client`, `Hearing Test - Out of Warranty`, `Hearing Test - Same Day Fit`, `Hearing Retest`, `Hearing Test - Re Test`
- Recall appointments: `Checkup - Annual`, `Annual Check Up`, `Hearing Test and Fitting - Warranty Expiration`
- Fittings: `Fitting New`, `Hearing Aid Fitting`, `Hearing Aid Demo Close`, `Fitting Follow Up`
- Other: `Cannot Test`, `Follow Up`, `Clean and Check`, `Consultation`
- Status values: `Completed`, `Cancelled`, `No Show`, `Booked` (confirm exact strings)

---

**`ClientRecall`** — Recall list entries (when patient was added to recall and why)
```
branch_id, client_id, recall_date, recall_type
```
All `recall_type` values from data:
| Category | Recall Types |
|---|---|
| **TNT Recalls** | `Tested, Not Sold - 1 Month`, `Tested, Not Sold - 6 Month`, `Tested, Not Sold - 1 year`, `Tested, Not Sold - 2 year`, `Tested, Not Sold - 3 year`, `Tested, Not Sold - 4 year`, `Tested, Not Sold - 5 year`, `Tested, Not Sold - 6 year`, `Tested, Not Sold - 7 year` |
| **Warranty Recalls** | `Hearing Aid 3 Years Old`, `Hearing Aid 4 Years Old`, `Hearing Aid 5 Years Old`, `Hearing Aid 6 Years Old`, `Hearing Aid 7 Years Old`, `Hearing Aid 8 Years Old`, `Hearing Aid 9 Years Old`, `Hearing Aid 10 Years Old` |
| **TPA Recalls** | `Third Party Insurance Patients (3 Year 3P Warranty Expiry)` |
| **Other** | `Follow-up`, `Loaned aid due`, `2 Year Hearing Test`, `3 Year Hearing Test`, `5 Year Hearing Test`, `Check up`, `Book Appt`, `TNT - Third Party Authorization` |

> `ClientRecall` = *why* a patient is on the recall list. Outcome (booked/showed/sold) = join to `Events` + `InvoiceMaster` on `client_id` where `Events.start_time` >= `ClientRecall.recall_date`.

---

**`InvoiceMaster`** — Revenue records (invoice headers)
```
branch_id, client_id, order_id, Invoice Date, Invoice Number,
Location, Provider, Order Total (with tax), Total Tax,
Returned, Amount Returned, referrer_type, referral_source
```

---

**`InvoiceLineItems`** — Line-level sales detail (HA vs non-HA split)
```
branch_id, order_id, invoice_date, invoice_number, client_id,
item, quantity, price, discount, discount_reason, cost, Tax,
ha_side, serial_number, income_account, expense_account,
catalog_no, client_aid_id, item_type
```
`item_type` values — **critical for HA vs Non-HA split:**
| item_type | Category | Count in sample |
|---|---|---|
| `ha` | **Hearing Aid Sales** | 13,190 |
| `serv` | Service (Non-HA) | 8,927 |
| `misc` | Misc (Non-HA) | 27,060 |
| `earmold` | Earmold (Non-HA) | 4,475 |
| `repair` | Repair (Non-HA) | 2,341 |
| `acc` | Accessories (Non-HA) | 1,434 |
| `batt` | Batteries (Non-HA) | 1,034 |
| `hao` | HA Other | 3 |

HA Revenue = `item_type = 'ha'` | Non-HA Revenue = all other item_types

---

**`ClientAids`** — Patient's hearing aid history
```
branch_id, client_id, client_aid_id, vendor_name, model_name, side,
serial_number, purchase_date, warranty_expiry_date,
loss_and_damage_warranty, color, size_name, status,
client_price, order_date, received_date, delivery_time, returned_time,
notes, service_plan_name, service_plan_expiry_date
```

---

**`HearingAidModel`** — HA catalogue
```
branch_id, vendor_name, model_name, catalog_no, vendor_price, client_price, active, is_hearing_aid
```

---

**`Location`** — Clinic locations
```
branch_id, trip_id, trip_name, unit, street_no, street_name, city,
province, postal_code, telephone_no, fax_no, location_id, location_name,
location_timezone, company_name
```

---

**`User`** — Staff/providers
```
branch_id, user_id, username, firstname, lastname, qualifications,
job_title, active, default_scheduling_location_id, npi_number, email_address, photo
```
Confirmed email format: `firstname@peoplehearing.com`

---

**`Physician`** + **`ClientPhysician`** — Referring doctors
```
Physician: branch_id, physician_id, surname, given_name, initial, address fields, email, telephone, fax, npi, postal_code, province, country
ClientPhysician: branch_id, client_id, physician_id, surname, given_name, active, sort_order
```

---

**`ClientGrouping`** — Patient groupings/tags
```
branch_id, client_id, patient, grouping_id, grouping_name, active
```

---

**`InsurancePayments`** + **`InsuranceInvoices`** — TPA/managed care revenue
```
InsuranceInvoices: branch_id, client_id, order_id, and invoice fields
InsurancePayments: branch_id, client_id, payment fields
InsuranceCompanies: branch_id, insurance company details
ClientInsurerCanada / ClientInsurerUS: client ↔ insurer links
```

---

#### Key Business Logic Derivations

**TNT Patient identification:**
```sql
-- Has a completed hearing test in Events
-- BUT has no hearing aid purchase in InvoiceLineItems (item_type = 'ha')
client_id IN (Events where event_type LIKE 'Hearing Test%' AND status = 'Completed')
AND client_id NOT IN (InvoiceLineItems where item_type = 'ha')
```

**HA Sales Revenue:**
```sql
SUM(InvoiceLineItems.price - InvoiceLineItems.discount)
WHERE item_type = 'ha' AND NOT returned
```

**Non-HA Revenue:**
```sql
SUM(InvoiceLineItems.price - InvoiceLineItems.discount)
WHERE item_type IN ('serv','misc','earmold','repair','acc','batt','hao') AND NOT returned
```

**Hearing Loss Severity filter (Patient List Generator):**
```sql
-- Join ClientDemographics → Audiograms on client_id
-- Use most recent audiogram entry per client
-- Map severity: 1=Normal, 2=Mild, 3=Moderate, 4=Moderately Severe, 5=Severe, 6=Profound
```

**Recall outcome tracking:**
```sql
-- Find Events booked AFTER ClientRecall.recall_date for same client_id
-- Appointment booked: Events.created_time >= recall_date
-- Appointment completed: Events.status = 'Completed'
-- Sale made: InvoiceMaster.Invoice Date >= recall_date AND same client_id
```

**Goals:** Not in Blueprint export — stored in PH-Hub `goals` table, entered manually per provider/location/period by managers.

---

#### Data Ingestion & Refresh:
- Blueprint pushes nightly ZIP to `s3://blueprint-data-feed-ca/AB_peo/` (region: `ca-central-1`)
- ZIP is password-protected — password stored in `BLUEPRINT_ZIP_PASSWORD` env var (never in code/chat)
- PH-Hub ingestion job triggers on S3 event notification (new file detected) or scheduled ~6am
- Job: download ZIP → decrypt → parse all 52 CSVs → full replace per PostgreSQL table
- Full replace strategy (not delta) — Blueprint sends complete history every time
- "Data Through: [date]" label derived from filename date stamp (e.g. `_07_29_2025.csv` → July 29, 2025)
- Failed ingestion → email/Slack alert to admin, previous day's data remains visible with stale badge
- Large files to handle carefully: `ClientJournal` (43MB), `Events` (31MB), `AudioTonePoint` (22MB), `ClientDemographics` (8.5MB), `InvoiceLineItems` (8.3MB)

---

#### Data Ingestion & Refresh:
- Blueprint pushes nightly ZIP to `s3://blueprint-data-feed-ca/AB_peo/` (region: `ca-central-1`)
- ZIP is password-protected — password stored in `BLUEPRINT_ZIP_PASSWORD` env var
- PH-Hub ingestion job triggers on S3 event notification (new file detected) or scheduled ~6am
- Job: download ZIP → decrypt → parse all 52 CSVs → upsert into PostgreSQL (full replace per table)
- "Data Through: [date]" label derived from filename date stamp
- Failed ingestion → Slack/email alert to admin, previous day's data remains visible with stale badge

---

### Module 2: Patient Opportunity Lists + Marketing Automation

**Audience:** Admin, marketing staff, HCC managers

**Purpose:** Segment patients by status and trigger targeted, multi-channel outreach campaigns.

#### 4a. Opportunity Segments

| Segment | Definition |
|---|---|
| Older hearing aids | Last purchase > 3–5 years ago |
| Tested, not purchased | Had audiogram, no device sold |
| Created, not booked | Lead exists, no appointment |
| Purchased, no follow-up | No contact in 12+ months post-purchase |
| Single-device patient | Potential bilateral candidate |
| Insurance renewal window | Coverage reset approaching |
| Cancelled, never rebooked | Cancelled appointment, no reschedule |
| Referred, never showed | Referral lead, no appointment completed |

#### 4b. Marketing Automation
- Visual campaign builder (if X → then Y logic)
- Multi-step drip sequences (email → SMS → AI call)
- AI voice agent outbound campaigns via Telnyx
- Campaign performance dashboard (open rates, reply rates, conversions)
- A/B message template testing
- Staff review queue before sending (optional approval gate)
- DNC (do not contact) list management
- Campaign scheduling and send throttling

---

### Module 3: Staff Authentication (Microsoft Entra ID SSO)

**Audience:** All staff (HCC, front desk, managers, admin)

**Purpose:** Secure staff login via Microsoft Entra ID (Azure AD) directly — no third-party auth middleware. Only `@peoplehearing.com` Microsoft accounts are permitted. Implemented using **NextAuth.js** with the Microsoft Entra ID provider.

#### How it works:
1. Staff visits the internal hub URL
2. Redirected to login page — single "Sign in with Microsoft" button
3. Microsoft Entra ID authenticates the user
4. On callback, NextAuth.js validates the email domain — any non-`@peoplehearing.com` email is rejected immediately
5. On success — session is created and user lands on the staff dashboard with their role

#### Domain restriction (double-layer):
| Layer | Where | What it does |
|---|---|---|
| NextAuth.js `signIn` callback | App server | Rejects token if email doesn't end with `@peoplehearing.com` |
| Next.js middleware | App server | Blocks access to all protected routes if no valid session |

#### Microsoft Entra ID App Registration (Azure Portal):
- **Application type:** Web
- **Supported account types:** Accounts in this organizational directory only (`peoplehearing.com` tenant — Single tenant)
- **Redirect URI:** `https://hub.peoplehearing.com/api/auth/callback/microsoft-entra-id`

#### Staff roles (stored in PH-Hub database, linked to Microsoft account email):
| Role | Access level |
|---|---|
| Admin | Full access — all modules, user management, audit logs |
| Manager | Reports, all HCC queues, opportunity lists, campaigns |
| HCC | Opportunity queue, patient lookup, SMS/email send |
| Front Desk | Appointment booking, patient lookup, reminders |
| Read-Only | Dashboard and reports only |

#### Session behaviour:
- Session timeout: 15 minutes of inactivity → auto-logout
- Max session: 8 hours (one workday)
- MFA: enforced by Microsoft Entra ID MFA policy — no extra setup needed in the app

---

### Module 6: Staff / Admin Panel

**Audience:** Clinic admin, managers

**Features:**
- Role-based access control (admin, manager, HCC, front desk, read-only)
- Audit log — who accessed or changed what patient data and when
- User management (create, deactivate, assign roles)
- System health dashboard (API sync statuses, failed jobs)
- Notification and template management
- Global DNC list management
- Feature flag controls per role/location

---

## Additional Features to Consider

| Feature | Description |
|---|---|
| **Review Management** | Auto-prompt satisfied patients for Google / Healthgrades reviews post-appointment |
| **Device Warranty Tracker** | Alert staff when hearing aid warranties are expiring — feed into recall queue |
| **Insurance Verification** | Auto-verify coverage before appointments |
| **Inventory Integration** | Tie hearing aid sales to stock levels via StockAid data |
| **Goals Dashboard** | Per-provider/location monthly targets vs actuals (goals entered manually in PH-Hub) |

---

## Suggested Tech Stack

| Layer | Suggestion | Notes |
|---|---|---|
| Frontend | Next.js (React) | Staff-facing internal dashboard |
| Backend / API | Node.js or Python (FastAPI) | REST + webhook endpoints |
| Database | PostgreSQL | Structured patient and campaign data |
| S3 Integration | AWS SDK | Poll or event-driven via S3 notifications |
| Email | SendGrid or AWS SES | Transactional + marketing |
| Practice Management | Blueprint API | Patient records, appointments, tests |
| AI / LLM | Claude API (Anthropic) | Lead scoring, opportunity analysis, campaign personalization |
| Staff Auth | NextAuth.js + Microsoft Entra ID | Direct Microsoft SSO — @peoplehearing.com domain only, no third-party auth service |
| Hosting | AWS (EC2/ECS + RDS) or Vercel + Supabase | |
| Storage | AWS S3 | Patient documents, audiograms (HIPAA-compliant bucket config) |

---

## Phased Release Plan

### Phase 1 — Foundation & Core Dashboard
- Microsoft Entra ID SSO (staff login, @peoplehearing.com only)
- S3 ingestion pipeline (nightly ZIP → PostgreSQL)
- Home dashboard (revenue KPIs, forecasts, 90-day trend)
- KPI Center (Flash, Sales, Funnel, Effectiveness, Managed Care, Patient Flow tabs)
- Patient Flow dashboard (schedule calendar, pipeline gauges)
- Hearing Aids dashboard

### Phase 2 — Reporting & Intelligence
- Marketing & Referrals dashboard — Tab A: Weekly Referral Report, Tab B: Referral Sources, Tab C: MD Referrals, Tab D: ENT
- Patient Referral Tracker (gift card + called status, replaces Excel sheet)
- Recall Report dashboard
- Monthly Recap
- Goals — manual entry in-app + weekly email push to update without login

### Phase 3 — Communication & Outreach
- Patient Opportunity Lists (older aids, TNT, no-show, etc.)
- Email reminders and templates
- Marketing campaign builder (email drip sequences)
- *(SMS/Telnyx — deferred, not in current scope)*

### Phase 4 — Admin
- Staff / Admin Panel (user management, goal channel config, audit logs, system health)
- *(HubSpot CRM integration — deferred, not in current scope)*

---

## Compliance Notes

- **HIPAA:** Patient health information (PHI) stored in PH-Hub must comply with HIPAA. This affects database encryption, access logging, storage configuration, and third-party BAAs (Business Associate Agreements) with AWS, Telnyx, Anthropic, etc.
- **TCPA:** SMS campaigns require patient opt-in. DNC list must be respected on all outbound SMS.
- **Data Retention:** Define retention policies for PHI and patient communications.

---

## Data Security

Data security is a first-class concern across every module. PH-Hub handles Protected Health Information (PHI), financial data, and patient communications — all of which require layered security controls built in from day one, not added later.

---

### 1. Data Classification

All data in PH-Hub is classified into one of four tiers:

| Tier | Examples | Protection level |
|---|---|---|
| **PHI (Protected Health Info)** | Audiograms, diagnoses, hearing aid records, insurance | Highest — HIPAA required |
| **PII (Personally Identifiable Info)** | Name, DOB, phone, email, address | High |
| **Business Sensitive** | Revenue, HCC performance, lead scores, campaign data | Medium-High |
| **Internal / Operational** | System logs, sync timestamps, feature flags | Standard |

All PHI and PII fields are identified in the database schema and treated with encryption and access restrictions accordingly.

---

### 2. Authentication & Access Control

#### Staff (internal app)
- **Multi-Factor Authentication (MFA)** required for all staff accounts — no exceptions
- **Role-Based Access Control (RBAC)** with least-privilege principle:

| Role | Access |
|---|---|
| Admin | Full access to all modules, user management, audit logs |
| Manager | All HCC data, call dashboard, reports, opportunity lists |
| HCC | Own call dashboard, assigned queue, patient intake, SMS/email send |
| Front Desk | Appointment booking, patient lookup, reminders |
| Read-Only | Dashboard and reports only — no patient data write access |

- **Session timeout** — auto-logout after 15 minutes of inactivity (configurable)
- **IP allowlisting** — optional restriction to clinic office IP ranges for internal tools
- **Single Sign-On (SSO)** — Clerk supports Google Workspace SSO; recommended for staff

#### Patients (patient portal)
- **Magic link or verified email login** — no password storage risk
- **Account lockout** after repeated failed attempts
- **Caregiver access** requires explicit patient consent — scoped to specific data only

---

### 3. Data Encryption

| Layer | Method |
|---|---|
| **In transit** | TLS 1.2+ enforced on all API endpoints, webhooks, and browser connections |
| **At rest (database)** | AES-256 encryption on AWS RDS (encryption enabled at provisioning) |
| **At rest (S3)** | Server-side encryption (SSE-S3 or SSE-KMS) on all buckets |
| **API keys / secrets** | Stored in AWS Secrets Manager — never hardcoded or in `.env` in production |
| **PHI in AI prompts** | Minimise PHI sent to Claude API — use patient IDs, not names, where possible; covered by Anthropic BAA |

---

### 4. API Security

- All internal API endpoints require **JWT authentication** (issued by Clerk)
- **Webhook signature verification** on all inbound webhooks (Telnyx, HubSpot) — reject unsigned payloads
- **Rate limiting** on all public-facing endpoints (especially patient portal and booking widget)
- **Input validation and sanitisation** on every form and API input — prevent SQL injection, XSS
- **CORS policy** — restrict API to known origins only
- **API versioning** — all endpoints versioned (`/api/v1/...`) to allow safe rollouts

---

### 5. Audit Logging

Every action involving PHI or sensitive data is logged:

| Event | Logged fields |
|---|---|
| Patient record viewed | User, patient ID, timestamp, IP |
| Patient record created / edited | User, fields changed, before/after values, timestamp |
| Message sent (SMS / email) | User, patient ID, channel, template used, timestamp |
| Login / logout | User, timestamp, IP, device |
| Failed login attempt | User (attempted), IP, timestamp |
| Role changed | Admin who changed, user affected, old/new role, timestamp |
| Data export | User, export type, record count, timestamp |
| API key created / revoked | Admin user, key name, timestamp |

- Audit logs are **write-only** — no staff role can edit or delete them
- Logs retained for **7 years** (HIPAA minimum 6 years + buffer)
- Logs stored in a **separate, restricted database table** or AWS CloudWatch Logs

---

### 6. Third-Party Vendor Security

All vendors processing PHI must have a signed **Business Associate Agreement (BAA)**:

| Vendor | BAA required | Notes |
|---|---|---|
| AWS (RDS, S3) | Yes | Available — request via AWS console |
| Anthropic (Claude) | Yes | Required before sending PHI in prompts |
| Telnyx | Yes | Review their HIPAA addendum |
| HubSpot | Yes | Available on Professional/Enterprise plans |
| Clerk (Auth) | Yes | Available — request from Clerk support |
| SendGrid / AWS SES | Yes | SendGrid offers BAA; SES covered under AWS BAA |

Vendors **without** a BAA must not receive PHI. If a vendor cannot provide a BAA, an alternative must be found.

---

### 7. Network & Infrastructure Security

- **VPC (Virtual Private Cloud)** — database and internal services not exposed to public internet
- **Security groups** — restrict inbound/outbound traffic to only required ports and services
- **Web Application Firewall (WAF)** — AWS WAF on all public endpoints to block common attack patterns
- **DDoS protection** — AWS Shield Standard (included) on all load balancers
- **Dependency scanning** — automated scan of npm/pip packages for known vulnerabilities (GitHub Dependabot or Snyk)
- **No PHI in application logs** — log patient IDs only, never names, DOBs, or health data in plain log lines

---

### 8. Data Retention & Deletion

| Data type | Retention period | Deletion method |
|---|---|---|
| PHI (patient records) | 7 years from last contact (HIPAA) | Secure wipe + audit log entry |
| SMS / email message logs | 3 years | Database purge job |
| Audit logs | 7 years | Immutable — no deletion |
| Staff accounts (deactivated) | 1 year after deactivation, then anonymised | Account anonymisation script |

- Patients have the right to **request deletion** of their portal data (state law dependent)
- Deletion requests are logged in the audit trail

---

### 9. Incident Response Plan

In the event of a suspected data breach or security incident:

1. **Detect** — monitoring alerts (AWS GuardDuty, CloudWatch anomaly detection) flag unusual activity
2. **Contain** — affected API keys revoked, compromised accounts locked immediately
3. **Assess** — determine scope: what data, how many patients, what was accessed
4. **Notify** — HIPAA requires breach notification to affected patients within **60 days**; notify HHS if > 500 patients affected
5. **Remediate** — patch vulnerability, rotate all secrets, review audit logs
6. **Review** — post-incident report, update security controls

- Designate a **Security Incident Owner** before go-live (typically the clinic director or IT lead)
- Keep an **emergency contact list** for AWS support, legal counsel, and key vendors

---

### 10. Security in Development

- **No real patient data in development or staging** — use synthetic/anonymised test data only
- **Secrets never committed to Git** — enforced via `.gitignore` and pre-commit hooks
- **Branch protection** on `main` — require pull request review before merging
- **Environment separation** — dev, staging, and production are completely isolated environments with separate API keys
- **Penetration testing** — recommended before Phase 1 go-live and after each major phase launch

---

## Open Questions & Pre-Development Checklist

See [requirements.md](requirements.md) for the full list of questions, API credentials to gather, infrastructure to set up, and legal/compliance items.

---

_This document is a living plan. Update as decisions are made and questions are resolved._

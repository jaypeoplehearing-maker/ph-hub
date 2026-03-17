# PH-Hub — Requirements & Pre-Development Checklist
**People Hearing | Web Application Hub**
_Last updated: 2026-03-17 | Status: Pending answers before development — Ooma/call monitoring removed from scope_

---

## Open Questions — Needs Your Input

### Priority 1 — Blocks Phase 1 development

| # | Question | Answer | Status |
|---|---|---|---|
| 1 | What format is the S3 export? | Password-protected ZIP containing 52 CSV files, one per data type | ✅ |
| 2 | What time does Blueprint push to S3 each night? | Nightly — exact time TBD | ⚠️ Confirm with Blueprint |
| 3 | One file or multiple? | 52 CSV files, date-stamped (e.g. `ClientRecall_07_29_2025.csv`) | ✅ |
| 4 | S3 bucket and region? | `s3://blueprint-data-feed-ca/AB_peo/` — `ca-central-1` | ✅ |
| 5 | Full historical or delta? | Full historical data every time — full replace strategy | ✅ |
| 6 | What fields are in the export? | 52 files identified — see Data Schema section in plan.md. Key files still need to be opened. | ⚠️ Partial |
| 7 | How many clinic locations? | 9 locations, all in one export | ✅ |
| 8 | How many HCCs concurrently at peak? | 28 providers total | ⚠️ Confirm peak concurrent |
| 9 | Smart Goal — Blueprint or PH-Hub? | Outside Blueprint — goals will be input manually in PH-Hub | ✅ |
| 10 | TPA/insurance patients in export? | Yes — multiple `Insurance*` CSV files included | ✅ |
| 11 | Recall data in export? | Yes — `ClientRecall_[date].csv`: `branch_id`, `client_id`, `recall_date`, `recall_type` | ✅ |
| 12 | Appointment type names confirmed? | Yes — exact names confirmed in Blueprint | ✅ |
| 13 | Hearing Loss Severity field in export? | Yes — confirm exact field name from `ClientDemographics_[date].csv` | ⚠️ Open file |
| 14 | TNT flagged or derived? | Derived — tested = yes, no completed sale (no dedicated flag field) | ✅ |

**Still needed — please open these files and share column headers:**
- [ ] `ClientDemographics_[date].csv` — need column names (hearing loss severity, DOB, etc.)
- [ ] `Events_[date].csv` — need column names (appointment type, status, date, provider)
- [ ] `InvoiceMaster_[date].csv` — need column names (revenue, date, client, type)
- [ ] `InvoiceLineItems_[date].csv` — need column names (HA vs non-HA line items)
- [ ] `HearingAidModel_[date].csv` — need column names (model, manufacturer, technology level)
- [ ] ZIP password → store in `.env.local` as `BLUEPRINT_ZIP_PASSWORD` — do not share in chat

### Priority 2 — Blocks Phase 2 development

| # | Question | Why it matters |
|---|---|---|
| 5 | Is Blueprint managed by HCCs or front desk staff? | Determines write-access permissions in Blueprint API |
| 6 | Do patients currently opt-in to SMS anywhere? | Required for TCPA compliance before sending any SMS campaigns |

### Priority 3 — Blocks Phase 3+ development

| # | Question | Why it matters |
|---|---|---|
| 7 | Are there existing BAAs with AWS, HubSpot, or Telnyx? | HIPAA requires signed BAAs with all vendors storing PHI |
| 8 | What subdomain should PH-Hub live on? (e.g., hub.peoplehearing.com) | Affects DNS, SSL, and Microsoft redirect URI setup |

---

## API Keys & Credentials to Obtain

### Amazon Web Services (AWS)
- [ ] **S3 Bucket name and region** — where Blueprint pushes the nightly export
- [ ] **AWS Access Key ID + Secret Access Key** — IAM user with S3 read-only access to the datafeed bucket
- [ ] Enable **S3 Event Notifications** — trigger PH-Hub ingestion job automatically when new file lands (instead of scheduled polling)
- [ ] Confirm **Blueprint S3 push is configured** — Blueprint support may need to enable this on your account
- [ ] Share a **sample export file** or schema — needed before any dashboard development begins
- [ ] Separate **S3 bucket for PH-Hub document storage** (audiograms, patient docs) — HIPAA-compliant config

### Blueprint
- [ ] **Blueprint API key / credentials** — contact Blueprint support to request API access
- [ ] Confirm **API documentation URL** they provide (REST endpoint list)
- [ ] Confirm whether Blueprint supports **webhooks** or requires polling
- [ ] Request a **sandbox / test environment** if available

### Telnyx
- [ ] **Telnyx API key** — from Telnyx portal under API Keys
- [ ] **Telnyx phone number(s)** — provisioned for SMS sending (one per clinic location, matching local area code)
- [ ] Enable **two-way SMS** on your Telnyx numbers
- [ ] Complete **10DLC brand + campaign registration** — required for A2P SMS in the US
- [ ] Set up **messaging profile** in Telnyx portal

### HubSpot
- [ ] **HubSpot Private App token** — create via HubSpot → Settings → Integrations → Private Apps
- [ ] Scopes needed: `contacts`, `companies`, `deals`, `crm.objects.custom`, `timeline`
- [ ] Confirm whether referring doctors are stored as **Contacts or Companies** in HubSpot

### Anthropic / Claude API
- [ ] **Anthropic API key** — from console.anthropic.com
- [ ] Set a **monthly spend limit** as a safety cap (suggested: start at $50/month — SMS scoring only)
- [ ] Request a **BAA from Anthropic** if PHI will pass through Claude prompts

### Email
- [ ] **SendGrid API key** — from SendGrid portal, OR
- [ ] **AWS SES credentials** — if consolidating under AWS
- [ ] Verify sending domain (DNS records: SPF, DKIM, DMARC)
- [ ] Confirm **from address** (e.g., noreply@peoplehearing.com)

### Microsoft Entra ID (Azure AD) — Direct SSO
- [ ] Go to **Azure Portal** → Azure Active Directory → **App registrations** → New registration
  - Name: `PH-Hub`
  - Supported account types: **Accounts in this organizational directory only (Single tenant)**
  - Redirect URI: `https://hub.peoplehearing.com/api/auth/callback/microsoft-entra-id`
- [ ] After registration, note down:
  - `AZURE_AD_CLIENT_ID` (Application/Client ID)
  - `AZURE_AD_TENANT_ID` (Directory/Tenant ID)
- [ ] Go to **Certificates & Secrets** → New client secret → note down:
  - `AZURE_AD_CLIENT_SECRET`
- [ ] Go to **API Permissions** → Add: `openid`, `profile`, `email`, `User.Read`
- [ ] Generate `NEXTAUTH_SECRET` — run: `openssl rand -hex 32`

---

## Infrastructure to Set Up

| Item | Action needed |
|---|---|
| Domain / subdomain | Decide on app URL (e.g., hub.peoplehearing.com, my.peoplehearing.com) |
| Hosting account | AWS account (if not existing) or Vercel account |
| PostgreSQL database | AWS RDS or Supabase — provision an instance |
| SSL certificate | Auto-provisioned via AWS or Vercel |
| Environment secrets manager | AWS Secrets Manager or `.env` strategy for dev |

---

## Legal / Compliance to Prepare

| Item | Action needed |
|---|---|
| **BAA with AWS** | Request via AWS if storing PHI in S3 or RDS |
| **BAA with Anthropic** | Required — contact Anthropic if PHI passes through Claude prompts |
| **BAA with Telnyx** | Review Telnyx HIPAA policy — request BAA |
| **BAA with HubSpot** | HubSpot offers BAA on certain plans — verify your plan |
| **SMS opt-in** | Ensure all patients in campaign lists have opted in to SMS |
| **Privacy policy update** | Update People Hearing's privacy policy to reflect new data processing |

---

_Update this file as answers are confirmed and items are checked off._

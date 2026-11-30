# Autonomous DevSecOps & Release-Gate Orchestrator for ClickUp

> **Enterprise Proof of Value (PoV) — VoltGrid Energy**
> Replacing fragmented Jira + spreadsheet release checklists with **ClickUp** as a unified, AI-triaged **Security & Release Command Center**.

---

## Executive Context

**VoltGrid Energy** runs critical customer-facing infrastructure (such as `customer-billing-website`) where CI/CD security scanners generate high volumes of raw vulnerability findings on every pull request. Previously, security engineers manually copied scanner alerts into Jira, de-duplicated noisy CVEs by hand, and chased release approvals across Slack threads—stalling deployments and obscuring audit trails.

This lightweight Node.js middleware demonstrates how **ClickUp** acts as VoltGrid's single pane of glass for **DevSecOps triage, release gating, and bidirectional CI/CD orchestration**.

---

## Architecture Overview

```mermaid
flowchart LR
    GHA["GitHub Actions\n(PR Security Scan)"] -- "POST /ingest/alert\n(Raw CVE JSON)" --> ING["Express Orchestrator\n& Gemini Triage Agent"]
    ING -- "1. Fetch Open Tasks\n(Deduplication Context)" --> CU["ClickUp Space:\nVoltGrid Release & SecOps"]
    ING -- "2. Structured Triage:\nSKIP_DUPLICATE | BLOCK_RELEASE | BACKLOG\n+ Custom Fields & Hours Saved" --> CU
    CU -- "3. Status -> Approved for Hotfix\n(HMAC-Signed Webhook)" --> WH["POST /webhooks/clickup\n(Compliance Audit & Dispatch)"]
    WH -- "4. Compliance Comment" --> CU
    WH -- "5. repository_dispatch\n(Unblock PR Gate)" --> GHA
```

### End-to-End Flow

1. **GitHub Actions (`Security Scan`)** — When a PR is opened or updated (e.g., on `voltgrid-energy/customer-billing-website`), dependency/container scanners emit structured vulnerability findings to `POST /ingest/alert`.
2. **AI Triage & Deduplication Agent (`@google/genai`)** — Queries open tasks in ClickUp (`Security & Release Triage` list) and evaluates the incoming alert using Gemini structured JSON output:
   - **`SKIP_DUPLICATE`**: Appends a timestamped sighting comment to the existing ClickUp task instead of creating alert fatigue.
   - **`BLOCK_RELEASE` / `BACKLOG`**: Creates a prioritized ClickUp task in `Release Blocker` or `Triaged Backlog` with populated Custom Fields (`CVE ID`, `Severity`, `AI Reasoning`, `Hours Saved`) and a plain-English engineering manager summary.
3. **ClickUp Release Command Center** — Security and Release Managers review blockers directly in ClickUp with full CVE context, executive rollups on engineering hours saved, and role-based governance.
4. **Bidirectional Release Gate (`POST /webhooks/clickup`)** — When an authorized reviewer moves a task to **`Approved for Hotfix`**, ClickUp fires an HMAC-SHA256 signed `taskStatusUpdated` webhook. The orchestrator verifies `X-Signature`, logs an immutable compliance audit comment back to the ClickUp task, and triggers a GitHub `repository_dispatch` event to unblock the pull request pipeline.

---

## Technical Stack

- **Runtime:** Node.js v20+ (native `fetch`, ESM, built-in test runner)
- **HTTP Layer:** Express (`express`)
- **AI Decision Engine:** Google Gemini SDK (`@google/genai`) with enforced JSON schema output
- **System of Record:** ClickUp API v2 (`Authorization: <CLICKUP_API_TOKEN>`, Custom Field UUID resolution, HMAC-SHA256 webhooks)

---

## Quickstart

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and populate your API credentials:

```bash
cp .env.example .env
```

| Variable | Description |
| :--- | :--- |
| `PORT` | HTTP port for the Express server (default: `3000`) |
| `CLICKUP_API_TOKEN` | ClickUp Personal API Token (`pk_...`) |
| `CLICKUP_TEAM_ID` | ClickUp Workspace (Team) ID |
| `CLICKUP_LIST_ID` | Target ClickUp List ID (`Security & Release Triage`) |
| `CLICKUP_WEBHOOK_SECRET` | Shared secret returned when registering the ClickUp webhook |
| `GEMINI_API_KEY` | Google Gemini API key for structured vulnerability triage |
| `GITHUB_TOKEN` | GitHub PAT / App token with `repo` scope (optional; omit for dry-run mode) |
| `GITHUB_REPO` | Target GitHub repository in `owner/repo` format |

### 3. Run the Server & Verify Health

```bash
npm start
```

Check service readiness:

```bash
curl -s http://localhost:3000/health | jq
```

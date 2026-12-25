# Rule Pack Schema Reference

Rule packs live under `packs/<pack_id>/` in Git and are validated on backend startup by `backend/app/pack_loader.py` using Pydantic models in `backend/app/schemas.py`.

## Directory Layout

```text
packs/<pack_id>/
├── pack.json              # Pack metadata, interview questions, supported languages
├── messages.json          # Approved localized TTS strings (bn, hi, en)
└── schemes/
    └── <scheme_id>.json   # One JSON file per verified scheme
```

## Required Scheme Fields (PRD Section 4)

Every file in `schemes/` must define:

- `scheme_id`: unique identifier (e.g. `wb_svmcm`)
- `name`: `{ "en": "...", "hi": "...", "bn": "..." }`
- `department`: issuing government department
- `state`: state name
- `eligibility_rules`: composite rule tree (`type: "all" | "any"`) with `condition` leaves (`eq`, `neq`, `lt`, `lte`, `gt`, `gte`, `in`, `not_in`, `exists`) and optional `when` guards
- `required_documents`: list of documents with optional `when` guards
- `application_url`: `https://` official portal URL
- `source_url`: `https://` official guideline/source URL
- `verified_at`: ISO date (`YYYY-MM-DD`) when rules were last checked against the official notice
- `effective_from` / `effective_until`: ISO dates bounding the academic year notice
- `version`: rule version string (e.g. `2026-27.1`)
- `status`: `"active" | "expired" | "under_review"`
- `apply_location` & `next_steps`: localized content for the Next-Step Card

## Safety Rules

- Never add an Aadhaar number field to any question or scheme rule.
- Any scheme that is `expired`, `under_review`, missing `verified_at`/`source_url`, or outside `[effective_from, effective_until]` automatically evaluates to `not_verified`.
- Every string intended for `POST /v1/speak` must be registered in `messages.json` (or `SYSTEM_MESSAGES`) with a unique `message_id`.

# Learning ledger

Append-only record of what the system learned, and from what. One row per promotion: an inbox
entry (or recurring checker evidence) that became a rule, a fixture, a check, a recipe change or
house knowledge. This is the audit trail that says *why* an agent behaves the way it does.

| Date | Source | Change | Artifacts | By |
|---|---|---|---|---|
| {{today}} | ds-harness init | Started from preset(s): {{presets}} ({{presetCount}} rules, all `proposed`) | `{{content}}/decisions/*` | ds-harness |

# Recipe: Upload prescription

`id: upload-prescription` · `story: recipes-upload-prescription--flow` · `source: packages/ui/src/recipes/UploadPrescription.tsx`

**Job.** An Rx item is in the cart. Collect a valid prescription **before** address and payment,
with a path for users who don't have one.

**Entry.** Cart containing `OrderStrip type="Pharma Rx"`. **Exit.** Same cart, prescription
attached, CTA advances to address.

## Flow
```
Rx cart (status inline, CTA = "Upload prescription")
   └──▶ Sheet: Take photo · Choose from gallery · I don't have one (→ consult)
          └──▶ uploading (in place) ──▶ attached (inline status persists + snackbar)
                                   └──▶ failed (inline, Retry, photo kept)
```

## Steps
| Step | Surface | Components | Decisions |
|---|---|---|---|
| Rx cart | page | `OrderStrip type="Pharma Rx"`, inline status text, CTA names the need | COM-02, ACT-04, CPY-06 |
| Sources | `Bottomsheet` | 3 `ListRow`s (kit) | OVL-01 |
| Uploading | page | `Skeleton` where status lives, `Button loading` | FDB-04, ACT-06 |
| Failed | page | inline error + `Button type="Outline"` Retry | FDB-02, FDB-07 |
| Attached | page | persistent inline status + `Snackbar Success` | FDB-08, FDB-03 |

## Anti-patterns agents produce for this flow
- ❌ Discovering the Rx requirement on the payment page (COM-02).
- ❌ "Prescription uploaded" only as a snackbar (FDB-08) — the user can't check it later.
- ❌ No path for users without a prescription — they abandon instead of consulting.
- ❌ Disabled "Proceed to pay" with no reason while Rx is missing (ACT-04) — make the CTA the upload.
- ❌ A full page for 3 upload options (OVL-05 fails when: one choice, one button).

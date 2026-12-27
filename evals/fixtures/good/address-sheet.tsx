// expect: none
// The same job as bad/nested-overlays.tsx, done right: one sheet, real copy, one primary,
// "Add new" promotes to a page instead of stacking.
import { Bottomsheet, Radio, Button, Snackbar } from "@dopamine2.0/ui";

export function AddressPicker({ onAdd, saved }: { onAdd: () => void; saved: boolean }) {
  return (
    <>
      <Bottomsheet aria-label="Deliver to" title="Deliver to" subtitle="Choose a saved address">
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-8)" }}>
          <Radio label="Home, B-14, Saket, New Delhi" checked />
          <Radio label="Office, Motorola building, Gurugram" />
          <Button type="Fill" state="Primary" size="Large">Deliver here</Button>
          <Button type="Ghost" state="Primary" size="Medium" onClick={onAdd}>Add new address</Button>
        </div>
      </Bottomsheet>
      {saved ? <Snackbar type="Success" message="Address saved" /> : null}
    </>
  );
}

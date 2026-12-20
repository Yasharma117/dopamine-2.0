// expect: ux/nested-overlay, ux/nested-overlay, ux/sheet-height, ux/dialog-acknowledge-only, copy/tone, copy/vague-cta
// The classic agent output for "let users add an address from the picker".
import { Bottomsheet, Dialog, Radio, InputField } from "@dopamine2.0/ui";

export function AddressPicker({ adding }: { adding: boolean }) {
  return (
    <Bottomsheet title="Deliver to" subtitle="Saved addresses" height={780}>
      <Radio label="Home, Saket" />
      {adding && (
        <Bottomsheet title="Add address" subtitle="New">
          <InputField label="Pincode" value="" helperText="" />
        </Bottomsheet>
      )}
      <Dialog variant="cta" heading="Address saved successfully" description="You can now continue." primaryLabel="OK" />
    </Bottomsheet>
  );
}

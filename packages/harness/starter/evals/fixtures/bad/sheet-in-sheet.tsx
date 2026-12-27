// expect: ux/nested-overlay
// The new-address form opened from the address sheet (OVL-02).
import { Sheet, TextField } from "@acme/ui";

export const Screen = () => (
  <Sheet open title="Deliver to" onClose={() => {}}>
    <Sheet open title="Add address" onClose={() => {}}>
      <TextField label="PIN code" value="" onChange={() => {}} />
    </Sheet>
  </Sheet>
);

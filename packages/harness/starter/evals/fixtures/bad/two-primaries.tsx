// expect: ux/multiple-primary
// Two primary buttons compete in one decision area (ACT-01).
import { Button } from "@acme/ui";

export const Screen = () => (
  <div>
    <Button variant="primary">Save address</Button>
    <Button variant="primary">Use current location</Button>
  </div>
);

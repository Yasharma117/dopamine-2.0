// expect: ux/multiple-primary
import { ActionBar, Button } from "@dopamine2.0/ui";

export function Footer() {
  return (
    <ActionBar>
      <Button>Save for later</Button>
      <Button type="Fill" state="Primary">Proceed to pay</Button>
    </ActionBar>
  );
}

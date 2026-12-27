// expect: api/invalid-value, api/unknown-prop
// A variant the Button doesn't have, and a prop the TextField doesn't take.
import { Button, TextField } from "@acme/ui";

export const Screen = () => (
  <div>
    <TextField label="PIN code" value="" onChange={() => {}} placeholder="PIN" />
    <Button variant="danger">Remove address</Button>
  </div>
);

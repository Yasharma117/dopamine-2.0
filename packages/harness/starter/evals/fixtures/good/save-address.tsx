// expect: none
// The example screen's shape: one primary that names the outcome, error on its field, quiet success.
import { Button, TextField, Toast } from "@acme/ui";

export const Screen = () => (
  <main style={{ display: "grid", gap: "var(--space-16)", padding: "var(--space-16)" }}>
    <TextField label="PIN code" type="tel" value="1100" onChange={() => {}} error="Enter a 6-digit PIN code" />
    <Button variant="primary" fullWidth>Save address</Button>
    <Toast tone="success" message="Address saved" />
  </main>
);

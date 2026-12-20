// Example screen: save a delivery address. Built the way the harness asks: one primary action that
// names the outcome, errors next to their cause, success as a toast (not a dialog), tokens only.
import { useState } from "react";
import { Button, TextField, Toast } from "@acme/ui";

export function SaveAddress() {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);

  const save = () => {
    if (!/^\d{6}$/.test(pin)) return setError("Enter a 6-digit PIN code");
    setError(undefined);
    setSaved(true);
  };

  return (
    <main style={{ display: "grid", gap: "var(--space-16)", padding: "var(--space-16)", color: "var(--color-text-primary)" }}>
      <h1 style={{ margin: 0, fontSize: "var(--font-size-20)" }}>Delivery address</h1>
      <TextField label="PIN code" type="tel" autoComplete="postal-code" value={pin} onChange={setPin} error={error} />
      <Button variant="primary" fullWidth onClick={save}>Save address</Button>
      {saved && <Toast tone="success" message="Address saved" />}
    </main>
  );
}

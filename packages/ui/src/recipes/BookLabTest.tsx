import { useState } from "react";
import { PageHeader, OrderStrip, HorizontalTabs, SuggestionChip, Radio, ActionBar, Button, Bottomsheet } from "../index.js";
import { Phone, Stack, Row, Text, Band, Hairline, Choice } from "./kit.js";

/**
 * Recipe: Book a home-sample lab test — patient, date and slot.
 * Decisions applied: COM-08 (who it's for is explicit, before commit), COM-06 + FDB-08 (preparation
 * shown inline up front), NAV-04 (dates as horizontal tabs), FRM-04 (slots as selectable chips),
 * ACT-04 (disabled CTA explains itself), FRM-05 (pre-select "Self"), OVL-01 (patient switcher → sheet).
 */
export type LabStep = "slot-empty" | "patient-sheet" | "slot-picked" | "slots-full";

export const LAB_STEPS: { id: LabStep; caption: string }[] = [
  { id: "slot-empty", caption: "Pick a slot — CTA says what's missing" },
  { id: "patient-sheet", caption: "Who is this for — sheet, safe default" },
  { id: "slot-picked", caption: "Slot picked — CTA names the outcome" },
  { id: "slots-full", caption: "Day full — say so, point to next day" }
];

const DATES = [
  { label: "Today", subtext: "17 Dec" },
  { label: "Tomorrow", subtext: "18 Dec" },
  { label: "Fri", subtext: "19 Dec" }
];
const SLOTS = ["7–8 AM", "8–9 AM", "9–10 AM", "10–11 AM", "4–5 PM", "6–7 PM"];
const FULL = new Set(["7–8 AM", "8–9 AM"]);

export function BookLabTest({ initialStep = "slot-empty" }: { initialStep?: LabStep }) {
  const [step, setStep] = useState<LabStep>(initialStep);
  const [date, setDate] = useState(initialStep === "slots-full" ? 0 : 1);
  const [slot, setSlot] = useState<string | null>(initialStep === "slot-picked" ? "8–9 AM" : null);
  const [patient, setPatient] = useState("Self · Riya, 34F");

  const dayFull = step === "slots-full" || date === 0;

  return (
    <Phone
      label="Book lab test — choose slot"
      header={<PageHeader usage="Dropdown" heading="Schedule sample collection" subtitle="Home · B-14, Saket" />}
      footer={
        <ActionBar billing={slot ? undefined : <Text variant="meta" tone="secondary">Select a time slot to continue</Text>}>
          <Button type="Fill" state={slot ? "Primary" : "Disabled"} size="Large">
            {slot ? `Book for ${DATES[date].label.toLowerCase()}, ${slot}` : "Book test"}
          </Button>
        </ActionBar>
      }
      overlay={
        step === "patient-sheet" ? (
          <Bottomsheet aria-label="Who is this test for?" title="Who is this test for?" onClose={() => setStep("slot-empty")}>
            <Stack gap={0}>
              {["Self · Riya, 34F", "Arjun Sharma · 36M", "Kamla Devi · 67F"].map((p) => (
                <Choice key={p} control={<Radio label={p} checked={p === patient} onClick={() => setPatient(p)} />} title={p} />
              ))}
              <Stack gap={0} top={8}>
                <Button type="Fill" state="Primary" size="Large" onClick={() => setStep("slot-empty")}>Confirm patient</Button>
              </Stack>
            </Stack>
          </Bottomsheet>
        ) : null
      }
    >
      <OrderStrip type="Labs Rapid Report" />
      <Stack gap={4} inset top={12}>
        <Text variant="bodyStrong">Fasting required: 10–12 hours before collection</Text>
        <Text variant="meta" tone="secondary">Water is fine. Reports in 2 hours after collection.</Text>
      </Stack>
      <Stack gap={0} top={16}><Band /></Stack>

      <Row between gap={8} style={{ padding: "var(--space-12) var(--layout-grid-margin)" }}>
        <Stack gap={4}>
          <Text variant="meta" tone="tertiary">Test for</Text>
          <Text variant="bodyStrong">{patient}</Text>
        </Stack>
        <Button type="Ghost" state="Primary" size="Medium" aria-label="Change patient" onClick={() => setStep("patient-sheet")}>Change</Button>
      </Row>
      <Hairline />

      <Stack gap={12} top={16}>
        <div style={{ padding: "0 var(--layout-grid-margin)" }}>
          <Text as="h2" variant="heading">Choose a slot</Text>
        </div>
        <div style={{ padding: "0 var(--layout-grid-margin)" }}>
          <HorizontalTabs type="highlighted" items={DATES} activeIndex={date} onChange={(i) => { setDate(i); setSlot(null); }} />
        </div>
        {dayFull ? (
          <Stack gap={8} inset>
            <Text variant="bodyStrong">All slots for today are booked</Text>
            <div>
              <Button type="Outline" state="Primary" size="Medium" onClick={() => { setDate(1); setStep("slot-empty"); }}>{"See tomorrow's slots"}</Button>
            </div>
          </Stack>
        ) : (
          <Row gap={8} style={{ flexWrap: "wrap", padding: "0 var(--layout-grid-margin)" }}>
            {SLOTS.map((s) => (
              <SuggestionChip
                key={s}
                size="small"
                showLeadingIcon={false}
                state={FULL.has(s) && date === 2 ? "disable" : s === slot ? "selected" : "default"}
                aria-pressed={s === slot}
                onClick={() => { setSlot(s); setStep("slot-picked"); }}
              >
                {s}
              </SuggestionChip>
            ))}
          </Row>
        )}
      </Stack>
    </Phone>
  );
}

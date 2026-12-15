import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { filterServicesByName, telHref, whatsappHref } from "./links.ts";
import { regularAccessFormSchema, serviceFormSchema } from "./schemas.ts";

describe("serviceFormSchema", () => {
  it("accepts a valid provider payload", () => {
    const parsed = serviceFormSchema.safeParse({
      name: "Shinde Plumbing",
      category: "PLUMBING",
      phone: "+919876543210",
      whatsappNumber: "+919876543210",
    });
    assert.equal(parsed.success, true);
  });

  it("accepts household staff categories", () => {
    const parsed = serviceFormSchema.safeParse({
      name: "Ravi Cook",
      providerKind: "HOUSEHOLD_STAFF",
      category: "COOK",
      phone: "+919876543210",
      currentAddress: "Pune",
    });
    assert.equal(parsed.success, true);
  });

  it("rejects short names and invalid phones", () => {
    const parsed = serviceFormSchema.safeParse({
      name: "A",
      category: "OTHER",
      phone: "abc",
    });
    assert.equal(parsed.success, false);
  });
});

describe("regularAccessFormSchema", () => {
  it("requires schedule windows with end after start", () => {
    const ok = regularAccessFormSchema.safeParse({
      serviceProviderId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      unitId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      validFrom: "2026-12-15T00:00:00+05:30",
      validTo: "2027-01-15T00:00:00+05:30",
      schedule: [{ daysOfWeek: [1, 2], startTime: "08:00", endTime: "12:00" }],
    });
    assert.equal(ok.success, true);

    const bad = regularAccessFormSchema.safeParse({
      serviceProviderId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      unitId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      validFrom: "2026-12-15T00:00:00+05:30",
      validTo: "2027-01-15T00:00:00+05:30",
      schedule: [{ daysOfWeek: [1], startTime: "12:00", endTime: "08:00" }],
    });
    assert.equal(bad.success, false);
  });
});

describe("service link helpers", () => {
  it("builds tel and WhatsApp links from phone numbers", () => {
    assert.equal(telHref("+91 98765-43210"), "tel:+919876543210");
    assert.equal(whatsappHref("+91 98765-43210"), "https://wa.me/919876543210");
  });

  it("filters providers by name locally", () => {
    const items = [
      { name: "Shinde Plumbing" },
      { name: "Patil Electrical" },
    ];
    assert.deepEqual(filterServicesByName(items, "plumb"), [
      { name: "Shinde Plumbing" },
    ]);
  });
});

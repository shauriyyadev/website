import { createHmac, webcrypto } from "node:crypto";
import { describe, expect, it } from "vitest";

import { configuredPaymentProviders, paymentProviderByKey } from "@/config/site.config";
import { verifyStripeSignature } from "@/server/stripe";

// jsdom does not expose SubtleCrypto; the webhook verifier uses Web Crypto.
if (!globalThis.crypto?.subtle) {
  Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
}

const secret = "whsec_test_secret";
const raw = JSON.stringify({ id: "evt_1", type: "checkout.session.completed" });

function sign(timestamp: number): string {
  return createHmac("sha256", secret).update(`${timestamp}.${raw}`).digest("hex");
}

describe("Stripe webhook signatures", () => {
  it("accepts a current hex signature", async () => {
    const timestamp = Math.floor(Date.now() / 1000);
    expect(await verifyStripeSignature(raw, `t=${timestamp},v1=${sign(timestamp)}`, secret)).toBe(
      true,
    );
  });

  it("accepts one valid signature while a secret is rotated", async () => {
    const timestamp = Math.floor(Date.now() / 1000);
    const header = `t=${timestamp},v1=${"0".repeat(64)},v1=${sign(timestamp)}`;
    expect(await verifyStripeSignature(raw, header, secret)).toBe(true);
  });

  it("rejects a stale timestamp", async () => {
    const timestamp = Math.floor(Date.now() / 1000) - 3_600;
    expect(await verifyStripeSignature(raw, `t=${timestamp},v1=${sign(timestamp)}`, secret)).toBe(
      false,
    );
  });

  it("rejects the wrong secret and malformed headers", async () => {
    const timestamp = Math.floor(Date.now() / 1000);
    expect(
      await verifyStripeSignature(raw, `t=${timestamp},v1=${sign(timestamp)}`, "whsec_wrong"),
    ).toBe(false);
    expect(await verifyStripeSignature(raw, "garbage", secret)).toBe(false);
    expect(await verifyStripeSignature(raw, `t=${timestamp}`, secret)).toBe(false);
  });
});

describe("payment configuration", () => {
  it("exposes the configured US manual routes and hides blank gateways", () => {
    const keys = configuredPaymentProviders().map((provider) => provider.key);

    for (const key of ["ach", "zelle", "wire", "check", "cash"]) {
      expect(keys).toContain(key);
    }

    // Hosted gateways and lenders stay hidden until a URL or instructions exist,
    // so a fresh install never renders a dead pay button.
    for (const key of ["stripe", "paypal", "square", "authorize-net", "clover", "affirm"]) {
      expect(keys).not.toContain(key);
    }
  });

  it("looks providers up by key", () => {
    expect(paymentProviderByKey("check")?.name).toBe("Check");
    expect(paymentProviderByKey("missing")).toBeUndefined();
  });
});

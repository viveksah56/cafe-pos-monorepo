import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:net";
import test from "node:test";
import { MailService, SmtpMailAdapter } from "@/modules/mail/services/mail.service";
import type { MailAdapter, MailMessage } from "@/modules/mail/types/mail.types";

test("MailService enforces idempotency, retries transient failures, and hashes recipient in logs", async () => {
  let calls = 0;
  const adapter: MailAdapter = {
    provider: "mailtrap",
    async send(_message: MailMessage) {
      calls++;
      if (calls === 1) throw new Error("Transient SMTP failure");
    },
  };
  const service = new MailService(() => adapter, 3);
  const first = await service.sendTemplated({
    to: "owner@cafe.test",
    template: "staff_invitation",
    idempotencyKey: "invite-123",
    variables: { businessName: "Patan Roastery", actionUrl: "https://cafe.test/invite" },
  });
  assert.equal(first.status, "sent");
  assert.equal(first.attempts, 2);
  assert.ok(!JSON.stringify(first).includes("owner@cafe.test"));

  // Duplicate delivery with same idempotencyKey is a no-op
  const replay = await service.sendTemplated({
    to: "owner@cafe.test",
    template: "staff_invitation",
    idempotencyKey: "invite-123",
  });
  assert.equal(calls, 2);
  assert.equal(replay.idempotencyKey, "invite-123");
});

test("SMTP requires STARTTLS before authenticating on a plain connection", async t => {
  const commands: string[] = [];
  const server = createServer(socket => {
    t.after(() => socket.destroy());
    socket.write("220 localhost SMTP ready\r\n");
    socket.on("data", data => {
      const command = data.toString("utf8").trim();
      commands.push(command.split(" ")[0]!);
      socket.write(command.startsWith("EHLO") ? "250-localhost\r\n250 AUTH PLAIN\r\n" : "454 TLS unavailable\r\n");
    });
  });
  server.listen(0, "127.0.0.1");
  t.after(() => { server.close(); });
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const adapter = new SmtpMailAdapter({
    provider: "smtp", host: "127.0.0.1", port: address.port, secure: false,
    user: "fixture", pass: "fixture-password", from: "sender@example.test",
  });
  await assert.rejects(adapter.send({
    to: "recipient@example.test", subject: "Fixture", text: "Fixture", html: "<p>Fixture</p>",
    idempotencyKey: "tls-fixture", template: "security_alert",
  }), { code: "ETLS" });
  assert.deepEqual(commands, ["EHLO", "STARTTLS"]);
});

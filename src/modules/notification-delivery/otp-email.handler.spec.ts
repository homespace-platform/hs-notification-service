import { jest } from '@jest/globals';
import { OtpEmailHandler } from './otp-email.handler';

type Mail = { to: string; subject: string; html?: string; text?: string };
const NOW = Date.parse('2026-12-17T10:00:00Z');
const config = { getOrThrow: () => 'https://homespace.id.vn' } as never;
const event = (over: Record<string, unknown> = {}) =>
  Buffer.from(
    JSON.stringify({
      eventType: 'OTP_EMAIL_REQUESTED',
      recipientId: 'u1',
      code: '123456',
      purpose: 'xem thông tin nhạy cảm',
      ttlMinutes: 5,
      expiresAt: '2026-12-17T10:05:00Z',
      ...over,
    }),
  );

function build(opts: { enabled?: boolean; emails?: Record<string, string> } = {}) {
  const sendEmail = jest.fn<(m: Mail) => Promise<string>>().mockResolvedValue('id');
  const resolve = jest.fn<(ids: string[]) => Promise<Map<string, string>>>().mockResolvedValue(
    new Map(Object.entries(opts.emails ?? { u1: 'a@b.vn' })),
  );
  const handler = new OtpEmailHandler(
    { enabled: opts.enabled ?? true, sendEmail } as never,
    { resolve } as never,
    config,
  );
  return { handler, sendEmail, resolve };
}

describe('OtpEmailHandler', () => {
  it('mails the code to the address the directory returns', async () => {
    const { handler, sendEmail, resolve } = build();
    expect(await handler.handle(event(), NOW)).toBe(true);
    expect(resolve).toHaveBeenCalledWith(['u1']);
    const mail = sendEmail.mock.calls[0]![0];
    expect(mail.to).toBe('a@b.vn');
    expect(mail.subject).toContain('123456');
    expect(mail.html).toContain('123456');
    expect(mail.text).toContain('xem thông tin nhạy cảm');
  });

  it('leaves ordinary notification events alone', async () => {
    const { handler, sendEmail } = build();
    expect(await handler.handle(Buffer.from('{"eventType":"KYC_VERIFIED"}'), NOW)).toBe(false);
    expect(await handler.handle(Buffer.from('not json'), NOW)).toBe(false);
    expect(await handler.handle(null, NOW)).toBe(false);
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('drops expired and malformed codes without mailing', async () => {
    const { handler, sendEmail } = build();
    expect(await handler.handle(event({ expiresAt: '2026-12-17T09:59:00Z' }), NOW)).toBe(true);
    expect(await handler.handle(event({ code: '12' }), NOW)).toBe(true);
    expect(await handler.handle(event({ ttlMinutes: 99 }), NOW)).toBe(true);
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('does not throw when the user has no address or the mail fails', async () => {
    const none = build({ emails: {} });
    expect(await none.handler.handle(event(), NOW)).toBe(true);
    expect(none.sendEmail).not.toHaveBeenCalled();

    const failing = build();
    failing.sendEmail.mockRejectedValue(new Error('boom'));
    expect(await failing.handler.handle(event(), NOW)).toBe(true);

    const off = build({ enabled: false });
    expect(await off.handler.handle(event(), NOW)).toBe(true);
    expect(off.sendEmail).not.toHaveBeenCalled();
  });
});

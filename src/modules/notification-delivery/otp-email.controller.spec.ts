import { jest } from '@jest/globals';
import { ServiceUnavailableException } from '@nestjs/common';
import { OtpEmailController } from './otp-email.controller';

const config = { getOrThrow: () => 'https://homespace.id.vn' } as never;
const dto = { to: 'a@b.vn', code: '123456', purpose: 'xem thông tin nhạy cảm', ttlMinutes: 5 };

describe('OtpEmailController', () => {
  it('sends the code in the subject and body and stores nothing', async () => {
    const sendEmail = jest.fn<(m: { to: string; subject: string; html?: string; text?: string }) => Promise<string>>().mockResolvedValue('id');
    const controller = new OtpEmailController({ enabled: true, sendEmail } as never, config);
    await controller.send(dto);
    const mail = sendEmail.mock.calls[0]![0];
    expect(mail.to).toBe('a@b.vn');
    expect(mail.subject).toContain('123456');
    expect(mail.html).toContain('123456');
    expect(mail.text).toContain('xem thông tin nhạy cảm');
  });

  it('fails closed when the email channel is off', async () => {
    const controller = new OtpEmailController({ enabled: false, sendEmail: jest.fn() } as never, config);
    await expect(controller.send(dto)).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { renderEmail } from './email/render-email';
import { EmailProvider } from './email.provider';
import { UserEmailDirectory } from './user-email.directory';

export const OTP_EVENT_TYPE = 'OTP_EMAIL_REQUESTED';

interface OtpEvent {
  recipientId: string;
  code: string;
  /** Short phrase after "để", e.g. "xem thông tin nhạy cảm". */
  purpose: string;
  ttlMinutes: number;
  expiresAt: number;
}

/**
 * One-time-code emails ride the notification events topic but are not notifications: nothing is stored, queued,
 * retried or shown in the inbox, and the code is never logged. Expired events (replay, backlog) are dropped.
 */
@Injectable()
export class OtpEmailHandler {
  private readonly logger = new Logger(OtpEmailHandler.name);

  constructor(
    private readonly provider: EmailProvider,
    private readonly directory: UserEmailDirectory,
    private readonly config: ConfigService,
  ) {}

  /** True when the message was an OTP event (handled or dropped on purpose); false means it is an ordinary notification event. */
  async handle(value: Buffer | null, now = Date.now()): Promise<boolean> {
    const event = this.parse(value);
    if (event === undefined) return false;
    if (event === null || event.expiresAt <= now) return true;
    try {
      if (!this.provider.enabled) throw new Error('email channel disabled');
      const to = (await this.directory.resolve([event.recipientId])).get(event.recipientId);
      if (!to) return true;
      const { html, text } = renderEmail({
        template: 'system/broadcast',
        baseUrl: this.config.getOrThrow<string>('MAIL_APP_BASE_URL'),
        category: 'Bảo mật tài khoản',
        preheader: `Mã xác thực HomeSpace: ${event.code}`,
        heading: 'Mã xác thực HomeSpace',
        badge: { label: 'Bảo mật', tone: 'primary' },
        bodyParagraphs: [
          `Dùng mã dưới đây để ${event.purpose}. Mã có hiệu lực trong ${event.ttlMinutes} phút và chỉ dùng được một lần.`,
        ],
        detailRows: [['Mã xác thực', event.code]],
        footerNote:
          'Nếu bạn không yêu cầu mã này, hãy bỏ qua email và không chia sẻ mã cho bất kỳ ai, kể cả nhân viên HomeSpace.',
      });
      await this.provider.sendEmail({
        to,
        subject: `Mã xác thực HomeSpace: ${event.code}`,
        html,
        text,
      });
    } catch (error) {
      // A late retry of a code that expires in minutes is useless; the user simply asks for a new one.
      this.logger.warn(`OTP email not sent (${(error as Error).message})`);
    }
    return true;
  }

  /** undefined: not an OTP event. null: an OTP event that is malformed. */
  private parse(value: Buffer | null): OtpEvent | null | undefined {
    if (!value) return undefined;
    let raw: Record<string, unknown>;
    try {
      raw = JSON.parse(value.toString('utf8')) as Record<string, unknown>;
    } catch {
      return undefined;
    }
    if (raw?.eventType !== OTP_EVENT_TYPE) return undefined;
    const { recipientId, code, purpose, ttlMinutes } = raw;
    const expiresAt = Date.parse(String(raw.expiresAt));
    if (
      typeof recipientId !== 'string' || !recipientId || recipientId.length > 128 ||
      typeof code !== 'string' || !/^\d{6}$/.test(code) ||
      typeof purpose !== 'string' || !purpose || purpose.length > 80 ||
      !Number.isInteger(ttlMinutes) || (ttlMinutes as number) < 1 || (ttlMinutes as number) > 30 ||
      Number.isNaN(expiresAt)
    ) {
      this.logger.warn('Malformed OTP event dropped');
      return null;
    }
    return { recipientId, code, purpose, ttlMinutes: ttlMinutes as number, expiresAt };
  }
}

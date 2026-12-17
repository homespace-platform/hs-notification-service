import {
  Body,
  Controller,
  HttpCode,
  Post,
  ServiceUnavailableException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IsEmail, IsInt, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { ApiResponseDto } from '../../common/dto/api-response.dto';
import { GatewayAuthenticationGuard } from '../authentication/presentation/guards/gateway-authentication.guard';
import { renderEmail } from './email/render-email';
import { EmailProvider } from './email.provider';

export class OtpEmailDto {
  @IsEmail()
  to: string;

  @Matches(/^\d{6}$/)
  code: string;

  /** Short phrase after "để", e.g. "xem thông tin nhạy cảm". */
  @IsString()
  @MaxLength(80)
  purpose: string;

  @IsInt()
  @Min(1)
  @Max(30)
  ttlMinutes: number;
}

/**
 * Core-only (Gateway blocks /internal): sends a one-time code at once. Nothing is stored, queued or put in the
 * notification inbox, and the code is never logged.
 */
@Controller('internal/otp-email')
@UseGuards(GatewayAuthenticationGuard)
export class OtpEmailController {
  constructor(
    private readonly provider: EmailProvider,
    private readonly config: ConfigService,
  ) {}

  @Post()
  @HttpCode(200)
  async send(@Body() dto: OtpEmailDto): Promise<ApiResponseDto<null>> {
    if (!this.provider.enabled) throw new ServiceUnavailableException('Email channel disabled');
    const { html, text } = renderEmail({
      template: 'system/broadcast',
      baseUrl: this.config.getOrThrow<string>('MAIL_APP_BASE_URL'),
      category: 'Bảo mật tài khoản',
      preheader: `Mã xác thực HomeSpace: ${dto.code}`,
      heading: 'Mã xác thực HomeSpace',
      badge: { label: 'Bảo mật', tone: 'primary' },
      bodyParagraphs: [
        `Dùng mã dưới đây để ${dto.purpose}. Mã có hiệu lực trong ${dto.ttlMinutes} phút và chỉ dùng được một lần.`,
      ],
      detailRows: [['Mã xác thực', dto.code]],
      footerNote: 'Nếu bạn không yêu cầu mã này, hãy bỏ qua email và không chia sẻ mã cho bất kỳ ai, kể cả nhân viên HomeSpace.',
    });
    await this.provider.sendEmail({
      to: dto.to,
      subject: `Mã xác thực HomeSpace: ${dto.code}`,
      html,
      text,
    });
    return new ApiResponseDto({ message: 'Sent' });
  }
}

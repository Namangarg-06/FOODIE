import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { VerificationPurpose } from '@biteroute/db';

export interface DeliveryResult {
  channel: 'EMAIL' | 'SMS';
  delivered: boolean;
  provider: string;
}

/**
 * Handles delivering verification & password-reset OTPs.
 *
 * Security rules:
 *  - Never hardcodes OTP values.
 *  - Never returns plaintext OTPs to HTTP callers.
 *  - Never logs plaintext OTPs.
 *  - In production, refuses to fake delivery if SMTP/SMS is unconfigured (503).
 *  - In local development, Mailpit SMTP (started via `pnpm infra:up`) lets you
 *    inspect real verification emails at http://localhost:8025.
 */
@Injectable()
export class VerificationDeliveryService {
  private readonly logger = new Logger(VerificationDeliveryService.name);

  constructor(private readonly configService: ConfigService) {}

  async sendEmailOtp(
    email: string,
    otp: string,
    purpose: VerificationPurpose,
  ): Promise<DeliveryResult> {
    const host = this.configService.get<string>('SMTP_HOST');
    const port = this.configService.get<number>('SMTP_PORT', 1025);
    const user = this.configService.get<string>('SMTP_USER');
    const pass = this.configService.get<string>('SMTP_PASS');
    const from = this.configService.get<string>(
      'EMAIL_FROM',
      'noreply@biteroute.local',
    );
    const nodeEnv = this.configService.get<string>('NODE_ENV', 'development');

    if (!host) {
      if (nodeEnv === 'production') {
        throw new ServiceUnavailableException(
          'Email verification provider (SMTP) is not configured.',
        );
      }
      this.logger.warn(
        `SMTP_HOST not configured. Email OTP for purpose=${purpose} could not be dispatched. Start Mailpit via "pnpm infra:up" or configure SMTP_HOST.`,
      );
      return { channel: 'EMAIL', delivered: false, provider: 'UNCONFIGURED' };
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      ...(user && pass ? { auth: { user, pass } } : {}),
    });

    const subjectMap: Record<VerificationPurpose, string> = {
      [VerificationPurpose.EMAIL_VERIFICATION]: 'Verify your BiteRoute email',
      [VerificationPurpose.PHONE_VERIFICATION]: 'BiteRoute verification code',
      [VerificationPurpose.LOGIN_OTP]: 'Your BiteRoute login code',
      [VerificationPurpose.PASSWORD_RESET]: 'Reset your BiteRoute password',
    };

    await transporter.sendMail({
      from,
      to: email,
      subject: subjectMap[purpose],
      text: `Your BiteRoute verification code is: ${otp}\nThis code expires in 10 minutes. If you did not request this, please ignore this email.`,
    });

    this.logger.log(`Email OTP dispatched for purpose=${purpose} via SMTP.`);
    return { channel: 'EMAIL', delivered: true, provider: 'SMTP' };
  }

  async sendSmsOtp(
    _phone: string,
    _otp: string,
    purpose: VerificationPurpose,
  ): Promise<DeliveryResult> {
    const provider = this.configService.get<string>('SMS_PROVIDER');
    const nodeEnv = this.configService.get<string>('NODE_ENV', 'development');

    if (!provider) {
      if (nodeEnv === 'production') {
        throw new ServiceUnavailableException(
          'SMS verification provider is not configured. Configure SMS_PROVIDER (e.g., Twilio or MSG91).',
        );
      }
      this.logger.warn(
        `SMS_PROVIDER is not configured. Phone OTP for purpose=${purpose} was generated & hashed in DB, but SMS was NOT sent. Configure Twilio/MSG91 to deliver real SMS.`,
      );
      return { channel: 'SMS', delivered: false, provider: 'UNCONFIGURED' };
    }

    // Real provider adapters (Twilio / MSG91 / AWS SNS) plug in here once keys are configured.
    throw new ServiceUnavailableException(
      `SMS provider adapter "${provider}" is not yet wired. Please configure a supported adapter.`,
    );
  }
}

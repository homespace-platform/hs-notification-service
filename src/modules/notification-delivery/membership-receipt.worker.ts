import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { EurekaDiscoveryService } from '../../infrastructure/discovery/eureka-discovery.service';
import { NotificationDocument } from '../notification/infrastructure/notification.schema';
import { CORE_APP_NAME } from './user-email.directory';

/** Acknowledge in-app storage independently of Kafka offsets, email, push and read status. */
@Injectable()
export class MembershipReceiptWorker implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MembershipReceiptWorker.name);
  private timer?: ReturnType<typeof setInterval>;
  private busy = false;

  constructor(
    @InjectModel(NotificationDocument.name) private readonly model: Model<NotificationDocument>,
    private readonly config: ConfigService,
    private readonly discovery: EurekaDiscoveryService,
  ) {}

  onModuleInit(): void {
    if (this.config.get<boolean>('KAFKA_ENABLED') !== true) return;
    this.timer = setInterval(() => void this.drain(), 5000);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    clearInterval(this.timer);
  }

  async drain(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      for (let i = 0; i < 20; i++) {
        // A crashed worker leaves a lease that expires. Repeated callbacks are safe in Core.
        const row = await this.model.findOneAndUpdate(
          { membershipAckDueAt: { $lte: new Date() } },
          { $set: { membershipAckDueAt: new Date(Date.now() + 30_000) } },
          { sort: { membershipAckDueAt: 1 }, projection: { sourceEventId: 1, recipientId: 1, metadata: 1 } },
        ).lean().exec();
        if (!row) return;
        const base = await this.discovery.resolve(CORE_APP_NAME);
        const response = await fetch(base + '/internal/membership-notifications/stored', {
          method: 'POST',
          redirect: 'error',
          headers: {
            'Content-Type': 'application/json',
            'X-Internal-Secret': this.config.getOrThrow<string>('GATEWAY_INTERNAL_SECRET'),
          },
          body: JSON.stringify({
            eventId: row.sourceEventId,
            orderId: row.metadata?.orderId,
            recipientId: row.recipientId,
          }),
          signal: AbortSignal.timeout(5000),
        });
        if (response.status !== 204) throw new Error('Unexpected receipt status');
        await this.model.updateOne({ _id: row._id }, { $unset: { membershipAckDueAt: 1 } }).exec();
      }
    } catch {
      this.discovery.forget(CORE_APP_NAME);
      this.logger.warn('Membership notification storage receipt deferred');
    } finally {
      this.busy = false;
    }
  }
}

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NotificationDeliveryModule } from '../notification-delivery/notification-delivery.module';
import { NotificationModule } from '../notification/notification.module';
import { NotificationEventsConsumer } from './notification-events.consumer';

@Module({
  imports: [ConfigModule, NotificationModule, NotificationDeliveryModule],
  providers: [NotificationEventsConsumer],
  exports: [NotificationEventsConsumer],
})
export class NotificationEventsModule {}

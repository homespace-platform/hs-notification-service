import { jest } from '@jest/globals';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { createConnection } from 'mongoose';
import type { EurekaDiscoveryService } from '../../infrastructure/discovery/eureka-discovery.service';
import { parseNotificationEvent, renderNotification } from '../notification-events/notification-event';
import { MongoNotificationRepository } from '../notification/infrastructure/mongo-notification.repository';
import { NotificationDocument, NotificationSchema } from '../notification/infrastructure/notification.schema';
import { MembershipReceiptWorker } from './membership-receipt.worker';

const uri = process.env.TEST_MONGODB_URI;
const integration = uri && /^mongodb:\/\/127[.]0[.]0[.]1:\d+\//.test(uri) ? it : it.skip;

integration('stores the receipt with each new membership notification and retries a lost acknowledgement', async () => {
  const connection = await createConnection(uri!, { dbName: 'notification_receipt_test_' + randomUUID().replaceAll('-', '') }).asPromise();
  const request = jest.spyOn(globalThis, 'fetch')
    .mockRejectedValueOnce(new Error('lost response'))
    .mockImplementation(async () => new Response(null, { status: 204 }));
  try {
    const model = connection.model<NotificationDocument>(NotificationDocument.name, NotificationSchema);
    const repository = new MongoNotificationRepository(model);
    await repository.onModuleInit();
    const discovery = { resolve: async () => 'http://127.0.0.1', forget: jest.fn() } as unknown as EurekaDiscoveryService;
    const worker = new MembershipReceiptWorker(model, new ConfigService({ GATEWAY_INTERNAL_SECRET: 'test' }), discovery);
    const orderId = 'a'.repeat(32);
    const notification = (eventType: string) => renderNotification(parseNotificationEvent(Buffer.from(JSON.stringify({
      eventId: randomUUID(), eventType, version: 1, occurredAt: new Date().toISOString(), recipients: ['owner'],
      data: { orderId, amount: 49000, ...(eventType === 'MEMBERSHIP_OVERPAYMENT_RECEIVED' ? { overpaymentId: 'b'.repeat(32) } : {}) },
    }))), 'owner');
    const item = notification('MEMBERSHIP_ACTIVATED');
    const results = await Promise.all([repository.insertIfAbsent(item), repository.insertIfAbsent(item)]);
    expect(results.filter(result => result.created)).toHaveLength(1);
    expect(results[0].record).not.toHaveProperty('membershipAckDueAt');
    await worker.drain();
    expect(await model.countDocuments({ membershipAckDueAt: { $exists: true } })).toBe(1);
    await worker.drain();
    expect(request).toHaveBeenCalledTimes(1);
    await model.updateOne({ sourceEventId: item.sourceEventId }, { $set: { membershipAckDueAt: new Date(0) } });
    await worker.drain();
    expect(request).toHaveBeenCalledTimes(2);
    for (const [url, init] of request.mock.calls) {
      expect(url).toBe('http://127.0.0.1/internal/membership-notifications/stored');
      expect(init?.headers).toMatchObject({ 'X-Internal-Secret': 'test' });
      expect(JSON.parse(String(init?.body))).toEqual({ eventId: item.sourceEventId, orderId, recipientId: 'owner' });
    }
    await repository.insertIfAbsent(item);
    await repository.insertIfAbsent({ ...item, type: 'MEMBERSHIP_PAYMENT_REVIEW', sourceEventId: randomUUID() });
    const extra = notification('MEMBERSHIP_OVERPAYMENT_RECEIVED');
    await repository.insertIfAbsent(extra);
    await worker.drain();
    expect(request).toHaveBeenCalledTimes(3);
    expect(JSON.parse(String(request.mock.calls[2][1]?.body)).eventId).toBe(extra.sourceEventId);
    expect(await model.countDocuments({ membershipAckDueAt: { $exists: true } })).toBe(0);
  } finally {
    request.mockRestore();
    await connection.close();
  }
});

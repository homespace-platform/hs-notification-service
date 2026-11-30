import { NOTIFICATION_CATEGORIES } from '../notification/domain/notification.model';
import { isSafeActionPath } from '../notification/domain/notification-content';
import { parseNotificationEvent, renderNotification } from './notification-event';

const priorities: Record<string, string> = {
  PRICE_NEGOTIATION_SUBMITTED: 'HIGH', PRICE_NEGOTIATION_ACCEPTED: 'HIGH', PRICE_NEGOTIATION_REJECTED: 'NORMAL',
  PRICE_NEGOTIATION_AUTO_REJECTED: 'NORMAL', PRICE_NEGOTIATION_EXPIRED: 'NORMAL',
};
const types = Object.keys(priorities);
const negotiationId = '22222222-2222-4222-8222-222222222222';
const parse = (type: string, data: unknown) => parseNotificationEvent(Buffer.from(JSON.stringify({
  eventId: 'event-negotiation-1', eventType: type, version: 1, occurredAt: '2026-11-30T00:00:00.000Z', recipients: ['user'], data,
})));

describe('price negotiation notifications', () => {
  it.each(types)('%s renders for both sides with the negotiation deep link', (type) => {
    expect(NOTIFICATION_CATEGORIES).toContain('PRICE_NEGOTIATION');
    for (const recipientSide of ['OWNER', 'RENTER']) {
      for (const listingTitle of [undefined, ' Căn hộ thử nghiệm ']) {
        const rendered = renderNotification(parse(type, { negotiationId, recipientSide, ...(listingTitle ? { listingTitle } : {}) }), 'user');
        expect(rendered.category).toBe('PRICE_NEGOTIATION');
        expect(rendered.type).toBe(type);
        expect(rendered.priority).toBe(priorities[type]);
        expect(rendered.metadata).toEqual({ negotiationId, recipientSide });
        expect(rendered.actionPath).toBe(`/dashboard/rental-requests${recipientSide === 'RENTER' ? '/my-requests' : ''}?negotiationId=${negotiationId}`);
        expect(isSafeActionPath(rendered.actionPath)).toBe(true);
        if (listingTitle) expect(rendered.body).toContain('Tin: Căn hộ thử nghiệm.');
        else expect(rendered.body).not.toContain('Tin:');
      }
    }
  });

  it.each(types)('%s rejects missing, malformed or extra producer data', (type) => {
    const valid = { negotiationId, recipientSide: 'OWNER' };
    for (const data of [
      { negotiationId }, { recipientSide: 'OWNER' }, { requestId: negotiationId, recipientSide: 'OWNER' },
      ...[null, '', 42, '../id', 'a/b', 'x'.repeat(201)].map(negotiationId => ({ ...valid, negotiationId })),
      ...[null, '', 'ADMIN', 'owner', 12].map(recipientSide => ({ ...valid, recipientSide })),
      ...[null, '', '<secret>', 'x'.repeat(121)].map(listingTitle => ({ ...valid, listingTitle })),
      ...['amount', 'price', 'reason', 'requestId', 'url'].map(key => ({ ...valid, [key]: 'private' })),
    ]) expect(() => parse(type, data)).toThrow('Invalid notification event');
    expect(() => parse('PRICE_NEGOTIATION_UNKNOWN', valid)).toThrow('Invalid notification event');
  });
});

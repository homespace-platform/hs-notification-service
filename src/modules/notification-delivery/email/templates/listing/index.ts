import { type CategoryEmails, subjectOf } from '../../email-spec';
import { renderEmail } from '../../render-email';

export const listingEmails: CategoryEmails = {
  LISTING_STATUS_CHANGED: {
    policy: 'OPT_IN',
    render: ({ baseUrl, body, actionUrl }) => ({
      subject: subjectOf('Tin đăng của bạn đã bị khóa do vi phạm'),
      ...renderEmail({
        template: 'listing/violation',
        baseUrl,
        category: 'Tin đăng',
        preheader: 'Mở chi tiết tin đăng để xem lý do khóa tin.',
        heading: 'Tin đăng đã bị khóa',
        badge: { label: 'Vi phạm quy định', tone: 'danger' },
        bodyParagraphs: [body],
        cta: { label: 'Xem lý do khóa tin', url: actionUrl },
      }),
    }),
  },
};

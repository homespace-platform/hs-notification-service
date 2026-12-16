import type {
  NewNotification,
  NotificationCategory,
  NotificationPriority,
} from '../notification/domain/notification.model';
import { isSafeActionPath } from '../notification/domain/notification-content';

// Neutral copy: every type can reach either side; producer sends no reason/date/amount.
// Contract detail landing (/dashboard/contracts/{id}) keeps ?tab= and resolves the viewer's side itself.
const contractPath = (id: string, tab: string) => `/dashboard/contracts/${encodeURIComponent(id)}?tab=${tab}`;
const settlementPath = (id: string) => `/dashboard/invoices/${encodeURIComponent(id)}?section=deposit`;
// Unilateral termination notices are handled on the overdue invoice (monthly section), not in the end tab.
const unilateralTypes = new Set(['TERMINATION_NOTICE_ISSUED', 'TERMINATION_REVIEW_REQUESTED', 'TERMINATION_REVIEW_APPROVED', 'TERMINATION_NOTICE_CANCELLED']);

// Display-only urgency (no delivery/preference effect): overdue/blocked = URGENT, due/signing/response needed = HIGH.
const priorities: Record<string, NotificationPriority> = {
  PAYMENT_OBLIGATION_OVERDUE: 'URGENT', PAYMENT_OVERDUE: 'URGENT', INVOICE_OVERDUE: 'URGENT', SETTLEMENT_PAYMENT_OVERDUE: 'URGENT',
  TERMINATION_NOTICE_ISSUED: 'URGENT', ACCOUNT_DISABLED: 'URGENT', SYSTEM_INCIDENT_OPENED: 'URGENT',
  PAYMENT_DUE_SOON: 'HIGH', PAYMENT_REFUND_AUTO_CONFIRM_SOON: 'HIGH', PAYMENT_RECEIPT_AUTO_CONFIRM_SOON: 'HIGH', PAYMENT_RECEIPT_AUTO_CONFIRMED: 'HIGH', AGREEMENT_SIGNING_DUE_SOON: 'HIGH', PAYMENT_REQUEST_CREATED: 'HIGH', PAYMENT_TRANSFER_REPORTED: 'HIGH',
  INVOICE_PAYMENT_REMINDER: 'HIGH', INVOICE_METER_REMINDER: 'HIGH', INVOICE_ISSUED: 'HIGH', INVOICE_OVERDUE_ACTION_REQUIRED: 'HIGH',
  AGREEMENT_REVIEW_READY: 'HIGH', AGREEMENT_SIGNING_TURN: 'HIGH', AGREEMENT_SIGNATURE_NEEDS_REVIEW: 'HIGH', CONTRACT_AWAITING_SIGNATURE: 'HIGH',
  SETTLEMENT_RESPONSE_NEEDED: 'HIGH', SETTLEMENT_RESPONSE_OVERDUE: 'HIGH', TERMINATION_REVIEW_REQUESTED: 'HIGH',
  RENTAL_DEFAULT_NOTICE_ISSUED: 'HIGH', KYC_RETRY_REQUIRED: 'HIGH',
  PRICE_NEGOTIATION_SUBMITTED: 'HIGH', PRICE_NEGOTIATION_ACCEPTED: 'HIGH',
};

const rental = (title: string, body: string) =>
  ['RENTAL_REQUEST', title, body, 'requestId'] as const;

const negotiation = (title: string, body: string) =>
  ['PRICE_NEGOTIATION', title, body, 'negotiationId'] as const;

const templates = {
  PRICE_NEGOTIATION_SUBMITTED: negotiation('Có đề xuất giá thuê mới', 'Một người thuê đã đề xuất mức giá thuê thấp hơn cho tin đăng của bạn. Vui lòng mở đề xuất để xem và phản hồi.'),
  PRICE_NEGOTIATION_ACCEPTED: negotiation('Đề xuất giá thuê đã được chấp nhận', 'Chủ nhà đã chấp nhận đề xuất giá thuê của bạn. Giá của tin đăng nay theo mức giá bạn đề xuất. Bạn có thể gửi yêu cầu thuê ngay.'),
  PRICE_NEGOTIATION_REJECTED: negotiation('Đề xuất giá thuê bị từ chối', 'Chủ nhà đã từ chối đề xuất giá thuê của bạn. Mở đề xuất để xem lý do.'),
  PRICE_NEGOTIATION_AUTO_REJECTED: negotiation('Đề xuất giá thuê không được chọn', 'Chủ nhà đã chấp nhận một đề xuất khác cho cùng tin đăng nên đề xuất của bạn đã bị từ chối. Mở đề xuất để xem lý do.'),
  PRICE_NEGOTIATION_EXPIRED: negotiation('Đề xuất giá thuê đã hết hiệu lực', 'Đề xuất giá thuê đã hết hiệu lực vì chưa được chủ nhà phản hồi kịp thời hoặc tin đăng không còn nhận đề xuất giá.'),
  RENTAL_REQUEST_SUBMITTED: rental('Yêu cầu thuê đã được gửi', 'Một yêu cầu thuê đã được gửi.'),
  RENTAL_REQUEST_ACCEPTED: rental('Yêu cầu thuê đã được chấp nhận', 'Yêu cầu thuê đã được chấp nhận. Vui lòng mở yêu cầu để xem bước tiếp theo.'),
  RENTAL_REQUEST_REJECTED: rental('Yêu cầu thuê bị từ chối', 'Yêu cầu thuê đã bị từ chối.'),
  RENTAL_REQUEST_AUTO_REJECTED: rental('Yêu cầu thuê không được chọn', 'Yêu cầu thuê đã bị từ chối tự động vì một yêu cầu thuê khác đã được chọn.'),
  RENTAL_REQUEST_CANCELLED: rental('Yêu cầu thuê đã bị hủy', 'Yêu cầu thuê đã bị hủy.'),
  RENTAL_REQUEST_EXPIRED: rental('Yêu cầu thuê hết hạn phản hồi', 'Yêu cầu thuê đã hết hạn vì không được phản hồi kịp thời.'),
  RENTAL_HOLD_EXPIRED: rental('Thời gian giữ chỗ đã hết', 'Thời gian giữ chỗ cho yêu cầu thuê đã hết hạn.'),
  RENTAL_CANCELLATION_REQUESTED: rental('Có yêu cầu hủy thuê', 'Một yêu cầu hủy thuê đã được gửi. Vui lòng mở yêu cầu để xem chi tiết.'),
  RENTAL_CANCELLATION_REFUND_PENDING: rental('Hủy thuê đang chờ hoàn tiền', 'Yêu cầu hủy thuê đang chờ xử lý hoàn tiền. Việc hủy thuê và hoàn tiền chưa hoàn tất.'),
  RENTAL_CANCELLATION_REJECTED: rental('Yêu cầu hủy thuê bị từ chối', 'Yêu cầu hủy thuê đã bị từ chối.'),
  RENTAL_CANCELLATION_WITHDRAWN: rental('Yêu cầu hủy thuê đã được rút lại', 'Yêu cầu hủy thuê đã được rút lại.'),
  RENTAL_CANCELLATION_DISPUTED: rental('Yêu cầu hủy thuê bị phản đối', 'Yêu cầu hủy thuê đã bị phản đối. Đây chưa phải kết quả giải quyết khiếu nại.'),
  RENTAL_START_CHANGE_REQUESTED: rental('Có yêu cầu đổi ngày bắt đầu thuê', 'Một yêu cầu đổi ngày bắt đầu thuê đã được gửi. Vui lòng mở yêu cầu để xem chi tiết.'),
  RENTAL_START_CHANGE_APPROVED: rental('Đổi ngày bắt đầu thuê được chấp nhận', 'Yêu cầu đổi ngày bắt đầu thuê đã được chấp nhận.'),
  RENTAL_START_CHANGE_REJECTED: rental('Đổi ngày bắt đầu thuê bị từ chối', 'Yêu cầu đổi ngày bắt đầu thuê đã bị từ chối.'),
  RENTAL_START_CHANGE_WITHDRAWN: rental('Yêu cầu đổi ngày bắt đầu thuê đã được rút lại', 'Yêu cầu đổi ngày bắt đầu thuê đã được rút lại.'),
  RENTAL_START_CHANGE_EXPIRED: rental('Yêu cầu đổi ngày bắt đầu thuê đã hết hạn', 'Yêu cầu đổi ngày bắt đầu thuê đã hết hạn.'),
  RENTAL_SIGNING_WINDOW_REOPENED: rental('Thời gian ký hợp đồng được mở lại', 'Thời gian ký hợp đồng đã được mở lại. Hợp đồng chưa được ký.'),
  RENTAL_HOLD_EXTENDED: rental('Thời gian giữ chỗ được gia hạn', 'Thời gian giữ chỗ cho yêu cầu thuê đã được gia hạn.'),
  RENTAL_DEFAULT_NOTICE_ISSUED: rental('Có thông báo về yêu cầu thuê', 'Một thông báo liên quan đến yêu cầu thuê đã được phát hành. Vui lòng mở yêu cầu để xem hạn xử lý hiện tại.'),
  RENTAL_DEFAULT_DISPUTED: rental('Thông báo về yêu cầu thuê bị phản đối', 'Thông báo liên quan đến yêu cầu thuê đã bị phản đối. Vui lòng mở yêu cầu để xem hạn xử lý hiện tại.'),
  RENTAL_REQUEST_CANCELLED_BY_SYSTEM: rental('Yêu cầu thuê bị hủy bởi hệ thống', 'Yêu cầu thuê đã bị hệ thống hủy.'),
  RENTAL_RESUME_REQUESTED: rental('Có yêu cầu tiếp tục thuê', 'Một yêu cầu tiếp tục yêu cầu thuê đã được gửi. Vui lòng mở yêu cầu để xem chi tiết.'),
  RENTAL_RESUMED: rental('Yêu cầu thuê đã được tiếp tục', 'Yêu cầu thuê đã được tiếp tục. Hợp đồng chưa được ký.'),
  RENTAL_RESUME_REJECTED: rental('Yêu cầu tiếp tục thuê bị từ chối', 'Yêu cầu tiếp tục yêu cầu thuê đã bị từ chối.'),
  RENTAL_RESUME_WITHDRAWN: rental('Yêu cầu tiếp tục thuê đã được rút lại', 'Yêu cầu tiếp tục yêu cầu thuê đã được rút lại.'),
  LISTING_APPROVED: [
    'LISTING',
    'Tin đăng đã được duyệt',
    'Tin đăng của bạn đã được duyệt.',
    'listingId',
  ],
  LISTING_REJECTED: [
    'LISTING',
    'Tin đăng chưa được duyệt',
    'Tin đăng của bạn cần được chỉnh sửa.',
    'listingId',
  ],
  LISTING_CREATED: [
    'LISTING',
    'Tin đăng đã được tạo',
    'Một tin đăng mới đã được tạo cho bạn.',
    'listingId',
  ],
  LISTING_UPDATED: [
    'LISTING',
    'Tin đăng đã được cập nhật',
    'Nội dung tin đăng của bạn đã được cập nhật.',
    'listingId',
  ],
  LISTING_EDIT_APPROVED: [
    'LISTING',
    'Chỉnh sửa tin đăng đã được duyệt',
    'Yêu cầu chỉnh sửa tin đăng của bạn đã được duyệt.',
    'listingId',
  ],
  LISTING_EDIT_REJECTED: [
    'LISTING',
    'Chỉnh sửa tin đăng chưa được duyệt',
    'Yêu cầu chỉnh sửa tin đăng của bạn chưa được duyệt. Vui lòng mở tin đăng để xem chi tiết.',
    'listingId',
  ],
  LISTING_STATUS_CHANGED: [
    'LISTING',
    'Trạng thái tin đăng đã thay đổi',
    'Trạng thái tin đăng của bạn đã thay đổi.',
    'listingId',
  ],
  LISTING_EXPIRED: [
    'LISTING',
    'Thời hạn đăng tin đã kết thúc',
    'Thời hạn đăng tin của bạn đã kết thúc, kể cả khi tin đang có chỉnh sửa chờ duyệt.',
    'listingId',
  ],
  SAVED_LISTING_UNAVAILABLE: [
    'LISTING',
    'Tin đã lưu ngừng hiển thị',
    'Một tin bạn đã lưu hiện không còn hiển thị công khai và không còn trong danh sách tin đã lưu.',
    'listingId',
  ],
  SAVED_LISTING_UPDATED: [
    'LISTING',
    'Tin đã lưu có cập nhật',
    'Nội dung một tin bạn đã lưu vừa được cập nhật. Vui lòng mở tin để xem thông tin hiện tại.',
    'listingId',
  ],
  BOOKING_REQUESTED: [
    'APPOINTMENT',
    'Yêu cầu đặt lịch mới',
    'Bạn có một yêu cầu đặt lịch mới.',
    'bookingId',
  ],
  BOOKING_CONFIRMED: [
    'APPOINTMENT',
    'Lịch hẹn đã được xác nhận',
    'Lịch hẹn của bạn đã được xác nhận.',
    'bookingId',
  ],
  BOOKING_CANCELLED: [
    'APPOINTMENT',
    'Lịch hẹn đã bị hủy',
    'Lịch hẹn của bạn đã bị hủy.',
    'bookingId',
  ],
  BOOKING_REJECTED: [
    'APPOINTMENT',
    'Yêu cầu đặt lịch bị từ chối',
    'Chủ nhà đã từ chối yêu cầu đặt lịch xem nhà của bạn.',
    'bookingId',
  ],
  BOOKING_RESCHEDULE_REQUESTED: [
    'APPOINTMENT',
    'Yêu cầu đổi lịch xem nhà',
    'Khách hàng đã gửi yêu cầu thay đổi thời gian xem nhà.',
    'bookingId',
  ],
  BOOKING_RESCHEDULE_APPROVED: [
    'APPOINTMENT',
    'Yêu cầu đổi lịch được chấp nhận',
    'Chủ nhà đã chấp nhận thời gian xem nhà mới của bạn.',
    'bookingId',
  ],
  BOOKING_RESCHEDULE_REJECTED: [
    'APPOINTMENT',
    'Yêu cầu đổi lịch bị từ chối',
    'Chủ nhà đã từ chối yêu cầu đổi lịch. Thời gian hẹn trước đó được giữ nguyên.',
    'bookingId',
  ],
  BOOKING_COMPLETED: [
    'APPOINTMENT',
    'Lịch xem nhà đã hoàn tất',
    'Lịch hẹn xem nhà đã được đánh dấu hoàn tất.',
    'bookingId',
  ],
  BOOKING_EXPIRED: [
    'APPOINTMENT',
    'Yêu cầu đặt lịch đã hết hạn',
    'Yêu cầu đặt lịch xem nhà đã hết hạn trước khi được xác nhận.',
    'bookingId',
  ],
  BOOKING_REMINDER: ['APPOINTMENT', 'Sắp đến lịch xem nhà', 'Bạn có lịch xem nhà sắp tới. Vui lòng mở lịch để kiểm tra thời gian hiện tại.', 'bookingId'],
  CONTRACT_AWAITING_SIGNATURE: [
    'CONTRACT',
    'Hợp đồng cần ký',
    'Hợp đồng của bạn đang chờ ký.',
    'contractId',
  ],
  CONTRACT_SIGNED: [
    'CONTRACT',
    'Hợp đồng đã được ký',
    'Hợp đồng của bạn đã được ký.',
    'contractId',
  ],
  CONTRACT_EXPIRED: [
    'CONTRACT',
    'Hợp đồng đã hết hạn',
    'Hợp đồng của bạn đã hết hạn.',
    'contractId',
  ],
  PAYMENT_SUCCESSFUL: [
    'PAYMENT',
    'Thanh toán thành công',
    'Khoản thanh toán của bạn đã được thực hiện thành công.',
    'paymentId',
  ],
  PAYMENT_FAILED: [
    'PAYMENT',
    'Thanh toán thất bại',
    'Không thể hoàn tất khoản thanh toán của bạn.',
    'paymentId',
  ],
  PAYMENT_OVERDUE: [
    'PAYMENT',
    'Thanh toán quá hạn',
    'Khoản thanh toán của bạn đã quá hạn.',
    'paymentId',
  ],
  // Membership orders: orderId only. MEMBERSHIP_PAYMENT_REVIEW is no longer emitted; accepted only so old Kafka messages do not hit the DLT.
  MEMBERSHIP_ACTIVATED: [
    'PAYMENT',
    'Gói đăng tin đã được kích hoạt',
    'Gói đăng tin của bạn đã được kích hoạt. Vui lòng mở đơn hàng để xem chi tiết.',
    'orderId',
  ],
  MEMBERSHIP_PAYMENT_REVIEW: [
    'PAYMENT',
    'Đơn gói đăng tin đang được xử lý',
    'Đơn gói đăng tin của bạn đang được xử lý. Vui lòng mở đơn hàng để xem trạng thái hiện tại.',
    'orderId',
  ],
  MEMBERSHIP_OVERPAYMENT_RECEIVED: [
    'PAYMENT',
    'Đã nhận khoản trả thừa',
    'Khoản thanh toán thừa cho đơn gói hội viên sẽ được hoàn lại cho bạn.',
    'orderId',
  ],
  CHAT_MESSAGE_RECEIVED: [
    'CHAT',
    'Tin nhắn mới',
    'Bạn vừa nhận được một tin nhắn mới.',
    'conversationId',
  ],
} as const;

// Account events carry no data: generic copy, no role/reason/actor, no delivery promise.
const accountTemplates = {
  ACCOUNT_ROLE_CHANGED: [
    'Quyền truy cập tài khoản đã thay đổi',
    'Quyền truy cập tài khoản của bạn đã thay đổi. Vui lòng xem thông tin tài khoản hiện tại của bạn.',
  ],
  ACCOUNT_DISABLED: [
    'Tài khoản đã bị vô hiệu hóa',
    'Tài khoản của bạn đã bị vô hiệu hóa. Vui lòng liên hệ bộ phận hỗ trợ nếu cần trợ giúp.',
  ],
  ACCOUNT_ENABLED: [
    'Tài khoản đã được kích hoạt lại',
    'Tài khoản của bạn đã được kích hoạt lại. Bạn có thể đăng nhập để tiếp tục sử dụng.',
  ],
} as const;
const ACCOUNT_ACTION_PATH = '/settings/account-security';
const isAccountType = (value: string): value is keyof typeof accountTemplates =>
  Object.hasOwn(accountTemplates, value);

// Only handover events carry a method. Older producers send paymentId alone.
const handoverEvents = new Set([
  'PAYMENT_TRANSFER_REPORTED', 'PAYMENT_RECEIPT_REJECTED', 'PAYMENT_RECEIPT_CONFIRMED',
  'PAYMENT_RECEIPT_AUTO_CONFIRM_SOON', 'PAYMENT_REFUND_AUTO_CONFIRM_SOON', 'PAYMENT_RECEIPT_AUTO_CONFIRMED',
]);
const confirmationWarning = 'Hãy kiểm tra số tiền thực nhận và xác nhận hoặc từ chối. Khi hết hạn, nếu bạn chưa phản hồi, chứng từ vẫn hợp lệ và khoản này không có khiếu nại liên quan, hệ thống sẽ tự xác nhận thay bạn. Nếu HomeSpace đã kết luận khiếu nại về lần báo này, bạn phải phản hồi thủ công.';
// Copy is neutral to payer/payee (refunds reverse direction) and carries no amount, bank, name, reason or file.
// A reported transfer, a routed dispute or a created request never implies a confirmed receipt or a payable window.
const paymentTemplates = {
  PAYMENT_DUE_SOON: ['Sắp đến hạn thanh toán', 'Một nghĩa vụ thanh toán sắp đến hạn. Vui lòng mở hồ sơ để kiểm tra trạng thái và các bước hiện có.'],
  PAYMENT_CASH_RECEIPT_NEEDED: [
    'Cần phản hồi khoản tiền mặt',
    'Bên trả đã báo giao tiền mặt nhưng chưa kèm bằng chứng. Hãy xác nhận nếu đã nhận đủ hoặc phản hồi nếu chưa nhận. HomeSpace sẽ không tự xác nhận khoản này.',
  ],
  PAYMENT_RECEIPT_AUTO_CONFIRM_SOON: [
    'Sắp tự động xác nhận đã nhận tiền',
    confirmationWarning,
  ],
  PAYMENT_RECEIPT_AUTO_CONFIRMED: [
    'Hệ thống đã xác nhận thay bạn',
    'Hệ thống đã xác nhận khoản thanh toán thay bạn do quá hạn phản hồi. Nếu chưa nhận đủ tiền, bạn có thể mở khiếu nại kèm bằng chứng.',
  ],
  PAYMENT_REFUND_AUTO_CONFIRM_SOON: [
    'Sắp tự động xác nhận hoàn tiền',
    `Chủ nhà đã báo hoàn tiền cho bạn. ${confirmationWarning}`,
  ],
  PAYMENT_REQUEST_CREATED: [
    'Có khoản thanh toán mới',
    'Một khoản thanh toán mới đã được tạo cho bạn. Vui lòng mở danh sách thanh toán để xem chi tiết và trạng thái hiện tại.',
  ],
  PAYMENT_OBLIGATION_OVERDUE: [
    'Nghĩa vụ thanh toán cần được kiểm tra',
    'Một nghĩa vụ thanh toán đã qua thời hạn. Vui lòng mở khoản thanh toán để đối soát và xem trạng thái hiện tại.',
  ],
  PAYMENT_TRANSFER_REPORTED: [
    'Có khoản thanh toán cần xác nhận',
    'Bên trả đã báo thanh toán. Đây chưa phải xác nhận đã nhận tiền. Hãy kiểm tra và xác nhận hoặc từ chối trước hạn. Khoản có chứng từ hợp lệ và không có khiếu nại liên quan có thể được tự xác nhận sau cảnh báo. Tiền mặt không có chứng từ cần bạn xác nhận.',
  ],
  PAYMENT_RECEIPT_CONFIRMED: [
    'Đã xác nhận thanh toán',
    'HomeSpace đã ghi nhận khoản thanh toán của bạn. Mở chi tiết thanh toán để xem biên nhận.',
  ],
  PAYMENT_RECEIPT_REJECTED: [
    'Bên nhận từ chối xác nhận khoản thanh toán',
    'Bên nhận đã từ chối xác nhận khoản thanh toán của bạn. Vui lòng mở danh sách thanh toán để xem chi tiết và bước tiếp theo.',
  ],
  PAYMENT_DISPUTE_OPENED: [
    'Khoản thanh toán có yêu cầu đối soát',
    'Một bên đã mở yêu cầu đối soát cho khoản thanh toán này. Vui lòng mở danh sách thanh toán để xem và phản hồi.',
  ],
  PAYMENT_DISPUTE_EVIDENCE_ADDED: [
    'Có chứng cứ mới trong hồ sơ đối soát',
    'Một bên đã bổ sung chứng cứ cho hồ sơ đối soát khoản thanh toán. Vui lòng mở danh sách thanh toán để xem.',
  ],
  PAYMENT_DISPUTE_PROPOSED: [
    'Có đề xuất xử lý đối soát',
    'Bên còn lại đã gửi đề xuất xử lý hồ sơ đối soát. Vui lòng mở danh sách thanh toán để xem và phản hồi.',
  ],
  PAYMENT_DISPUTE_PROPOSAL_DECLINED: [
    'Đề xuất đối soát đã bị từ chối',
    'Đề xuất xử lý hồ sơ đối soát của bạn đã bị từ chối. Vui lòng mở danh sách thanh toán để xem các bước hiện có.',
  ],
  PAYMENT_DISPUTE_ESCALATED: [
    'Hồ sơ đối soát đã chuyển quản trị viên',
    'Hồ sơ đối soát khoản thanh toán đã được chuyển cho quản trị viên xử lý. Vui lòng theo dõi trong danh sách thanh toán.',
  ],
  PAYMENT_DISPUTE_REVIEW_TRANSFER: [
    'Kiểm tra lại khoản thanh toán',
    'Hồ sơ đối soát đã đưa khoản thanh toán về bước kiểm tra. Đây chưa phải xác nhận đã nhận tiền. Bên nhận cần xác nhận hoặc từ chối.',
  ],
  PAYMENT_DISPUTE_REOPENED: [
    'Đã mở lại bước báo thanh toán',
    'Khoản này chưa được xác nhận đã nhận tiền. Vui lòng mở danh sách thanh toán để xem hạn và bước tiếp theo.',
  ],
} as const;
const isPaymentType = (value: string): value is keyof typeof paymentTemplates =>
  Object.hasOwn(paymentTemplates, value);

// Monthly invoice events (Phase 4): data is exactly {contractId, invoiceId}, one persisted party per envelope.
// Copy is static, names no amount, date, meter, reason, note or person, and always sends the viewer to the CURRENT invoice
// (an invoice can change state after the event; a notice never promises a status, payable window or lease outcome).
const invoiceTemplates = {
  INVOICE_METER_REMINDER: ['Cần chốt chỉ số hóa đơn', 'Đã đến mốc chốt chỉ số. Vui lòng mở hóa đơn để kiểm tra và hoàn tất các mục còn thiếu.'],
  INVOICE_PAYMENT_REMINDER: ['Hóa đơn sắp đến hạn', 'Một hóa đơn sắp đến hạn thanh toán. Vui lòng mở hóa đơn để kiểm tra trạng thái hiện tại.'],
  INVOICE_DRAFT_READY: [
    'Có hóa đơn tháng mới cần kiểm tra',
    'Một hóa đơn tháng mới đã được tạo. Vui lòng mở hóa đơn để kiểm tra nội dung và trạng thái hiện tại.',
  ],
  INVOICE_ISSUED: [
    'Hóa đơn tháng đã được phát hành',
    'Một hóa đơn tháng đã được phát hành cho bạn. Vui lòng mở hóa đơn để xem trạng thái hiện tại.',
  ],
  INVOICE_OVERDUE: [
    'Hóa đơn tháng đã quá hạn',
    'Một hóa đơn tháng đã quá hạn thanh toán. Vui lòng mở hóa đơn để xem các lựa chọn hiện có.',
  ],
  INVOICE_AMOUNT_UPDATED: [
    'Số tiền hóa đơn đã được cập nhật',
    'Số tiền của một hóa đơn tháng đã được cập nhật. Vui lòng mở hóa đơn để kiểm tra trước khi thanh toán.',
  ],
  INVOICE_EXTENSION_REQUESTED: [
    'Có yêu cầu gia hạn thanh toán hóa đơn',
    'Người thuê đã gửi yêu cầu gia hạn thanh toán cho một hóa đơn tháng. Vui lòng mở hóa đơn để xem và phản hồi.',
  ],
  INVOICE_EXTENSION_APPROVED: [
    'Hóa đơn tháng được gia hạn thanh toán',
    'Chủ nhà đã gia hạn thanh toán cho một hóa đơn tháng. Vui lòng mở hóa đơn để xem hạn thanh toán hiện tại.',
  ],
  INVOICE_EXTENSION_REJECTED: [
    'Yêu cầu gia hạn thanh toán bị từ chối',
    'Chủ nhà đã từ chối yêu cầu gia hạn thanh toán của một hóa đơn tháng. Vui lòng mở hóa đơn để xem các bước tiếp theo.',
  ],
  INVOICE_EXTENSION_EXPIRED: [
    'Yêu cầu gia hạn thanh toán đã hết hạn',
    'Yêu cầu gia hạn thanh toán của một hóa đơn tháng đã hết hạn xử lý. Vui lòng mở hóa đơn để xem trạng thái hiện tại.',
  ],
  INVOICE_OVERDUE_ACTION_RECORDED: [
    'Chủ nhà đã ghi nhận một bước xử lý',
    'Chủ nhà đã ghi nhận một bước xử lý cho hóa đơn tháng quá hạn. Vui lòng mở hóa đơn để xem chi tiết.',
  ],
  INVOICE_OVERDUE_ACTION_ACKNOWLEDGED: [
    'Đã ghi nhận phản hồi của người thuê',
    'Người thuê đã xem hoặc phản hồi bước xử lý của hóa đơn tháng quá hạn. Vui lòng mở hóa đơn để xem chi tiết.',
  ],
  INVOICE_DEFERRED: [
    'Có quyết định chuyển khoản nợ sang hóa đơn sau',
    'Đã có quyết định chuyển khoản chưa thanh toán của một hóa đơn tháng sang hóa đơn kế tiếp. Vui lòng mở hóa đơn để xem trạng thái hiện tại.',
  ],
  INVOICE_ROLLED_OVER: [
    'Khoản chưa thanh toán đã chuyển sang hóa đơn khác',
    'Khoản chưa thanh toán của một hóa đơn tháng đã được chuyển sang hóa đơn khác và yêu cầu thanh toán cũ đã được hủy. Vui lòng mở hóa đơn để kiểm tra hóa đơn hiện tại.',
  ],
  INVOICE_OVERDUE_ACTION_REQUIRED: [
    'Hóa đơn quá hạn cần chủ nhà xử lý',
    'Một hóa đơn tháng quá hạn đang chờ chủ nhà xem xét. Vui lòng mở hóa đơn để xem các lựa chọn hiện có.',
  ],
} as const;
const isInvoiceType = (value: string): value is keyof typeof invoiceTemplates =>
  Object.hasOwn(invoiceTemplates, value);

// Signing events (Phase 6A): data is exactly {agreementId, agreementKind}, one persisted party per envelope.
// agreementId is the exact signing-envelope id (root id only for root lease/deposit).
// Copy is static and kind-neutral: no role, date, money, reason, failure code, valid/invalid-signature assertion or
// promise that terms were applied; every notice sends the viewer to the CURRENT status.
const agreementKinds = ['LEASE', 'DEPOSIT', 'AMENDMENT', 'RENEWAL', 'EARLY_EXIT'];
// Unified vocabulary per signing-envelope kind (kind is a closed enum validated at the boundary).
const agreementLabels: Record<string, string> = {
  LEASE: 'Hợp đồng thuê',
  DEPOSIT: 'Hợp đồng đặt cọc',
  AMENDMENT: 'Phụ lục điều chỉnh hợp đồng thuê',
  RENEWAL: 'Văn bản gia hạn hợp đồng thuê',
  EARLY_EXIT: 'Phụ lục chấm dứt sớm',
};
const lowerFirst = (value: string) => value.charAt(0).toLowerCase() + value.slice(1);
const agreementTemplates = {
  AGREEMENT_REVIEW_READY: (label: string): [string, string] => [
    `${label} cần bạn xem xét`,
    `${label} đã được tạo và có thể cần bạn xem xét trước khi ký số. Vui lòng mở hồ sơ để xem trạng thái hiện tại.`,
  ],
  AGREEMENT_SIGNING_TURN: (label: string): [string, string] => [
    `Đến lượt bạn ký số ${lowerFirst(label)}`,
    `${label} đang chờ chữ ký số của bạn. Vui lòng mở hồ sơ để kiểm tra trạng thái hiện tại và ký số.`,
  ],
  AGREEMENT_SIGNING_DUE_SOON: (label: string): [string, string] => [
    `Sắp hết hạn ký ${lowerFirst(label)}`,
    `${label} đang chờ chữ ký số của bạn và sắp đến hạn. Vui lòng mở hồ sơ để ký số trước hạn.`,
  ],
  AGREEMENT_FULLY_SIGNED: (label: string): [string, string] => [
    `${label} đã đủ chữ ký số`,
    `Các chữ ký số cần thiết của ${lowerFirst(label)} đã được xác minh hoàn tất. Thông báo này không xác nhận nội dung đã được áp dụng; vui lòng mở hồ sơ để xem trạng thái hiện tại.`,
  ],
  AGREEMENT_SIGNATURE_NEEDS_REVIEW: (label: string): [string, string] => [
    `Chữ ký số của ${lowerFirst(label)} cần được kiểm tra`,
    `Một yêu cầu ký số của ${lowerFirst(label)} chưa thể hoàn tất và cần được kiểm tra. Vui lòng mở hồ sơ để xem trạng thái hiện tại hoặc liên hệ bộ phận hỗ trợ nếu cần.`,
  ],
} as const;
const isAgreementType = (value: string): value is keyof typeof agreementTemplates =>
  Object.hasOwn(agreementTemplates, value);

const amendmentTemplates = {
  AMENDMENT_RESPONSE_NEEDED: ['Có yêu cầu điều chỉnh hợp đồng thuê', 'Một yêu cầu điều chỉnh hợp đồng thuê đang chờ bạn xem xét. Vui lòng mở hồ sơ để kiểm tra nội dung và trạng thái hiện tại.'],
  AMENDMENT_DECIDED: ['Yêu cầu điều chỉnh đã được phản hồi', 'Bên còn lại đã phản hồi một yêu cầu điều chỉnh hợp đồng thuê. Vui lòng mở hồ sơ để xem quyết định và bước tiếp theo.'],
  AMENDMENT_WITHDRAWN: ['Yêu cầu điều chỉnh đã được rút', 'Một yêu cầu điều chỉnh hợp đồng thuê đã được rút. Vui lòng mở hồ sơ để xem trạng thái hiện tại.'],
  AMENDMENT_EXPIRED: ['Yêu cầu điều chỉnh đã hết hạn', 'Một yêu cầu điều chỉnh hợp đồng thuê đã đóng do hết hạn. Vui lòng mở hồ sơ để xem trạng thái hiện tại.'],
  AMENDMENT_APPLIED: ['Phụ lục đã được áp dụng', 'Một phụ lục đã được áp dụng vào điều khoản hợp đồng thuê. Vui lòng mở hồ sơ để kiểm tra; thông báo này không xác nhận bất kỳ khoản thanh toán nào.'],
} as const;
const isAmendmentType = (value: string): value is keyof typeof amendmentTemplates =>
  Object.hasOwn(amendmentTemplates, value);

const renewalTemplates = {
  LEASE_RENEWAL_WINDOW_OPENED: ['Đã đến thời gian xem xét gia hạn', 'Hợp đồng thuê đang trong thời gian có thể xem xét gia hạn. Vui lòng mở hồ sơ để kiểm tra thời hạn hiện tại và các lựa chọn.'],
  RENEWAL_REQUESTED: ['Có yêu cầu gia hạn hợp đồng thuê', 'Người thuê đã gửi yêu cầu gia hạn. Chủ nhà có thể mở hồ sơ để xem và quyết định.'],
  RENEWAL_APPROVED: ['Yêu cầu gia hạn được chấp thuận', 'Chủ nhà đã chấp thuận yêu cầu gia hạn và tạo văn bản ký. Hợp đồng thuê chỉ được gia hạn sau khi hoàn tất các bước ký số cần thiết.'],
  RENEWAL_REJECTED: ['Yêu cầu gia hạn bị từ chối', 'Chủ nhà đã từ chối yêu cầu gia hạn. Vui lòng mở hồ sơ để xem trạng thái hiện tại.'],
  RENEWAL_EXPIRED: ['Yêu cầu gia hạn đã hết hạn', 'Một yêu cầu gia hạn đã đóng do hết hạn hoặc hợp đồng thuê không còn ở trạng thái cho phép. Vui lòng mở hồ sơ để xem chi tiết.'],
} as const;
const isRenewalType = (value: string): value is keyof typeof renewalTemplates =>
  Object.hasOwn(renewalTemplates, value);

const terminationTemplates = {
  TERMINATION_APPROVED: ['Chủ nhà đã đồng ý đề nghị chấm dứt sớm', 'Phụ lục chấm dứt sớm đang chờ ký số. Ngày kết thúc hiện tại chỉ thay đổi sau khi hoàn tất các chữ ký số cần thiết.'],
  TERMINATION_RESPONSE_NEEDED: ['Có đề nghị chấm dứt sớm', 'Bên còn lại đã gửi đề nghị chấm dứt sớm. Vui lòng mở hồ sơ để xem và phản hồi.'],
  TERMINATION_AGREED: ['Đề nghị chấm dứt đã được đồng ý', 'Bên còn lại đã đồng ý đề nghị chấm dứt sớm. Việc trả nhà và quyết toán vẫn cần hoàn tất riêng.'],
  TERMINATION_DECLINED: ['Đề nghị chấm dứt bị từ chối', 'Bên còn lại đã từ chối đề nghị chấm dứt sớm. Vui lòng mở hồ sơ để xem trạng thái hiện tại.'],
  TERMINATION_WITHDRAWN: ['Đề nghị chấm dứt đã được rút', 'Một đề nghị chấm dứt sớm đã được rút. Vui lòng mở hồ sơ để xem trạng thái hiện tại.'],
  TERMINATION_NOTICE_ISSUED: ['Có thông báo đơn phương chấm dứt', 'Chủ nhà đã gửi thông báo đơn phương chấm dứt. Vui lòng mở hồ sơ để xem thời hạn và lựa chọn hiện có.'],
  TERMINATION_REVIEW_REQUESTED: ['Có yêu cầu xem xét quyết định chấm dứt', 'Người thuê đã yêu cầu xem xét quyết định đơn phương. Vui lòng mở hồ sơ để phản hồi.'],
  TERMINATION_REVIEW_APPROVED: ['Phương án thay thế đã được chấp thuận', 'Chủ nhà đã chấp thuận phương án thay thế và rút quyết định chấm dứt. Kiểm tra hóa đơn để xem nghĩa vụ hiện tại.'],
  TERMINATION_NOTICE_CANCELLED: ['Quyết định đơn phương đã được rút', 'Quyết định đơn phương chấm dứt đã được rút. Vui lòng mở hồ sơ để xem trạng thái hiện tại.'],
  TERMINATION_ENDED: ['Hợp đồng thuê đã chấm dứt', 'Hợp đồng thuê đã chuyển sang trạng thái chấm dứt. Việc trả nhà, công nợ và quyết toán cần kiểm tra riêng trong hồ sơ.'],
  LEASE_INACTIVITY_WARNING: ['Xác nhận tiếp tục quản lý', 'Hai kỳ chưa ghi nhận hoạt động. Trong 7 ngày, hãy vào hợp đồng và chọn tiếp tục để tránh tạm dừng hóa đơn.'],
  LEASE_MANAGEMENT_PAUSED: ['Đã tạm dừng hóa đơn', 'Hợp đồng, tiền cọc và số dư được giữ nguyên. Hai bên có thể yêu cầu bật lại từ kỳ tiếp theo.'],
  LEASE_MANAGEMENT_REMINDER: ['Đề nghị quản lý hóa đơn đang chờ', 'Hai bên còn 48 giờ để phản hồi trước khi hồ sơ được đưa vào danh sách hỗ trợ. Cách quản lý hiện tại vẫn được giữ nguyên.'],
  LEASE_MANAGEMENT_REQUEST: ['Đề nghị thay đổi quản lý hóa đơn', 'Vui lòng vào hợp đồng để xem và phản hồi đề nghị của bên còn lại.'],
  LEASE_MANAGEMENT_UPDATED: ['Đã cập nhật lựa chọn quản lý', 'Mở hợp đồng để xem phương án và thời điểm áp dụng.'],
  LEASE_DECISION_READY: ['Đã có kết luận khiếu nại', 'Bên được trao quyền có 7 ngày để chọn tiếp tục hoặc chấm dứt trong hợp đồng. Nếu không chọn, hợp đồng tiếp tục theo thời hạn hiện tại.'],
  LEASE_DECISION_CONTINUED: ['Tiếp tục hợp đồng', 'Đã hết 7 ngày lựa chọn sau kết luận khiếu nại. Hợp đồng tiếp tục theo thời hạn hiện tại. Tiền cọc không thay đổi do hết hạn lựa chọn.'],
  LEASE_EXPIRED: ['Thời hạn thuê đã kết thúc', 'Hợp đồng thuê đã hết thời hạn. Vui lòng mở hồ sơ để kiểm tra việc trả nhà và quyết toán.'],
} as const;
const isTerminationType = (value: string): value is keyof typeof terminationTemplates =>
  Object.hasOwn(terminationTemplates, value);

const returnSettlementTemplates = {
  LEASE_RETURN_CONFIRMED: ['Có xác nhận trả nhà', 'Một bên đã ghi nhận xác nhận trả nhà. Vui lòng mở hồ sơ để xem trạng thái hiện tại; việc quyết toán được theo dõi riêng.'],
  LEASE_RETURN_COMPLETED: ['Việc trả nhà đã được ghi nhận', 'Việc trả nhà đã được ghi nhận trong hồ sơ. Vui lòng kiểm tra trạng thái hiện tại; công nợ và quyết toán được xử lý riêng.'],
  SETTLEMENT_RESPONSE_NEEDED: ['Có đề xuất hoàn cọc cần phản hồi', 'Một đề xuất hoàn cọc và quyết toán cần bạn xem xét và phản hồi. Vui lòng mở hồ sơ để kiểm tra nội dung và trạng thái hiện tại.'],
  SETTLEMENT_DISPUTED: ['Cần đối soát đề xuất hoàn cọc', 'Đề xuất hoàn cọc và quyết toán chưa được thống nhất. Vui lòng mở hồ sơ để đối soát và xem các bước hiện có.'],
  SETTLEMENT_PROPOSAL_INVALIDATED: ['Đề xuất hoàn cọc cần được lập lại', 'Chi phí bổ sung đã làm đề xuất hoàn cọc trước đó không còn dùng để xác nhận. Vui lòng mở hồ sơ để đối chiếu trạng thái hiện tại.'],
  SETTLEMENT_AGREED: ['Đề xuất hoàn cọc đã được đồng ý', 'Người thuê đã đồng ý đề xuất hoàn cọc và quyết toán. Việc chuyển tiền và xác nhận nhận tiền được theo dõi riêng; vui lòng mở hồ sơ để xem trạng thái hiện tại.'],
  SETTLEMENT_RESPONSE_OVERDUE: ['Phản hồi đề xuất hoàn cọc cần được kiểm tra', 'Đã qua thời hạn phản hồi của một đề xuất hoàn cọc. Vui lòng mở hồ sơ để đối soát và xem các bước hiện có; việc hết hạn không thay thế sự đồng ý.'],
  SETTLEMENT_PAYMENT_OVERDUE: ['Khoản hoàn cọc/quyết toán cần được kiểm tra', 'Đã qua thời hạn của một khoản hoàn cọc hoặc quyết toán. Vui lòng mở hồ sơ để đối soát khoản thanh toán và xem trạng thái hiện tại.'],
  LEASE_CLOSED: ['Hồ sơ hoàn cọc đã đóng', 'Hồ sơ hoàn cọc và quyết toán đã được đóng. Thông báo này không xác nhận các khoản hoàn tiền thuê hoặc công nợ độc lập đã hoàn tất; vui lòng mở hồ sơ để kiểm tra.'],
} as const;
const isReturnSettlementType = (value: string): value is keyof typeof returnSettlementTemplates =>
  Object.hasOwn(returnSettlementTemplates, value);

const kycTemplates = {
  KYC_VERIFIED: ['Kết quả xác minh danh tính', 'Việc xác minh danh tính đã hoàn tất. Vui lòng mở tài khoản và bảo mật để xem kết quả hiện tại.'],
  KYC_REJECTED: ['Xác minh danh tính chưa được chấp nhận', 'Vui lòng mở tài khoản và bảo mật để xem kết quả và hướng dẫn xác minh lại.'],
  KYC_RETRY_REQUIRED: ['Cần thực hiện lại xác minh danh tính', 'Phiên xác minh chưa thể hoàn tất. Vui lòng mở tài khoản và bảo mật để kiểm tra và thử lại.'],
} as const;
const membershipExpiryTemplates = {
  MEMBERSHIP_EXPIRING_SOON: ['Gói thành viên sắp hết hạn', 'Gói thành viên của bạn sắp hết hạn. Vui lòng mở trang gói thành viên để xem thời hạn hiện tại.'],
  MEMBERSHIP_EXPIRED: ['Gói thành viên đã hết hạn', 'Thời hạn của một gói thành viên đã kết thúc. Vui lòng mở trang gói thành viên để kiểm tra gói đang áp dụng.'],
} as const;
const complaintTemplates = {
  COMPLAINT_OPENED: ['Có hồ sơ khiếu nại mới', 'Một hồ sơ khiếu nại đã được mở. Vui lòng xem nội dung và các bước hiện có.'],
  COMPLAINT_COMMENTED: ['Có trao đổi trong hồ sơ khiếu nại', 'Hồ sơ khiếu nại có phản hồi hoặc chứng cứ mới. Vui lòng mở hồ sơ để xem.'],
  COMPLAINT_ESCALATED: ['Khiếu nại đã chuyển HomeSpace', 'Hồ sơ khiếu nại cần HomeSpace hỗ trợ xem xét. Vui lòng mở hồ sơ để kiểm tra trạng thái hiện tại.'],
  COMPLAINT_ASSIGNED: ['HomeSpace đã tiếp nhận khiếu nại', 'Hồ sơ khiếu nại đã được tiếp nhận để xem xét. Vui lòng theo dõi trao đổi trong hồ sơ.'],
  COMPLAINT_INFO_REQUESTED: ['Cần bổ sung thông tin khiếu nại', 'HomeSpace yêu cầu bổ sung thông tin. Vui lòng mở hồ sơ để xem yêu cầu và thời hạn hiện tại.'],
  COMPLAINT_DECIDED: ['HomeSpace đã kết luận lần đầu', 'Hai bên có thể tiếp tục trao đổi, đóng hồ sơ hoặc yêu cầu xem xét lần cuối. Nếu khoản thanh toán bị khiếu nại vẫn chờ xác nhận sau khi đóng hồ sơ, bên nhận cần kiểm tra và xác nhận hoặc từ chối.'],
  COMPLAINT_FINAL_DECISION: ['HomeSpace đã có kết luận cuối cùng', 'HomeSpace đã đóng hồ sơ. Hãy mở lịch sử để xem kết luận. Nếu khoản thanh toán bị khiếu nại vẫn chờ xác nhận, bên nhận cần kiểm tra và xác nhận hoặc từ chối.'],
  COMPLAINT_CLOSED: ['Hồ sơ khiếu nại đã đóng', 'Hồ sơ khiếu nại đã được đóng. Lịch sử trao đổi và chứng cứ vẫn được giữ để tra cứu.'],
  COMPLAINT_REOPENED: ['Hồ sơ khiếu nại được mở lại', 'Hồ sơ khiếu nại được mở lại để tiếp tục trao đổi. Vui lòng mở hồ sơ để xem.'],
  COMPLAINT_WITHDRAWN: ['Hồ sơ khiếu nại đã được rút', 'Hồ sơ khiếu nại đã được rút. Lịch sử vẫn được giữ để tra cứu.'],
  COMPLAINT_SOURCE_UPDATED: ['Hồ sơ khiếu nại có cập nhật', 'Nguồn thông tin liên quan đến khiếu nại đã thay đổi. Vui lòng mở hồ sơ để đối chiếu.'],
} as const;
const operationalTemplates = {
  SYSTEM_INCIDENT_OPENED: ['Hệ thống có sự cố cần kiểm tra', 'Một thành phần hệ thống cần quản trị viên kiểm tra. Vui lòng mở cảnh báo vận hành để xem trạng thái hiện tại.'],
  SYSTEM_INCIDENT_RESOLVED: ['Sự cố hệ thống đã phục hồi', 'Một sự cố hệ thống đã được ghi nhận phục hồi. Vui lòng mở cảnh báo vận hành để kiểm tra.'],
} as const;
const isKycType = (value: string): value is keyof typeof kycTemplates => Object.hasOwn(kycTemplates, value);
const isMembershipExpiryType = (value: string): value is keyof typeof membershipExpiryTemplates => Object.hasOwn(membershipExpiryTemplates, value);
const isComplaintType = (value: string): value is keyof typeof complaintTemplates => Object.hasOwn(complaintTemplates, value);
const isOperationalType = (value: string): value is keyof typeof operationalTemplates => Object.hasOwn(operationalTemplates, value);

// Fixed, status-specific copy; the producer only sends the status code.
const listingStatusCopy = {
  PENDING_REVIEW: [
    'Tin đăng đang chờ xét duyệt',
    'Tin đăng của bạn đã được chuyển sang trạng thái chờ xét duyệt.',
  ],
  HIDDEN: [
    'Tin đăng đã bị ẩn',
    'Tin đăng của bạn đã được ẩn khỏi danh sách công khai.',
  ],
  VIOLATION: [
    'Tin đăng bị đánh dấu vi phạm',
    'Tin đăng của bạn đã bị khóa và không còn hiển thị công khai. Mở chi tiết tin đăng để xem lý do.',
  ],
  RENTED_EXTERNALLY: [
    'Tin đăng đã được ghi nhận đã cho thuê',
    'Tin đăng của bạn đã được ghi nhận là đã cho thuê ngoài nền tảng.',
  ],
} as const;

// Extra required listing data key per event type (besides listingId).
const listingExtraKey: Record<string, 'editId' | 'status' | undefined> = {
  LISTING_EDIT_APPROVED: 'editId',
  LISTING_EDIT_REJECTED: 'editId',
  LISTING_STATUS_CHANGED: 'status',
};

export interface NotificationEvent {
  eventId: string;
  eventType:
    | keyof typeof templates
    | keyof typeof accountTemplates
    | keyof typeof paymentTemplates
    | keyof typeof invoiceTemplates
    | keyof typeof agreementTemplates
    | keyof typeof amendmentTemplates
    | keyof typeof renewalTemplates
    | keyof typeof terminationTemplates
    | keyof typeof returnSettlementTemplates
    | keyof typeof kycTemplates
    | keyof typeof membershipExpiryTemplates
    | keyof typeof complaintTemplates
    | keyof typeof operationalTemplates
    | 'BRANCH_DAILY_DIGEST'
    | 'NEWS_PUBLISHED'
    | 'CHAT_ALERT_REQUESTED'
    | 'PLATFORM_ANNOUNCEMENT'
    | 'ROLE_PERMISSIONS_CHANGED';
  version: 1;
  occurredAt: string;
  recipients: string[];
  data: Record<string, string>;
  /** Validated extra fields for email only (see EMAIL_DATA_KEYS); copied to the notification metadata. */
  emailData?: Record<string, string | boolean>;
}

export class InvalidNotificationEvent extends Error {
  constructor() {
    super('Invalid notification event');
  }
}

const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const identifier = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,199}$/.test(value);
const plainText = (value: unknown, max: number): value is string =>
  typeof value === 'string' &&
  value.trim().length > 0 &&
  value.length <= max &&
  // eslint-disable-next-line no-control-regex -- Reject control characters at the event boundary.
  !/[<>\u0000-\u001f\u007f]/.test(value);
// Producers trim titles with Java's trim (ASCII only); a title made only of Unicode spaces (e.g. U+00A0) is empty for JS trim.
// It is an optional decoration, so accept it and omit it when rendering instead of sending the whole event to the DLT.
// ASCII-only blank titles stay invalid (the producer cannot create them).
const optionalTitle = (value: unknown): boolean =>
  plainText(value, 120) ||
  // eslint-disable-next-line no-control-regex -- Reject control characters at the event boundary.
  (typeof value === 'string' && value.trim().length === 0 && /[^ -]/.test(value) && value.length <= 120 && !/[<> -]/.test(value));
const bookingDate = (value: unknown): value is string =>
  typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)) &&
  new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value;
const bookingTime = (value: unknown): value is string =>
  typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

// Additive email data. Malformed values are dropped, never rejected: the in-app notification must not hit the DLT for an optional email field.
const EMAIL_DATA_KEYS = ['receiptId', 'orderId', 'overpaymentId', 'contractId', 'agreementType', 'legacy', 'amount', 'period', 'dueAt', 'expiresAt', 'receiptNumber'] as const;
const emailDataAllowed = (eventType: string): boolean =>
  isPaymentType(eventType) || isInvoiceType(eventType) || isAgreementType(eventType) || isAmendmentType(eventType) ||
  isRenewalType(eventType) || isTerminationType(eventType) || isReturnSettlementType(eventType) || isMembershipExpiryType(eventType) ||
  (Object.hasOwn(templates, eventType) && ['PAYMENT', 'CONTRACT'].includes(templates[eventType as keyof typeof templates][0]));
const emailDataValue = (key: (typeof EMAIL_DATA_KEYS)[number], value: unknown): string | boolean | undefined => {
  switch (key) {
    case 'legacy':
      return value === true || value === 'true' ? true : value === false || value === 'false' ? false : undefined;
    case 'agreementType':
      return typeof value === 'string' && /^[A-Z][A-Z0-9_]{0,39}$/.test(value) ? value : undefined;
    case 'amount':
      // Core sends integer VND; keep it as a digit string for the templates.
      return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
        ? String(value)
        : typeof value === 'string' && /^\d{1,15}$/.test(value) ? value : undefined;
    case 'period':
    case 'dueAt':
    case 'expiresAt':
    case 'receiptNumber':
      return plainText(value, 64) ? value : undefined;
    default:
      return identifier(value) ? value : undefined;
  }
};
/** `dropped` lists every extra key present (valid or not) so the strict checks never see them. */
function splitEmailData(data: Record<string, unknown>): { accepted: Record<string, string | boolean>; dropped: string[] } {
  const accepted: Record<string, string | boolean> = {};
  const dropped = EMAIL_DATA_KEYS.filter((key) => Object.hasOwn(data, key));
  for (const key of dropped) {
    const value = emailDataValue(key, data[key]);
    if (value !== undefined) accepted[key] = value;
  }
  return { accepted, dropped };
}

export function parseNotificationEvent(
  value: Buffer | null,
): NotificationEvent {
  try {
    if (!value || value.length > 65536) throw new InvalidNotificationEvent();
    const input: unknown = JSON.parse(value.toString('utf8'));
    if (
      !object(input) ||
      Object.keys(input).sort().join(',') !==
        'data,eventId,eventType,occurredAt,recipients,version' ||
      !identifier(input.eventId) ||
      input.version !== 1 ||
      typeof input.eventType !== 'string' ||
      !(
        Object.hasOwn(templates, input.eventType) ||
        isAccountType(input.eventType) ||
        isPaymentType(input.eventType) ||
        isInvoiceType(input.eventType) ||
        isAgreementType(input.eventType) ||
        isAmendmentType(input.eventType) ||
        isRenewalType(input.eventType) ||
        isTerminationType(input.eventType) ||
        isReturnSettlementType(input.eventType) ||
        isKycType(input.eventType) || isMembershipExpiryType(input.eventType) ||
        isComplaintType(input.eventType) || isOperationalType(input.eventType) ||
        input.eventType === 'BRANCH_DAILY_DIGEST' ||
        input.eventType === 'NEWS_PUBLISHED' ||
        input.eventType === 'CHAT_ALERT_REQUESTED' ||
        input.eventType === 'PLATFORM_ANNOUNCEMENT' ||
        input.eventType === 'ROLE_PERMISSIONS_CHANGED'
      ) ||
      typeof input.occurredAt !== 'string' ||
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(input.occurredAt) ||
      !Number.isFinite(Date.parse(input.occurredAt)) ||
      new Date(input.occurredAt).toISOString() !== input.occurredAt ||
      !Array.isArray(input.recipients) ||
      input.recipients.length < 1 ||
      input.recipients.length > 100 ||
      !input.recipients.every(identifier) ||
      new Set(input.recipients).size !== input.recipients.length ||
      !object(input.data)
    ) {
      throw new InvalidNotificationEvent();
    }
    const base = input as unknown as NotificationEvent;
    const check = (event: NotificationEvent): void => {
    if (isKycType(event.eventType)) {
      if (event.recipients.length !== 1 || Object.keys(event.data).join(',') !== 'attemptId' || !identifier(event.data.attemptId)) throw new InvalidNotificationEvent();
    } else if (isMembershipExpiryType(event.eventType)) {
      if (event.recipients.length !== 1 || Object.keys(event.data).length !== 0) throw new InvalidNotificationEvent();
    } else if (isComplaintType(event.eventType)) {
      if (event.recipients.length !== 1 || Object.keys(event.data).sort().join(',') !== 'audience,caseId,rentalRequestId'
        || !identifier(event.data.caseId) || !identifier(event.data.rentalRequestId) || !['PARTY','ADMIN'].includes(event.data.audience)) throw new InvalidNotificationEvent();
    } else if (isOperationalType(event.eventType)) {
      if (event.recipients.length !== 1 || Object.keys(event.data).sort().join(',') !== 'component,incidentId'
        || !identifier(event.data.incidentId) || !['BLOCKCHAIN','GATEWAY'].includes(event.data.component)) throw new InvalidNotificationEvent();
    } else if (event.eventType === 'CHAT_ALERT_REQUESTED') {
      if (
        event.recipients.length !== 1 ||
        Object.keys(event.data).sort().join(',') !== 'conversationId,messageId' ||
        !identifier(event.data.conversationId) ||
        !identifier(event.data.messageId) ||
        event.eventId !== `chat_${event.data.messageId}`
      ) throw new InvalidNotificationEvent();
    } else if (event.eventType === 'BRANCH_DAILY_DIGEST') {
      // One owner and only the number of open items (canonical positive integer).
      if (
        event.recipients.length !== 1 ||
        Object.keys(event.data).join(',') !== 'attentionCount' ||
        typeof event.data.attentionCount !== 'string' ||
        !/^[1-9]\d{0,14}$/.test(event.data.attentionCount)
      ) throw new InvalidNotificationEvent();
    } else if (event.eventType === 'NEWS_PUBLISHED') {
      if (
        Object.keys(event.data).sort().join(',') !== 'newsId,slug' ||
        !identifier(event.data.newsId) ||
        event.eventId !== `news_${event.data.newsId}` ||
        typeof event.data.slug !== 'string' ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(event.data.slug) ||
        event.data.slug.length > 255
      ) throw new InvalidNotificationEvent();
    } else if (event.eventType === 'SAVED_LISTING_UNAVAILABLE' || event.eventType === 'SAVED_LISTING_UPDATED') {
      const keys = Object.keys(event.data).sort().join(',');
      if (event.recipients.length !== 1 || (keys !== 'listingId' && keys !== 'listingId,listingTitle')
        || !identifier(event.data.listingId)
        || (keys === 'listingId,listingTitle' && !optionalTitle(event.data.listingTitle)))
        throw new InvalidNotificationEvent();
    } else if (isAccountType(event.eventType)) {
      // Exactly one affected account and no producer data (no role, reason, actor or identity).
      if (event.recipients.length !== 1 || Object.keys(event.data).length !== 0)
        throw new InvalidNotificationEvent();
    } else if (isPaymentType(event.eventType)) {
      const keys = Object.keys(event.data).sort().join(',');
      const withMethod = keys === 'paymentId,paymentMethod' && handoverEvents.has(event.eventType)
        && (event.data.paymentMethod === 'CASH' || event.data.paymentMethod === 'BANK_TRANSFER');
      if (
        event.recipients.length !== 1 ||
        (keys !== 'paymentId' && !withMethod) ||
        !identifier(event.data.paymentId)
      )
        throw new InvalidNotificationEvent();
    } else if (isInvoiceType(event.eventType)) {
      // One persisted party and only the two persisted ids (the identifier rule excludes synthetic `first-rent:*` ids).
      if (
        event.recipients.length !== 1 ||
        Object.keys(event.data).sort().join(',') !== 'contractId,invoiceId' ||
        !identifier(event.data.contractId) ||
        !identifier(event.data.invoiceId)
      )
        throw new InvalidNotificationEvent();
    } else if (isAgreementType(event.eventType)) {
      // One persisted party and exactly the signing-envelope id plus a closed kind; Core owns triggers and recipients.
      if (
        event.recipients.length !== 1 ||
        Object.keys(event.data).sort().join(',') !== 'agreementId,agreementKind' ||
        !identifier(event.data.agreementId) ||
        typeof event.data.agreementKind !== 'string' ||
        !agreementKinds.includes(event.data.agreementKind)
      )
        throw new InvalidNotificationEvent();
    } else if (isAmendmentType(event.eventType) || isRenewalType(event.eventType) || isTerminationType(event.eventType) || isReturnSettlementType(event.eventType)) {
      if (event.recipients.length !== 1 || Object.keys(event.data).join(',') !== 'contractId' || !identifier(event.data.contractId))
        throw new InvalidNotificationEvent();
    } else if (event.eventType === 'ROLE_PERMISSIONS_CHANGED') {
      // Realtime permission-refresh signal; roleName is a role code, never free text.
      if (
        Object.keys(event.data).join(',') !== 'roleName' ||
        typeof event.data.roleName !== 'string' ||
        !/^[A-Z][A-Z0-9_]{0,49}$/.test(event.data.roleName)
      ) throw new InvalidNotificationEvent();
    } else if (event.eventType === 'PLATFORM_ANNOUNCEMENT') {
      const keys = Object.keys(event.data).sort().join(',');
      const legacy = keys === 'body,title';
      const validBody = legacy
        ? plainText(event.data.body, 2000)
        : typeof event.data.body === 'string' &&
          event.data.body.trim().length > 0 &&
          event.data.body.length <= 2000 &&
          // eslint-disable-next-line no-control-regex -- Preserve admin multiline text, rejecting other control characters.
          !/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(event.data.body);
      if (
        (!legacy && keys !== 'actionPath,body,priority,title') ||
        !plainText(event.data.title, 200) ||
        !validBody ||
        (!legacy &&
          (!['NORMAL', 'HIGH', 'URGENT'].includes(event.data.priority) ||
            !isSafeActionPath(event.data.actionPath)))
      )
        throw new InvalidNotificationEvent();
    } else {
      const idKey = templates[event.eventType][3];
      const keys = Object.keys(event.data);
      const booking = idKey === 'bookingId';
      if (event.eventType === 'BOOKING_REMINDER' && event.recipients.length !== 1) throw new InvalidNotificationEvent();
      const listing = idKey === 'listingId';
      const extra = listingExtraKey[event.eventType];
      if (
        !identifier(event.data[idKey]) ||
        // Membership notices go to the single persisted order owner; keys.length === 1 below keeps data to orderId.
        (idKey === 'orderId' && event.recipients.length !== 1) ||
        (listing
          ? keys.some((key) => key !== 'listingId' && key !== 'listingTitle' && key !== extra) ||
            (Object.hasOwn(event.data, 'listingTitle') && !optionalTitle(event.data.listingTitle)) ||
            (extra === 'editId' && !identifier(event.data.editId)) ||
            (extra === 'status' && (typeof event.data.status !== 'string' || !Object.hasOwn(listingStatusCopy, event.data.status)))
          : booking
          ? keys.some((key) => !['bookingId', 'recipientSide', 'listingTitle', 'appointmentDate', 'startTime'].includes(key)) ||
            (Object.hasOwn(event.data, 'recipientSide') &&
              event.data.recipientSide !== 'OWNER' && event.data.recipientSide !== 'RENTER') ||
            (Object.hasOwn(event.data, 'listingTitle') && !optionalTitle(event.data.listingTitle)) ||
            (Object.hasOwn(event.data, 'appointmentDate') && !bookingDate(event.data.appointmentDate)) ||
            (Object.hasOwn(event.data, 'startTime') && !bookingTime(event.data.startTime))
          : idKey === 'requestId' || idKey === 'negotiationId'
          ? keys.some((key) => ![idKey, 'recipientSide', 'listingTitle'].includes(key)) ||
            (event.data.recipientSide !== 'OWNER' && event.data.recipientSide !== 'RENTER') ||
            (Object.hasOwn(event.data, 'listingTitle') && !optionalTitle(event.data.listingTitle))
          : keys.length !== 1)
      )
        throw new InvalidNotificationEvent();
    }
    };
    // Additive email data (ids, amounts, dates) is split from the strict per-event data, then the unchanged checks run on the rest.
    // contractId/orderId can also be an event's own required key, so try keeping them before giving up.
    const extras = emailDataAllowed(base.eventType) ? splitEmailData(base.data) : null;
    if (!extras?.dropped.length) {
      check(base);
      return base;
    }
    for (const keep of [[], ['contractId'], ['orderId'], ['contractId', 'orderId']]) {
      const rest = { ...base.data };
      for (const key of extras.dropped) if (!keep.includes(key)) delete rest[key];
      const event: NotificationEvent = { ...base, data: rest, emailData: extras.accepted };
      try {
        check(event);
        return event;
      } catch {
        // try the next variant
      }
    }
    throw new InvalidNotificationEvent();
  } catch {
    throw new InvalidNotificationEvent();
  }
}

export function renderNotification(event: NotificationEvent, recipientId: string): NewNotification {
  const notification = renderBase(event, recipientId);
  return event.emailData && Object.keys(event.emailData).length
    ? { ...notification, metadata: { ...notification.metadata, ...event.emailData } }
    : notification;
}

function renderBase(
  event: NotificationEvent,
  recipientId: string,
): NewNotification {
  const common = {
    recipientId,
    sourceEventId: event.eventId,
    type: event.eventType,
    priority: priorities[event.eventType] ?? ('NORMAL' as NotificationPriority),
  };
  if (event.eventType === 'CHAT_ALERT_REQUESTED' || event.eventType === 'CHAT_MESSAGE_RECEIVED') {
    const conversationId = event.data.conversationId;
    return {
      ...common,
      category: 'CHAT',
      title: 'Tin nhắn mới',
      body: 'Bạn vừa nhận được một tin nhắn mới.',
      actionPath: `/chat?channel=direct&conversationId=${encodeURIComponent(conversationId)}`,
      metadata: {
        conversationId,
        ...(event.eventType === 'CHAT_ALERT_REQUESTED' ? { messageId: event.data.messageId } : {}),
      },
    };
  }
  if (isKycType(event.eventType)) {
    const [title, body] = kycTemplates[event.eventType];
    return { ...common, category: 'ACCOUNT', title, body, actionPath: ACCOUNT_ACTION_PATH, metadata: {attemptId: event.data.attemptId} };
  }
  if (isMembershipExpiryType(event.eventType)) {
    const [title, body] = membershipExpiryTemplates[event.eventType];
    return { ...common, category: 'PAYMENT', title, body, actionPath: '/dashboard/membership', metadata: {} };
  }
  if (isComplaintType(event.eventType)) {
    const [title, body] = complaintTemplates[event.eventType];
    const {caseId, rentalRequestId, audience} = event.data;
    return { ...common, category: 'RENTAL_REQUEST', title, body,
      actionPath: audience === 'ADMIN' ? `/operations/complaints?caseId=${encodeURIComponent(caseId)}`
        : `/dashboard/complaints?requestId=${encodeURIComponent(rentalRequestId)}&complaintId=${encodeURIComponent(caseId)}`,
      metadata: {caseId, rentalRequestId, audience} };
  }
  if (isOperationalType(event.eventType)) {
    const [title, body] = operationalTemplates[event.eventType];
    return { ...common, category: 'SYSTEM', title, body,
      actionPath: `/operations/system-alerts?incidentId=${encodeURIComponent(event.data.incidentId)}`, metadata: {...event.data} };
  }
  if (event.eventType === 'BRANCH_DAILY_DIGEST') {
    return {
      ...common,
      category: 'SYSTEM',
      title: 'Việc cần chú ý hôm nay',
      body: `Bạn có ${event.data.attentionCount} việc cần chú ý tại các chi nhánh.`,
      actionPath: '/dashboard/branches',
      metadata: {},
    };
  }
  if (event.eventType === 'NEWS_PUBLISHED') {
    return {
      ...common,
      category: 'NEWS',
      title: 'Tin tức mới',
      body: 'Có tin tức mới trên HomeSpace. Vui lòng mở để xem chi tiết.',
      actionPath: `/news/${encodeURIComponent(event.data.slug)}`,
      metadata: { newsId: event.data.newsId },
    };
  }
  if (event.eventType === 'ROLE_PERMISSIONS_CHANGED') {
    return {
      ...common,
      category: 'SYSTEM',
      title: 'Quyền sử dụng tính năng đã thay đổi',
      body: 'Quản trị viên vừa cập nhật quyền sử dụng tính năng cho tài khoản của bạn. Một số chức năng có thể đã được mở hoặc tạm khóa.',
      actionPath: '/notifications',
      metadata: { roleName: event.data.roleName },
    };
  }
  if (event.eventType === 'PLATFORM_ANNOUNCEMENT') {
    return {
      ...common,
      category: 'SYSTEM',
      title: event.data.title,
      body: event.data.body,
      priority: (event.data.priority ?? 'NORMAL') as NotificationPriority,
      actionPath: event.data.actionPath ?? '/notifications',
    };
  }
  if (isAccountType(event.eventType)) {
    const [title, body] = accountTemplates[event.eventType];
    return {
      ...common,
      category: 'ACCOUNT',
      title,
      body,
      actionPath: ACCOUNT_ACTION_PATH,
    };
  }
  if (isPaymentType(event.eventType)) {
    const [title, body] = paymentTemplates[event.eventType];
    const method = event.data.paymentMethod;
    const label = method === 'CASH' ? 'Tiền mặt' : method === 'BANK_TRANSFER' ? 'Chuyển khoản' : undefined;
    return {
      ...common,
      category: 'PAYMENT',
      title: label ? `${title} · ${label}` : title,
      body: event.eventType === 'PAYMENT_TRANSFER_REPORTED' && method === 'BANK_TRANSFER'
        ? 'Bên trả đã báo chuyển khoản. Hãy kiểm tra tài khoản và xác nhận hoặc từ chối trước hạn. Khoản có chứng từ hợp lệ và không có khiếu nại liên quan có thể được tự xác nhận sau cảnh báo.'
        : body,
      actionPath: `/dashboard/payments?paymentId=${encodeURIComponent(event.data.paymentId)}`,
      metadata: { paymentId: event.data.paymentId },
    };
  }
  if (isInvoiceType(event.eventType)) {
    const [title, body] = invoiceTemplates[event.eventType];
    const { contractId, invoiceId } = event.data;
    return {
      ...common,
      category: 'PAYMENT',
      title,
      body,
      actionPath: `/dashboard/invoices/${encodeURIComponent(contractId)}?section=monthly&invoice=${encodeURIComponent(invoiceId)}`,
      metadata: { contractId, invoiceId },
    };
  }
  if (isAgreementType(event.eventType)) {
    const { agreementId, agreementKind } = event.data;
    const [title, body] = agreementTemplates[event.eventType](agreementLabels[agreementKind]);
    return {
      ...common,
      category: 'CONTRACT',
      title,
      body,
      // Early-exit documents live in the end tab; every other signing envelope in the sign tab.
      actionPath: contractPath(agreementId, agreementKind === 'EARLY_EXIT' ? 'end' : 'sign'),
      metadata: { agreementId, agreementKind },
    };
  }
  if (isAmendmentType(event.eventType)) {
    const [title, body] = amendmentTemplates[event.eventType];
    const { contractId } = event.data;
    // The proposal panel lives in the end tab; only an applied addendum changes the terms shown in the content tab.
    return { ...common, category: 'CONTRACT', title, body,
      actionPath: contractPath(contractId, event.eventType === 'AMENDMENT_APPLIED' ? 'content' : 'end'), metadata: { contractId } };
  }
  if (isRenewalType(event.eventType)) {
    const [title, body] = renewalTemplates[event.eventType];
    const { contractId } = event.data;
    return { ...common, category: 'CONTRACT', title, body,
      actionPath: contractPath(contractId, 'end'), metadata: { contractId } };
  }
  if (isTerminationType(event.eventType)) {
    const [title, body] = terminationTemplates[event.eventType];
    const { contractId } = event.data;
    return { ...common, category: 'CONTRACT', title, body,
      actionPath: unilateralTypes.has(event.eventType)
        ? `/dashboard/invoices/${encodeURIComponent(contractId)}?section=monthly`
        : contractPath(contractId, 'end'), metadata: { contractId } };
  }
  if (isReturnSettlementType(event.eventType)) {
    const [title, body] = returnSettlementTemplates[event.eventType];
    const { contractId } = event.data;
    const returnRecorded = event.eventType === 'LEASE_RETURN_CONFIRMED' || event.eventType === 'LEASE_RETURN_COMPLETED';
    return { ...common, category: 'CONTRACT', title, body,
      actionPath: returnRecorded ? contractPath(contractId, 'end') : settlementPath(contractId), metadata: { contractId } };
  }
  const [category, baseTitle, baseBody, idKey] = templates[event.eventType];
  const statusCopy = event.eventType === 'LISTING_STATUS_CHANGED'
    ? listingStatusCopy[event.data.status as keyof typeof listingStatusCopy]
    : undefined;
  const title: string = statusCopy?.[0] ?? baseTitle;
  const body: string = statusCopy?.[1] ?? baseBody;
  const side = idKey === 'bookingId' || idKey === 'requestId' || idKey === 'negotiationId' ? event.data.recipientSide : undefined;
  // Proposals are listed inside the rental-request pages, so negotiations share those routes.
  const bookingPath = idKey === 'requestId' || idKey === 'negotiationId'
    ? side === 'OWNER' ? '/dashboard/rental-requests' : '/dashboard/rental-requests/my-requests'
    : side === 'OWNER'
      ? '/dashboard/viewing-schedules'
      : side === 'RENTER' ? '/dashboard/viewing-schedules/my-bookings' : undefined;
  const detail = idKey === 'bookingId'
    ? [
        event.data.listingTitle?.trim() ? `Tin: ${event.data.listingTitle.trim()}.` : '',
        event.data.appointmentDate && event.data.startTime
          ? `Lịch: ${event.data.appointmentDate.slice(8, 10)}/${event.data.appointmentDate.slice(5, 7)}/${event.data.appointmentDate.slice(0, 4)} lúc ${event.data.startTime}.`
          : '',
      ].filter(Boolean).join(' ')
    : (idKey === 'listingId' || idKey === 'requestId' || idKey === 'negotiationId') && event.data.listingTitle?.trim()
      ? `Tin: ${event.data.listingTitle.trim()}.`
      : '';
  return {
    ...common,
    category: category as NotificationCategory,
    title,
    body: detail ? `${body} ${detail}` : body,
    actionPath: event.eventType === 'SAVED_LISTING_UNAVAILABLE'
      ? '/favorites'
      : event.eventType === 'SAVED_LISTING_UPDATED'
      ? `/rent/${encodeURIComponent(event.data.listingId)}`
      : idKey === 'listingId'
      ? `/dashboard/properties/view?id=${encodeURIComponent(event.data.listingId)}`
      : event.eventType === 'MEMBERSHIP_OVERPAYMENT_RECEIVED'
      ? '/dashboard/invoices?tab=membership'
      : idKey === 'orderId'
        ? `/dashboard/membership/return?orderId=${encodeURIComponent(event.data.orderId)}`
      : bookingPath
        ? idKey === 'negotiationId'
          ? `${bookingPath}?negotiationId=${encodeURIComponent(event.data.negotiationId)}`
        : idKey === 'requestId'
          ? `${bookingPath}?requestId=${encodeURIComponent(event.data.requestId)}`
          : `${bookingPath}?appointmentId=${encodeURIComponent(event.data.bookingId)}`
        : '/notifications',
    metadata: {
      [idKey]: event.data[idKey],
      ...(side ? { recipientSide: side } : {}),
      ...(idKey === 'listingId' && event.data.editId ? { editId: event.data.editId } : {}),
      ...(idKey === 'listingId' && event.data.status ? { status: event.data.status } : {}),
    },
  };
}

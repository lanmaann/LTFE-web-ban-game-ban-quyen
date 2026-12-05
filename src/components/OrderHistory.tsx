import { useState, useEffect, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
    Package,
    Clock,
    CreditCard,
    QrCode,
    Wallet,
    CheckCircle2,
    RotateCcw,
    AlertCircle,
    ArrowRight,
    Gamepad2,
    ShieldCheck,
    FileText,
    User,
    Key,
    Copy,
    Check,
    XCircle,
    Gift,
} from "lucide-react";
import { useAuth } from "../auth/useAuth";
import { orderService } from "../services/orderService";
import { generateCdKey } from "../utils/license";
import type { Order } from "../types/order";
import { useI18n } from "../i18n/I18nContext";
export default function OrderHistory() {
    const {user} = useAuth();
    const {t, locale, formatPrice} = useI18n();
    const isVi = locale === "vi";
    const dateLocale = isVi ? "vi-VN" : "en-US";
    const translateRefundReason = (reason: string) => {
        if (isVi) return reason;
        if (reason.includes("Mua nhầm")) return "Bought the wrong game / no longer want to play";
        if (reason.includes("Cấu hình")) return "Computer does not meet minimum requirements";
        if (reason.includes("lỗi kỹ thuật")) return "Technical issue during installation or launch";
        if (reason.includes("Lý do khác")) return "Other reason";
        return reason;
    };
    const translateRefundResponse = (responseNote: string | undefined, totalAmount: number) => {
        if (isVi) {
            return responseNote || `Số tiền ${formatPrice(totalAmount)} đã được hoàn tất thủ tục hoàn trả về phương thức thanh toán ban đầu.`;
        }
        return "The refund request was accepted. The refund amount has been returned to your original payment method.";
    };
    const [searchParams] = useSearchParams();
    const detailOrderId = searchParams.get("detail");
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedDetailOrder, setSelectedDetailOrder] = useState<Order | null>(null);
    const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);
    const [refundOrder, setRefundOrder] = useState<Order | null>(null);
    const [refundReason, setRefundReason] = useState(locale === "vi"
        ? "Mua nhầm bản game / không muốn chơi nữa"
        : "Bought the wrong game / no longer want to play");
    const [refundSuccessMsg, setRefundSuccessMsg] = useState("");
    const [refundErrorMsg, setRefundErrorMsg] = useState("");
    const [isSubmittingRefund, setIsSubmittingRefund] = useState(false);
    const [currentTime] = useState(() => Date.now());
    const loadOrders = useCallback(async () => {
        if (!user) {
            setOrders([]);
            setLoading(false);
            return;
        }
        try {
            const list = await orderService.getUserOrders(user.id);
            setOrders(list);
            if (detailOrderId) {
                const found = list.find((o) => o.id === detailOrderId);
                if (found) {
                    setSelectedDetailOrder(found);
                }
            }
        } catch {
            setOrders([]);
        } finally {
            setLoading(false);
        }
    }, [user, detailOrderId]);
    useEffect(() => {
        void loadOrders();
    }, [loadOrders]);
    useEffect(() => {
        setRefundReason((current) => {
            if (isVi) {
                if (current === "Bought the wrong game / no longer want to play")
                    return "Mua nhầm bản game / không muốn chơi nữa";
                if (current === "Computer does not meet minimum requirements")
                    return "Cấu hình máy tính không đáp ứng";
                if (current === "Technical issue during installation or launch")
                    return "Gặp lỗi kỹ thuật khi cài đặt";
                if (current === "Other reason")
                    return "Lý do khác";
                return current;
            }
            if (current === "Mua nhầm bản game / không muốn chơi nữa")
                return "Bought the wrong game / no longer want to play";
            if (current === "Cấu hình máy tính không đáp ứng")
                return "Computer does not meet minimum requirements";
            if (current === "Gặp lỗi kỹ thuật khi cài đặt")
                return "Technical issue during installation or launch";
            if (current === "Lý do khác")
                return "Other reason";
            return current;
        });
    }, [isVi]);
    const handleRefundSubmit = async () => {
        if (!refundOrder || !user) return;

        setIsSubmittingRefund(true);
        setRefundErrorMsg("");
        setRefundSuccessMsg("");
        try {
            await orderService.requestRefund(
                refundOrder.id,
                user.id,
                refundReason
            );

            setRefundSuccessMsg(isVi
                ? "Đã gửi yêu cầu hoàn tiền thành công! Yêu cầu của bạn đang được ban quản lý xem xét."
                : "Refund request submitted successfully! Your request is being reviewed by the administrators.");
            await loadOrders();
            if (selectedDetailOrder && selectedDetailOrder.id === refundOrder.id) {
                const updatedList = await orderService.getUserOrders(user.id);
                const found = updatedList.find((o) => o.id === refundOrder.id);
                if (found) setSelectedDetailOrder(found);
            }
            setTimeout(() => {
                setRefundOrder(null);
                setRefundSuccessMsg("");
            }, 1800);
        } catch (err: unknown) {
            setRefundErrorMsg(
                err instanceof Error
                    ? (isVi
                        ? err.message
                        : "Unable to process the refund request.")
                    : (isVi
                        ? "Không thể xử lý yêu cầu hoàn tiền."
                        : "Unable to process the refund request.")
            );
        } finally {
            setIsSubmittingRefund(false);
        }
    };
    const handleSimulateDecision = async (
        orderId: string,
        decision: "approved" | "rejected"
    ) => {
        if (!user) return;
        try {
            await orderService.processRefundDecision(orderId, user.id, decision);
            await loadOrders();
            const updatedList = await orderService.getUserOrders(user.id);
            const found = updatedList.find((o) => o.id === orderId);
            if (found) setSelectedDetailOrder(found);
        } catch (e) {
            void e;
        }
    };
    const renderStatusBadge = (status: Order["status"]) => {
        switch (status) {
            case "refunded":
                return (
                    <span className="order-status-badge order-status-badge--refunded">
                        <CheckCircle2 size={13}/> {t.orders.status.refunded}
                    </span>
                );
            case "refund_rejected":
                return (
                    <span className="order-status-badge order-status-badge--rejected">
                        <XCircle size={13}/> {isVi ? "Từ chối hoàn tiền" : "Refund rejected"}
                    </span>
                );
            case "refund_pending":
                return (
                    <span className="order-status-badge order-status-badge--pending">
                        <Clock size={13}/> {isVi ? "Đang chờ duyệt" : "Pending review"}
                    </span>
                );
            case "failed":
                return (
                    <span className="order-status-badge order-status-badge--failed">
                        <AlertCircle size={13}/> {isVi ? "Thất bại" : "Failed"}
                    </span>
                );
            case "pending":
                return (
                    <span className="order-status-badge order-status-badge--pending">
                        <Clock size={13}/> {t.orders.status.pending}
                    </span>
                );
            case "completed":
            default:
                return (
                    <span className="order-status-badge order-status-badge--completed">
                        <CheckCircle2 size={13}/> {isVi ? "Hoàn tất" : "Completed"}
                    </span>
                );
        }
    };
    const handleCopyKey = async (key: string, gameId: string) => {
        try {
            await navigator.clipboard.writeText(key);
            setCopiedKeyId(gameId);
            setTimeout(() => {
                setCopiedKeyId(null);
            }, 2000);
        } catch (e) {
            void e;
        }
    };
    const getPaymentBadge = (method: string) => {
        switch (method) {
            case "visa":
                return (
                    <span className="order-pay-badge order-pay-badge--visa">
                        <CreditCard size={14}/> Visa / Mastercard
                    </span>
                );
            case "qr":
                return (
                    <span className="order-pay-badge order-pay-badge--qr">
                        <QrCode size={14}/> VietQR
                    </span>
                );
            case "ewallet":
                return (
                    <span className="order-pay-badge order-pay-badge--wallet">
                        <Wallet size={14}/> {isVi ? "Ví điện tử" : "E-Wallet"}
                    </span>
                );
            default:
                return <span>{method}</span>;
        }
    };
    if (loading) {
        return (
            <div className="orders-page">
                <div className="orders-loading">
                    {t.common.loading}
                </div>
            </div>
        );
    }
    return (
        <div className="orders-page">
            <div className="orders-header">
                <div className="orders-header__title-group">
                    <h1 className="orders-header__title">
                        {t.orders.title}
                    </h1>
                </div>
                <Link to="/library" className="orders-header__lib-btn">
                    {t.library.title}
                </Link>
            </div>
            {orders.length === 0 ? (
                <div className="orders-empty">
                    <Package size={60} strokeWidth={1.2}/>
                    <h2>{t.orders.empty}</h2>
                    <p>{isVi ? "Bạn chưa thực hiện đơn mua game bản quyền nào trên ATA Games." : "You haven't placed any orders on ATA Games yet."}</p>
                    <Link to="/store" className="checkout-btn checkout-btn--primary">
                        {t.library.viewStore} <ArrowRight size={16}/>
                    </Link>
                </div>
            ) : (
                <div className="orders-list">
                    {orders.map((order) => {
                        const isRefunded = order.status === "refunded";
                        const isRefundRejected = order.status === "refund_rejected";
                        const isRefundPending = order.status === "refund_pending";
                        const orderDays =
                            (currentTime - new Date(order.createdAt).getTime()) /
                            (1000 * 60 * 60 * 24);
                        const isWithin14Days = orderDays <= 14;
                        return (
                            <div
                                key={order.id}
                                className={`order-card ${
                                    isRefunded
                                        ? "order-card--refunded"
                                        : isRefundRejected
                                            ? "order-card--rejected"
                                            : isRefundPending
                                                ? "order-card--pending"
                                                : ""
                                }`}
                            >
                                <div className="order-card__header">
                                    <div className="order-card__meta-left">
                                        <span className="order-card__id">
                                            {order.id}
                                        </span>
                                        <span className="order-card__date">
                                            <Clock size={13}/>
                                            {new Date(order.createdAt).toLocaleString(isVi ? "vi-VN" : "en-US")}
                                        </span>
                                        {getPaymentBadge(order.paymentMethod)}
                                        {order.isGift && (
                                            <span className="order-gift-badge">
                                                <Gift size={13} /> {isVi ? "Quà tặng" : "Gift"}
                                                {order.recipientEmail ? ` → ${order.recipientEmail}` : ""}
                                            </span>
                                        )}
                                    </div>

                                    <div className="order-card__meta-right">
                                        {renderStatusBadge(order.status)}
                                    </div>
                                </div>
                                <div className="order-card__body">
                                    <div className="order-card__items">
                                        {order.items.map((item) => (
                                            <div
                                                key={item.gameId}
                                                className="order-card__item-row"
                                            >
                                                <div className="order-card__item-info">
                                                    <strong className="order-card__item-title">
                                                        {item.title}
                                                    </strong>
                                                    <span className="order-card__item-type">
                                                        {t.cart.quantity}: 1
                                                    </span>
                                                </div>
                                                {(isRefunded || isRefundPending) && (
                                                    <div className="order-card__key-zone">
                                                        {isRefunded ? (
                                                            <span
                                                                className="order-license-status order-license-status--revoked">
                                                                {isVi ? "Đã thu hồi" : "License revoked"}
                                                            </span>
                                                        ) : (
                                                            <span
                                                                className="order-license-status order-license-status--pending">
                                                                <Clock
                                                                    size={13}/> {isVi ? "Đang xét duyệt" : "Under review"}
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                                <span className="order-card__item-price">
                                                    {item.price === 0
                                                        ? t.common.free
                                                        : formatPrice(item.price)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                    {isRefunded && (
                                        <div className="order-card__refund-info order-card__refund-info--refunded">
                                            <CheckCircle2 size={16}/>
                                            <div className="order-card__refund-details">
                                                <strong className="order-card__refund-title">
                                                    {t.orders.detail.refundedTitle}
                                                </strong>
                                                <p className="order-card__refund-msg">
                                                    {translateRefundResponse(order.refundResponseNote, order.totalAmount)}
                                                </p>
                                                {order.refundReason && (
                                                    <span className="order-card__refund-reason">
                                                        {t.orders.detail.refundReason} {translateRefundReason(order.refundReason)}
                                                    </span>
                                                )}
                                                {order.refundedAt && (
                                                    <span className="order-card__refund-time">
                                                        {t.orders.detail.refundedAt} {new Date(order.refundedAt).toLocaleString(dateLocale)}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                    {isRefundRejected && (
                                        <div className="order-card__refund-info order-card__refund-info--rejected">
                                            <XCircle size={16}/>
                                            <div className="order-card__refund-details">
                                                <strong className="order-card__refund-title">
                                                    {t.orders.detail.rejectedTitle}
                                                </strong>
                                                <p className="order-card__refund-msg">
                                                    <strong>{t.orders.detail.rejectReason}</strong>{" "}
                                                    {isVi
                                                        ? (order.refundRejectReason || t.orders.detail.rejectReasonFallback)
                                                        : t.orders.detail.rejectReasonFallback}
                                                </p>
                                                {order.refundReason && (
                                                    <span className="order-card__refund-reason">
                                                        {t.orders.detail.youRequested} {translateRefundReason(order.refundReason)}
                                                    </span>
                                                )}
                                                {order.refundRejectedAt && (
                                                    <span className="order-card__refund-time">
                                                        {t.orders.detail.responseTime} {new Date(order.refundRejectedAt).toLocaleString(dateLocale)}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                    {isRefundPending && (
                                        <div className="order-card__refund-info order-card__refund-info--pending">
                                            <Clock size={16}/>
                                            <div className="order-card__refund-details">
                                                <strong className="order-card__refund-title">
                                                    {t.orders.detail.pendingTitle}
                                                </strong>
                                                <p className="order-card__refund-msg">
                                                    {t.orders.detail.pendingNote}
                                                </p>
                                                {order.refundReason && (
                                                    <span className="order-card__refund-reason">
                                                        {t.orders.detail.requestReason} {translateRefundReason(order.refundReason)}
                                                    </span>
                                                )}
                                                {order.refundRequestedAt && (
                                                    <span className="order-card__refund-time">
                                                        {t.orders.detail.requestTime} {new Date(order.refundRequestedAt).toLocaleString(dateLocale)}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div className="order-card__footer">
                                    <div className="order-card__total">
                                        <span>{t.orders.total}:</span>
                                        <strong className="order-card__total-amount">
                                            {formatPrice(order.totalAmount)}
                                        </strong>
                                    </div>
                                    <div className="order-card__actions">
                                        <button
                                            type="button"
                                            className="order-card__detail-btn"
                                            onClick={() => setSelectedDetailOrder(order)}
                                        >
                                            <FileText size={14}/> {t.orders.viewDetail}
                                        </button>
                                        {order.status === "completed" && (
                                            isWithin14Days ? (
                                                <button
                                                    type="button"
                                                    className="order-card__refund-btn"
                                                    onClick={() => setRefundOrder(order)}
                                                >
                                                    <RotateCcw size={14}/> {t.orders.refund}
                                                </button>
                                            ) : (
                                                <span className="order-refund-expired">
                                                    {isVi ? "Hết hạn hoàn tiền (>14 ngày)" : "Refund expired (>14 days)"}
                                                </span>
                                            )
                                        )}
                                        {isRefundPending && (
                                            <span className="order-refund-status-tag order-refund-status-tag--pending">
                                                <Clock size={13}/> {isVi ? "Đang chờ duyệt" : "Pending review"}
                                            </span>
                                        )}
                                        {isRefunded && (
                                            <span className="order-refund-status-tag order-refund-status-tag--refunded">
                                                <CheckCircle2 size={13}/> {t.orders.detail.refunded}
                                            </span>
                                        )}
                                        {isRefundRejected && (
                                            <span className="order-refund-status-tag order-refund-status-tag--rejected">
                                                <XCircle size={13}/> {isVi ? "Đã từ chối hoàn tiền" : "Refund rejected"}
                                            </span>
                                        )}
                                        {!isRefunded && !order.isGift && (
                                            <Link
                                                to="/library"
                                                className="order-card__view-lib-btn"
                                            >
                                                {isVi ? "Xem trong Thư viện" : "View in Library"}
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
            {selectedDetailOrder && (
                <div className="modal-overlay" role="dialog" aria-modal="true">
                    <div className="modal-box modal-box--order-detail">
                        <div className="modal-box__header">
                            <div className="order-detail-header-info">
                                <h3 className="modal-box__title">
                                    <FileText size={20}/> {t.orders.detail.title(selectedDetailOrder.id)}
                                </h3>
                                {renderStatusBadge(selectedDetailOrder.status)}
                            </div>

                            <button
                                type="button"
                                className="modal-box__close"
                                onClick={() => setSelectedDetailOrder(null)}
                                aria-label={t.orders.detail.closeDetail}
                            >
                                ×
                            </button>
                        </div>
                        <div className="modal-box__body order-detail-modal-body">
                            {selectedDetailOrder.isGift && (
                                <div className="checkout-gift-result-box" role="status">
                                    <div className="checkout-gift-result-box__header">
                                        <Gift size={18} />
                                        <strong>{isVi ? "Đơn hàng quà tặng bạn bè" : "Friend Gift Order"}</strong>
                                    </div>
                                    {selectedDetailOrder.recipientEmail && (
                                        <p className="checkout-gift-result-box__row">
                                            <span>{isVi ? "Email người nhận:" : "Recipient email:"}</span>{" "}
                                            <strong>{selectedDetailOrder.recipientEmail}</strong>
                                        </p>
                                    )}
                                    {selectedDetailOrder.giftMessage && (
                                        <p className="checkout-gift-result-box__row">
                                            <span>{isVi ? "Lời nhắn:" : "Message:"}</span>{" "}
                                            <em>"{selectedDetailOrder.giftMessage}"</em>
                                        </p>
                                    )}
                                    <p className="checkout-gift-result-box__notice">
                                        {isVi
                                            ? "Game trong đơn quà tặng không được thêm vào thư viện của bạn."
                                            : "Games in a gift order are not added to your library."}
                                    </p>
                                </div>
                            )}
                            {selectedDetailOrder.status === "refunded" && (
                                <div className="order-detail-refund-banner order-detail-refund-banner--refunded">
                                    <div className="order-detail-refund-banner__header">
                                        <CheckCircle2 size={18}/>
                                        <strong>{t.orders.detail.refundedTitle}</strong>
                                    </div>
                                    <p className="order-detail-refund-banner__reason">
                                        <strong>{t.orders.detail.refundReason}</strong>{" "}
                                        {translateRefundReason(selectedDetailOrder.refundReason || t.orders.detail.refundReasonFallback)}
                                    </p>
                                    {selectedDetailOrder.refundedAt && (
                                        <p className="order-detail-refund-banner__time">
                                            <strong>{t.orders.detail.refundedAt}</strong>{" "}
                                            {new Date(selectedDetailOrder.refundedAt).toLocaleString(dateLocale)}
                                        </p>
                                    )}
                                    <span className="order-detail-refund-banner__note">
                                        {t.orders.detail.refundedNote}
                                    </span>
                                </div>
                            )}
                            {selectedDetailOrder.status === "refund_rejected" && (
                                <div className="order-detail-refund-banner order-detail-refund-banner--rejected">
                                    <div className="order-detail-refund-banner__header">
                                        <XCircle size={18}/>
                                        <strong>{t.orders.detail.rejectedTitle}</strong>
                                    </div>
                                    <p className="order-detail-refund-banner__reason">
                                        <strong>{t.orders.detail.rejectReason}</strong>{" "}
                                        {selectedDetailOrder.refundRejectReason || t.orders.detail.rejectReasonFallback}
                                    </p>
                                    {selectedDetailOrder.refundReason && (
                                        <p className="order-detail-refund-banner__time">
                                            <strong>{t.orders.detail.youRequested}</strong> {translateRefundReason(selectedDetailOrder.refundReason)}
                                        </p>
                                    )}
                                    {selectedDetailOrder.refundRejectedAt && (
                                        <p className="order-detail-refund-banner__time">
                                            <strong>{t.orders.detail.responseTime}</strong>{" "}
                                            {new Date(selectedDetailOrder.refundRejectedAt).toLocaleString(dateLocale)}
                                        </p>
                                    )}
                                    <span className="order-detail-refund-banner__note">
                                        {t.orders.detail.rejectedNote}
                                    </span>
                                </div>
                            )}
                            {selectedDetailOrder.status === "refund_pending" && (
                                <div className="order-detail-refund-banner order-detail-refund-banner--pending">
                                    <div className="order-detail-refund-banner__header">
                                        <Clock size={18}/>
                                        <strong>{t.orders.detail.pendingTitle}</strong>
                                    </div>
                                    <p className="order-detail-refund-banner__reason">
                                        <strong>{t.orders.detail.requestReason}</strong>{" "}
                                        {translateRefundReason(selectedDetailOrder.refundReason || t.orders.detail.processing)}
                                    </p>
                                    {selectedDetailOrder.refundRequestedAt && (
                                        <p className="order-detail-refund-banner__time">
                                            <strong>{t.orders.detail.requestTime}</strong>{" "}
                                            {new Date(selectedDetailOrder.refundRequestedAt).toLocaleString(dateLocale)}
                                        </p>
                                    )}
                                    <span className="order-detail-refund-banner__note">
                                        {t.orders.detail.pendingNote}
                                    </span>
                                    <div className="order-detail-demo-actions">
                                        <span className="order-detail-demo-label">{t.orders.detail.quickTest}</span>
                                        <button
                                            type="button"
                                            className="demo-btn demo-btn--approve"
                                            onClick={() => handleSimulateDecision(selectedDetailOrder.id, "approved")}
                                        >
                                            <CheckCircle2 size={13}/> {t.orders.detail.approve}
                                        </button>
                                        <button
                                            type="button"
                                            className="demo-btn demo-btn--reject"
                                            onClick={() => handleSimulateDecision(selectedDetailOrder.id, "rejected")}
                                        >
                                            <XCircle size={13}/> {t.orders.detail.reject}
                                        </button>
                                    </div>
                                </div>
                            )}
                            <div className="order-detail-columns">
                                <div className="order-detail-card">
                                    <h4 className="order-detail-card__title">
                                        <User size={16}/> {t.orders.detail.customerTitle}
                                    </h4>
                                    <div className="order-detail-fields">
                                        <div className="order-detail-field">
                                            <span className="order-detail-field__label">{t.orders.detail.name}</span>
                                            <strong className="order-detail-field__value">
                                                {selectedDetailOrder.userName || user?.name || t.orders.detail.customerFallback}
                                            </strong>
                                        </div>
                                        <div className="order-detail-field">
                                            <span className="order-detail-field__label">{t.orders.detail.email}</span>
                                            <span className="order-detail-field__value">
                                                {selectedDetailOrder.userEmail || user?.email || t.orders.detail.notProvided}
                                            </span>
                                        </div>
                                        <div className="order-detail-field">
                                            <span
                                                className="order-detail-field__label">{t.orders.detail.createdAt}</span>
                                            <span className="order-detail-field__value">
                                                {new Date(selectedDetailOrder.createdAt).toLocaleString(dateLocale)}
                                            </span>
                                        </div>
                                        <div className="order-detail-field">
                                            <span
                                                className="order-detail-field__label">{t.orders.detail.receiveMethod}</span>
                                            <span className="order-detail-field__value highlight-badge">
                                                <ShieldCheck size={13}/> {t.orders.detail.digitalLicense}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div className="order-detail-card">
                                    <h4 className="order-detail-card__title">
                                        <CreditCard size={16}/> {t.orders.detail.paymentTitle}
                                    </h4>
                                    <div className="order-detail-fields">
                                        <div className="order-detail-field">
                                            <span className="order-detail-field__label">{t.orders.detail.method}</span>
                                            <span className="order-detail-field__value">
                                                {getPaymentBadge(selectedDetailOrder.paymentMethod)}
                                            </span>
                                        </div>

                                        {selectedDetailOrder.paymentMethod === "visa" && (
                                            <>
                                                <div className="order-detail-field">
                                                    <span
                                                        className="order-detail-field__label">{t.orders.detail.cardNumber}</span>
                                                    <span className="order-detail-field__value code-font">
                                                        •••• •••• •••• {selectedDetailOrder.paymentDetails?.cardLast4 || "8888"}
                                                    </span>
                                                </div>
                                                <div className="order-detail-field">
                                                    <span
                                                        className="order-detail-field__label">{t.orders.detail.cardHolder}</span>
                                                    <span className="order-detail-field__value">
                                                        {selectedDetailOrder.paymentDetails?.cardHolder || t.orders.detail.cardHolderFallback}
                                                    </span>
                                                </div>
                                            </>
                                        )}

                                        {selectedDetailOrder.paymentMethod === "qr" && (
                                            <>
                                                <div className="order-detail-field">
                                                    <span
                                                        className="order-detail-field__label">{t.orders.detail.vietQrCode}</span>
                                                    <span className="order-detail-field__value code-font">
                                                        {selectedDetailOrder.paymentDetails?.qrTransactionCode || "VQR-PAY"}
                                                    </span>
                                                </div>
                                                <div className="order-detail-field">
                                                    <span
                                                        className="order-detail-field__label">{t.orders.detail.processingType}</span>
                                                    <span className="order-detail-field__value">
                                                        {t.orders.detail.napas}
                                                    </span>
                                                </div>
                                            </>
                                        )}

                                        {selectedDetailOrder.paymentMethod === "ewallet" && (
                                            <>
                                                <div className="order-detail-field">
                                                    <span
                                                        className="order-detail-field__label">{t.orders.detail.wallet}</span>
                                                    <span className="order-detail-field__value">
                                                        {selectedDetailOrder.paymentDetails?.walletType?.toUpperCase() || t.orders.detail.walletFallback}
                                                    </span>
                                                </div>
                                                <div className="order-detail-field">
                                                    <span
                                                        className="order-detail-field__label">{t.orders.detail.authentication}</span>
                                                    <span className="order-detail-field__value">
                                                        {t.orders.detail.secureApp}
                                                    </span>
                                                </div>
                                            </>
                                        )}

                                        <div className="order-detail-field">
                                            <span
                                                className="order-detail-field__label">{t.orders.detail.transactionTime}</span>
                                            <span className="order-detail-field__value">
                                                {selectedDetailOrder.paymentDetails?.paidAt
                                                    ? new Date(selectedDetailOrder.paymentDetails.paidAt).toLocaleString(dateLocale)
                                                    : new Date(selectedDetailOrder.createdAt).toLocaleString(dateLocale)}
                                            </span>
                                        </div>
                                        <div className="order-detail-field">
                                            <span
                                                className="order-detail-field__label">{t.orders.detail.securityStatus}</span>
                                            <span className="order-detail-field__value payment-success-tag">
                                                <CheckCircle2
                                                    size={13}/> {selectedDetailOrder.status === "refunded" ? t.orders.detail.refunded : t.orders.detail.sslVerified}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className="order-detail-products">
                                <div className="order-detail-products__header">
                                    <h4 className="order-detail-section-title">
                                        <Gamepad2
                                            size={16}/> {t.orders.detail.gamesTitle(selectedDetailOrder.items.length)}
                                    </h4>
                                </div>
                                <div className="order-detail-table-wrap">
                                    <table className="order-detail-table">
                                        <thead>
                                        <tr>
                                            <th>{t.orders.detail.gameTitle}</th>
                                            <th>{t.orders.detail.activationCode}</th>
                                            <th>{t.orders.detail.quantity}</th>
                                            <th className="text-right">{t.orders.detail.salePrice}</th>
                                        </tr>
                                        </thead>
                                        <tbody>
                                        {selectedDetailOrder.items.map((item) => {
                                            const cdKey = item.cdKey || generateCdKey(item.gameId, selectedDetailOrder.userId);
                                            const isRevoked = selectedDetailOrder.status === "refunded";

                                            return (
                                                <tr key={item.gameId}>
                                                    <td className="order-detail-game-cell">
                                                        {item.coverImage ? (
                                                            <img
                                                                src={item.coverImage}
                                                                alt={item.title}
                                                                className="order-detail-game-thumb"
                                                            />
                                                        ) : (
                                                            <div className="order-detail-game-thumb-placeholder">
                                                                <Gamepad2 size={18}/>
                                                            </div>
                                                        )}
                                                        <div className="order-detail-game-name">
                                                            <strong>{item.title}</strong>
                                                            <span
                                                                className="order-detail-game-id">ID: {item.gameId}</span>
                                                        </div>
                                                    </td>
                                                    <td className="order-detail-key-cell">
                                                        {isRevoked ? (
                                                            <span className="order-key-revoked-label">
                                                                    {t.orders.detail.keyRevoked}
                                                                </span>
                                                        ) : (
                                                            <div className="order-detail-key-box">
                                                                <code className="order-detail-key-code">
                                                                    {cdKey}
                                                                </code>
                                                                <button
                                                                    type="button"
                                                                    className="order-detail-copy-btn"
                                                                    onClick={() => void handleCopyKey(cdKey, item.gameId)}
                                                                    title={t.orders.detail.copyKeyTitle}
                                                                    aria-label={t.orders.detail.copyKey(item.title)}
                                                                >
                                                                    {copiedKeyId === item.gameId ? (
                                                                        <>
                                                                            <Check size={12}/> {t.orders.detail.copied}
                                                                        </>
                                                                    ) : (
                                                                        <>
                                                                            <Copy size={12}/> {t.orders.detail.copy}
                                                                        </>
                                                                    )}
                                                                </button>
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td>1</td>
                                                    <td className="text-right">
                                                        {item.originalPrice && item.originalPrice > item.price && (
                                                            <span className="order-detail-orig-price">
                                                                    {formatPrice(item.originalPrice)}
                                                                </span>
                                                        )}
                                                        <strong className="order-detail-item-price">
                                                            {item.price === 0 ? t.common.free : formatPrice(item.price)}
                                                        </strong>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            <div className="order-detail-summary-card">
                                <div className="order-detail-summary-row">
                                    <span>{t.orders.detail.subtotal(selectedDetailOrder.items.length)}</span>
                                    <span>{formatPrice(selectedDetailOrder.subtotal)}</span>
                                </div>
                                {selectedDetailOrder.discount > 0 && (
                                    <div className="order-detail-summary-row order-detail-summary-row--discount">
                                        <span>{t.orders.detail.discount}</span>
                                        <span>-{formatPrice(selectedDetailOrder.discount)}</span>
                                    </div>
                                )}
                                <div className="order-detail-summary-row">
                                    <span>{t.orders.detail.transactionFee}</span>
                                    <span className="free-text">{t.orders.detail.free}</span>
                                </div>
                                <div className="order-detail-summary-row order-detail-summary-row--total">
                                    <strong>{t.orders.detail.grandTotal}</strong>
                                    <strong className="order-detail-total-amount">
                                        {formatPrice(selectedDetailOrder.totalAmount)}
                                    </strong>
                                </div>
                            </div>
                        </div>

                        <div className="modal-box__footer order-detail-modal-footer">
                            <Link
                                to="/support/purchase-guide#activation-guide"
                                className="checkout-btn checkout-btn--secondary"
                            >
                                <Key size={15}/> {t.orders.detail.activationGuide}
                            </Link>

                            {selectedDetailOrder.status === "completed" && (() => {
                                const days =
                                    (currentTime - new Date(selectedDetailOrder.createdAt).getTime()) /
                                    (1000 * 60 * 60 * 24);
                                if (days <= 14) {
                                    return (
                                        <button
                                            type="button"
                                            className="checkout-btn checkout-btn--danger-outline"
                                            onClick={() => {
                                                const ord = selectedDetailOrder;
                                                setSelectedDetailOrder(null);
                                                setRefundOrder(ord);
                                            }}
                                        >
                                            <RotateCcw size={14}/> {t.orders.detail.requestRefund}
                                        </button>
                                    );
                                }
                                return null;
                            })()}

                            {selectedDetailOrder.status !== "refunded" && (
                                <Link
                                    to="/library"
                                    className="checkout-btn checkout-btn--primary"
                                    onClick={() => setSelectedDetailOrder(null)}
                                >
                                    <Gamepad2 size={15}/> {t.orders.detail.goLibrary}
                                </Link>
                            )}

                            <button
                                type="button"
                                className="checkout-btn checkout-btn--ghost"
                                onClick={() => setSelectedDetailOrder(null)}
                            >
                                {t.orders.detail.close}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {refundOrder && (
                <div className="modal-overlay" role="dialog" aria-modal="true">
                    <div className="modal-box">
                        <div className="modal-box__header">
                            <h3 className="modal-box__title">
                                {t.orders.detail.refundModalTitle(refundOrder.id)}
                            </h3>

                            <button
                                type="button"
                                className="modal-box__close"
                                onClick={() => setRefundOrder(null)}
                            >
                                ×
                            </button>
                        </div>

                        <div className="modal-box__body">
                            <div
                                className="checkout-notice"
                                style={{marginBottom: 16}}
                            >
                                <ShieldCheck
                                    size={20}
                                    className="checkout-notice__icon"
                                />
                                <div className="checkout-notice__text">
                                    <strong>
                                        {t.orders.detail.refundPolicy}
                                    </strong>
                                    <ul>
                                        <li>
                                            {t.orders.detail.refundPolicy1}
                                        </li>
                                        <li>
                                            {t.orders.detail.refundPolicy2}
                                        </li>
                                    </ul>
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label">
                                    {t.orders.detail.chooseReason}
                                </label>

                                <select
                                    className="form-select"
                                    value={refundReason}
                                    onChange={(e) => setRefundReason(e.target.value)}
                                >
                                    <option
                                        value={isVi ? "Mua nhầm bản game / không muốn chơi nữa" : "Bought the wrong game / no longer want to play"}>
                                        {t.orders.detail.reasonWrong}
                                    </option>
                                    <option
                                        value={isVi ? "Cấu hình máy tính không đáp ứng" : "Computer does not meet minimum requirements"}>
                                        {t.orders.detail.reasonSpecs}
                                    </option>
                                    <option
                                        value={isVi ? "Gặp lỗi kỹ thuật khi cài đặt" : "Technical issue during installation or launch"}>
                                        {t.orders.detail.reasonTechnical}
                                    </option>
                                    <option
                                        value={isVi ? "Lý do khác" : "Other reason"}>{t.orders.detail.reasonOther}</option>
                                </select>
                            </div>

                            {refundSuccessMsg && (
                                <div className="checkout-alert checkout-alert--success">
                                    {refundSuccessMsg}
                                </div>
                            )}

                            {refundErrorMsg && (
                                <div className="checkout-alert checkout-alert--danger">
                                    {refundErrorMsg}
                                </div>
                            )}
                        </div>

                        <div className="modal-box__footer">
                            <button
                                type="button"
                                className="checkout-btn checkout-btn--ghost"
                                onClick={() => setRefundOrder(null)}
                                disabled={isSubmittingRefund}
                            >
                                {t.orders.detail.cancel}
                            </button>

                            <button
                                type="button"
                                className="checkout-btn checkout-btn--danger"
                                onClick={handleRefundSubmit}
                                disabled={isSubmittingRefund}
                            >
                                {isSubmittingRefund
                                    ? t.orders.detail.sending
                                    : t.orders.detail.sendRequest}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

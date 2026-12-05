import { useState, useEffect, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import {
    CreditCard,
    QrCode,
    Wallet,
    CheckCircle2,
    XCircle,
    AlertCircle,
    ArrowRight,
    ArrowLeft,
    ShieldCheck,
    Lock,
    RefreshCw,
    Clock,
    Sparkles,
    ShoppingBag,
    Trash2,
    CheckCircle,
    Ticket,
    FileText,
    Gift,
    Mail,
    MessageSquare,
    Copy,
    Check,
    User,
    Send,
    ExternalLink,
} from "lucide-react";
import { useAuth } from "../auth/useAuth";
import { luckyWheelService } from "../services/luckyWheelService";
import type { UserVoucher } from "../types/voucher";
import type { Game } from "../types/game";
import { emailService, buildMailtoUrl, type SentEmailRecord } from "../services/emailService";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import {
    selectCartItems,
    selectCartTotal,
    selectCartOriginalTotal,
    selectCartSavings,
    removeFromCart,
    clearCart,
} from "../store/cartSlice";
import { selectGames } from "../store/gamesSlice";
import { orderService } from "../services/orderService";
import type { PaymentMethod, Order } from "../types/order";
import { useI18n } from "../i18n/I18nContext";

type CheckoutStep = "review" | "payment_select" | "processing" | "result";

interface DirectCheckoutSession {
    sessionId: string;
    game: Game;
    isGift: boolean;
}

const DIRECT_CHECKOUT_STORAGE_KEY = "ata-direct-checkout";

function readDirectCheckoutFromStorage(): DirectCheckoutSession | null {
    try {
        const raw = sessionStorage.getItem(DIRECT_CHECKOUT_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as DirectCheckoutSession;
        if (parsed && parsed.game && parsed.game.id) {
            return parsed;
        }
        return null;
    } catch {
        return null;
    }
}

const TEST_CARDS = {
    number: "4242 4242 4242 4242",
    holder: "NGUYEN VAN A",
    expiry: "12/28",
    cvv: "123",
};

export default function Checkout() {
    const dispatch = useAppDispatch();
    const { user } = useAuth();
    const location = useLocation();
    const { t, locale, formatPrice } = useI18n();
    const isVi = locale === "vi";

    const locationState = location.state as {
        appliedVoucher?: UserVoucher;
        directCheckout?: DirectCheckoutSession;
    } | null;

    const [directCheckout] = useState<DirectCheckoutSession | null>(() => {
        if (locationState?.directCheckout) return locationState.directCheckout;
        if (locationState?.appliedVoucher) return null;
        return readDirectCheckoutFromStorage();
    });

    const isDirectCheckout = Boolean(directCheckout);

    const cartItems = useAppSelector(selectCartItems);
    const cartTotal = useAppSelector(selectCartTotal);
    const originalTotal = useAppSelector(selectCartOriginalTotal);
    const savings = useAppSelector(selectCartSavings);
    const allGames = useAppSelector(selectGames);

    const checkoutItems = useMemo(
        () => (directCheckout ? [{ game: directCheckout.game, quantity: 1 }] : cartItems),
        [directCheckout, cartItems]
    );

    const checkoutTotal = useMemo(
        () => (directCheckout ? directCheckout.game.price : cartTotal),
        [directCheckout, cartTotal]
    );

    const checkoutOriginalTotal = useMemo(
        () => (directCheckout ? directCheckout.game.originalPrice : originalTotal),
        [directCheckout, originalTotal]
    );

    const checkoutSavings = useMemo(
        () =>
            directCheckout
                ? Math.max(0, directCheckout.game.originalPrice - directCheckout.game.price)
                : savings,
        [directCheckout, savings]
    );

    const [appliedVoucher, setAppliedVoucher] = useState<UserVoucher | null>(() => {
        if (directCheckout) return null;
        const stateVoucher = locationState?.appliedVoucher;
        if (stateVoucher) return stateVoucher;
        try {
            const raw = localStorage.getItem("ata-applied-voucher");
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    });
    const [voucherCodeInput, setVoucherCodeInput] = useState("");
    const [voucherError, setVoucherError] = useState("");

    const voucherDiscount = useMemo(() => {
        if (!appliedVoucher) return 0;
        if (appliedVoucher.type === "PERCENT") {
            return Math.round((checkoutTotal * appliedVoucher.value) / 100);
        }
        if (appliedVoucher.type === "FIXED") {
            return Math.min(checkoutTotal, appliedVoucher.value);
        }
        return 0;
    }, [appliedVoucher, checkoutTotal]);

    const finalTotal = Math.max(0, checkoutTotal - voucherDiscount);

    const [isGift, setIsGift] = useState<boolean>(() => Boolean(directCheckout?.isGift));
    const [recipientName, setRecipientName] = useState("");
    const [recipientEmail, setRecipientEmail] = useState("");
    const [giftMessage, setGiftMessage] = useState("");
    const [giftEmailError, setGiftEmailError] = useState("");
    const [cartSessionId] = useState(
        () => `cart-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    );
    const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);
    const [sentEmailRecord, setSentEmailRecord] = useState<SentEmailRecord | null>(null);
    const [showEmailPreview, setShowEmailPreview] = useState(false);

    const [step, setStep] = useState<CheckoutStep>("review");
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("visa");
    const [ewalletProvider, setEwalletProvider] = useState<"momo" | "vnpay">("momo");

    const [cardNumber, setCardNumber] = useState("");
    const [cardHolder, setCardHolder] = useState("");
    const [cardExpiry, setCardExpiry] = useState("");
    const [cardCvv, setCardCvv] = useState("");
    const [cardErrors, setCardErrors] = useState<Record<string, string>>({});

    const [simulateFail] = useState(false);
    const [processingStepText, setProcessingStepText] = useState(t.checkout.connecting);
    const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
    const [paymentError, setPaymentError] = useState<string | null>(null);
    const [isExecutingPayment, setIsExecutingPayment] = useState(false);
    const [ownedGameIds, setOwnedGameIds] = useState<string[]>([]);
    const [isCheckingDuplicates, setIsCheckingDuplicates] = useState(true);

    const [qrSecondsLeft, setQrSecondsLeft] = useState(900);

    const checkoutGameIds = useMemo(
        () => checkoutItems.map((item) => item.game.id),
        [checkoutItems]
    );

    useEffect(() => {
        let isCurrent = true;
        async function runDuplicateCheck() {
            if (!user) return;
            setIsCheckingDuplicates(true);
            try {
                const owned = await orderService.checkDuplicateOwnership(user.id, checkoutGameIds);
                if (isCurrent) {
                    setOwnedGameIds(owned);
                }
            } catch {
                if (isCurrent) setOwnedGameIds([]);
            } finally {
                if (isCurrent) setIsCheckingDuplicates(false);
            }
        }
        void runDuplicateCheck();
        return () => {
            isCurrent = false;
        };
    }, [user, checkoutGameIds]);

    useEffect(() => {
        if (paymentMethod !== "qr" && paymentMethod !== "ewallet") return;
        const timer = setInterval(() => {
            setQrSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [paymentMethod]);

    const formatTimer = (totalSeconds: number) => {
        const mins = Math.floor(totalSeconds / 60);
        const secs = totalSeconds % 60;
        return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    };

    const blockingOwnedIds = isGift ? [] : ownedGameIds;
    const hasDuplicates = blockingOwnedIds.length > 0;

    const validateGiftFields = (): boolean => {
        if (!isGift) {
            setGiftEmailError("");
            return true;
        }
        const trimmed = recipientEmail.trim();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!trimmed || !emailRegex.test(trimmed)) {
            setGiftEmailError(
                isVi
                    ? "Vui lòng nhập email người nhận hợp lệ."
                    : "Please enter a valid recipient email."
            );
            return false;
        }
        if (user?.email && trimmed.toLowerCase() === user.email.trim().toLowerCase()) {
            setGiftEmailError(
                isVi
                    ? "Email người nhận không được trùng với email tài khoản của bạn."
                    : "Recipient email cannot be the same as your account email."
            );
            return false;
        }
        setGiftEmailError("");
        return true;
    };

    const fillSandboxCard = () => {
        setCardNumber(TEST_CARDS.number);
        setCardHolder(TEST_CARDS.holder);
        setCardExpiry(TEST_CARDS.expiry);
        setCardCvv(TEST_CARDS.cvv);
        setCardErrors({});
    };

    const validateCard = (): boolean => {
        const errors: Record<string, string> = {};
        const cleanedNumber = cardNumber.replace(/\s+/g, "");
        if (!cleanedNumber || cleanedNumber.length < 15) {
            errors.cardNumber = t.checkout.cardNumberError;
        }
        if (!cardHolder.trim()) {
            errors.cardHolder = t.checkout.cardHolderError;
        }
        if (!cardExpiry.trim() || !/^\d{2}\/\d{2}$/.test(cardExpiry)) {
            errors.cardExpiry = t.checkout.cardExpiryError;
        }
        if (!cardCvv.trim() || cardCvv.length < 3) {
            errors.cardCvv = t.checkout.cardCvvError;
        }
        setCardErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleExecutePayment = async () => {
        if (!user || isExecutingPayment) return;

        if (!validateGiftFields()) {
            setStep("review");
            return;
        }

        if (paymentMethod === "visa" && !validateCard()) {
            return;
        }

        setIsExecutingPayment(true);
        setStep("processing");
        setPaymentError(null);

        try {
            setProcessingStepText(t.checkout.connectingSsl);
            await new Promise((res) => setTimeout(res, 600));

            setProcessingStepText(t.checkout.validating);
            const validation = await orderService.validateCartAndPrices(
                checkoutItems.map((ci) => ({ gameId: ci.game.id, clientPrice: ci.game.price })),
                allGames
            );

            if (!validation.valid) {
                throw new Error(t.checkout.unavailable);
            }

            await new Promise((res) => setTimeout(res, 600));

            if (simulateFail) {
                throw new Error(t.checkout.sandboxFail);
            }

            setProcessingStepText(t.checkout.confirmed);
            await new Promise((res) => setTimeout(res, 600));

            const orderPayload = {
                userId: user.id,
                userEmail: user.email,
                userName: user.name,
                items: validation.validatedItems,
                subtotal: checkoutOriginalTotal,
                discount: checkoutSavings + voucherDiscount,
                fee: 0,
                totalAmount: finalTotal,
                paymentMethod,
                isGift,
                recipientEmail: isGift ? recipientEmail.trim() : undefined,
                recipientName: isGift ? recipientName.trim() || undefined : undefined,
                giftMessage: isGift ? giftMessage.trim() || undefined : undefined,
                checkoutSessionId: directCheckout?.sessionId ?? cartSessionId,
                cardDetails:
                    paymentMethod === "visa"
                        ? {
                              cardNumber,
                              cardHolder,
                              expiry: cardExpiry,
                              cvv: cardCvv,
                          }
                        : undefined,
                walletType: paymentMethod === "ewallet" ? ewalletProvider : undefined,
            };

            const order = await orderService.processOrder(orderPayload);
            setCreatedOrder(order);
            setSentEmailRecord(emailService.getSentEmailByOrderId(order.id));
            if (appliedVoucher?.id) {
                luckyWheelService.markVoucherUsed(appliedVoucher.id);
            }
            if (isDirectCheckout) {
                try {
                    sessionStorage.removeItem(DIRECT_CHECKOUT_STORAGE_KEY);
                } catch {
                    // Ignore storage errors
                }
            } else {
                localStorage.removeItem("ata-applied-voucher");
                dispatch(clearCart());
            }

            setStep("result");
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : t.checkout.transactionError;
            setPaymentError(message);
            setStep("result");
        } finally {
            setIsExecutingPayment(false);
        }
    };

    if (checkoutItems.length === 0 && step !== "result") {
        return (
            <div className="checkout-page">
                <div className="checkout-empty">
                    <div className="checkout-empty__icon">
                        <ShoppingBag size={64} />
                    </div>
                    <h2 className="checkout-empty__title">{t.cart.empty}</h2>
                    <p className="checkout-empty__desc">
                        {t.checkout.emptyCart}
                    </p>
                    <Link to="/store" className="checkout-btn checkout-btn--primary">
                        {t.library.viewStore}
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="checkout-page">
            <div className="checkout-header">
                <div className="checkout-header__title-group">
                    <h1 className="checkout-header__title">{t.checkout.title}</h1>
                    <p className="checkout-header__subtitle">
                        {t.checkout.account} <strong>{user?.name}</strong> ({user?.email})
                    </p>
                </div>

                <div className="checkout-stepper" aria-label={t.checkout.title}>
                    <div className={`stepper-step ${step === "review" ? "stepper-step--active" : "stepper-step--done"}`}>
                        <div className="stepper-step__circle">
                            1
                        </div>
                        <span className="stepper-step__label">{t.checkout.review}</span>
                    </div>
                    <div className="stepper-line" />
                    <div
                        className={`stepper-step ${
                            step === "payment_select"
                                ? "stepper-step--active"
                                : step === "processing" || step === "result"
                                ? "stepper-step--done"
                                : ""
                        }`}
                    >
                        <div className="stepper-step__circle">
                            2
                        </div>
                        <span className="stepper-step__label">{t.checkout.paymentMethod}</span>
                    </div>
                    <div className="stepper-line" />
                    <div className={`stepper-step ${step === "result" ? "stepper-step--active" : ""}`}>
                        <div className="stepper-step__circle">3</div>
                        <span className="stepper-step__label">{t.checkout.result}</span>
                    </div>
                </div>
            </div>

            {step === "review" && (
                <div className="checkout-layout">
                    <div className="checkout-main">
                        {hasDuplicates && (
                            <div className="checkout-alert checkout-alert--warning" role="alert">
                                <AlertCircle size={22} className="checkout-alert__icon" />
                                <div className="checkout-alert__content">
                                    <h4 className="checkout-alert__title">{t.checkout.duplicateTitle}</h4>
                                    <p className="checkout-alert__text">
                                        {t.checkout.duplicateText}
                                    </p>
                                    <ul className="checkout-alert__list">
                                        {checkoutItems
                                            .filter((item) => ownedGameIds.includes(item.game.id))
                                            .map((item) => (
                                                <li key={item.game.id} className="checkout-alert__item">
                                                    <span>{item.game.title}</span>
                                                    {!isDirectCheckout && (
                                                        <button
                                                            type="button"
                                                            className="checkout-alert__remove-btn"
                                                            onClick={() => dispatch(removeFromCart(item.game.id))}
                                                        >
                                                            <Trash2 size={13} /> {t.checkout.removeFromOrder}
                                                        </button>
                                                    )}
                                                </li>
                                            ))}
                                    </ul>
                                </div>
                            </div>
                        )}

                        <div className="checkout-card">
                            <div className="checkout-card__header">
                                <h2 className="checkout-card__title">
                                    {t.checkout.digitalList(checkoutItems.length)}
                                </h2>
                                {isDirectCheckout && (
                                    <span className="checkout-badge checkout-badge--direct">
                                        {isGift
                                            ? isVi
                                                ? "Mua tặng bạn bè"
                                                : "Gift Checkout"
                                            : isVi
                                            ? "Mua ngay"
                                            : "Direct Checkout"}
                                    </span>
                                )}
                            </div>

                            <ul className="checkout-items-list" role="list">
                                {checkoutItems.map(({ game }) => {
                                    const isOwned = ownedGameIds.includes(game.id);
                                    return (
                                        <li key={game.id} className="checkout-item">
                                            <img
                                                src={game.coverImage}
                                                alt={game.title}
                                                className="checkout-item__thumb"
                                                loading="lazy"
                                            />
                                            <div className="checkout-item__details">
                                                <div className="checkout-item__top">
                                                    <h3 className="checkout-item__title">{game.title}</h3>
                                                    {isOwned && !isGift && (
                                                        <span className="checkout-badge checkout-badge--owned">
                                                            {t.checkout.alreadyOwned}
                                                        </span>
                                                    )}
                                                    {isGift && (
                                                        <span className="checkout-badge checkout-badge--gift">
                                                            <Gift size={12} /> {isVi ? "Quà tặng" : "Gift"}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="checkout-item__meta">
                                                    <span>{game.genre}</span> · <span>{game.developer}</span>
                                                </p>
                                                <div className="checkout-item__digital-note">
                                                    <ShieldCheck size={14} />
                                                    <span>
                                                        {isGift
                                                            ? isVi
                                                                ? "CD-Key sẽ được gửi đến email người nhận"
                                                                : "CD-Key will be sent to recipient's email"
                                                            : t.checkout.digitalNote}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="checkout-item__price">
                                                {game.discountPercent > 0 && (
                                                    <del className="checkout-item__del">{formatPrice(game.originalPrice)}</del>
                                                )}
                                                <span className="checkout-item__final-price">
                                                    {game.price === 0 ? t.checkout.free : formatPrice(game.price)}
                                                </span>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>

                        <div className="checkout-card checkout-gift-card">
                            <label className="checkout-gift-toggle" htmlFor="checkout-is-gift">
                                <input
                                    id="checkout-is-gift"
                                    type="checkbox"
                                    checked={isGift}
                                    onChange={(e) => {
                                        setIsGift(e.target.checked);
                                        setGiftEmailError("");
                                    }}
                                />
                                <Gift size={18} className="checkout-gift-toggle__icon" />
                                <div className="checkout-gift-toggle__text">
                                    <strong>
                                        {isVi ? "Mua làm quà tặng cho bạn bè" : "Purchase as a gift for a friend"}
                                    </strong>
                                    <span>
                                        {isVi
                                            ? "Gửi CD-Key trực tiếp đến email bạn bè. Game sẽ không thêm vào thư viện của bạn."
                                            : "Send CD-Key directly to your friend's email. The game will not be added to your library."}
                                    </span>
                                </div>
                            </label>

                            {isGift && (
                                <div className="checkout-gift-fields">
                                    <div className="form-group">
                                        <label htmlFor="gift-recipient-name" className="form-label">
                                            <User size={14} />{" "}
                                            {isVi ? "Tên người nhận (tùy chọn)" : "Recipient name (optional)"}
                                        </label>
                                        <input
                                            id="gift-recipient-name"
                                            type="text"
                                            className="form-input"
                                            placeholder={isVi ? "Ví dụ: Minh Anh" : "e.g. Alex"}
                                            value={recipientName}
                                            onChange={(e) => setRecipientName(e.target.value)}
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="gift-recipient-email" className="form-label">
                                            <Mail size={14} />{" "}
                                            {isVi ? "Email người nhận" : "Recipient email"}{" "}
                                            <span className="text-danger">*</span>
                                        </label>
                                        <input
                                            id="gift-recipient-email"
                                            type="email"
                                            className={`form-input ${giftEmailError ? "form-input--error" : ""}`}
                                            placeholder="friend@example.com"
                                            value={recipientEmail}
                                            onChange={(e) => {
                                                setRecipientEmail(e.target.value);
                                                if (giftEmailError) setGiftEmailError("");
                                            }}
                                        />
                                        {giftEmailError && (
                                            <span className="form-error" role="alert">
                                                {giftEmailError}
                                            </span>
                                        )}
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="gift-message" className="form-label">
                                            <MessageSquare size={14} />{" "}
                                            {isVi ? "Lời nhắn tặng (tùy chọn)" : "Gift message (optional)"}
                                        </label>
                                        <textarea
                                            id="gift-message"
                                            rows={3}
                                            maxLength={300}
                                            className="form-input checkout-gift-textarea"
                                            placeholder={
                                                isVi
                                                    ? "Chúc bạn chơi game thật vui vẻ!"
                                                    : "Have fun playing this game!"
                                            }
                                            value={giftMessage}
                                            onChange={(e) => setGiftMessage(e.target.value)}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="checkout-notice">
                            <ShieldCheck size={20} className="checkout-notice__icon" />
                            <div className="checkout-notice__text">
                                <strong>{t.checkout.benefitTitle}</strong>
                                <ul>
                                    <li>{t.checkout.benefitKey}</li>
                                    <li>{t.checkout.benefitFee}</li>
                                    <li>{t.checkout.benefitRefund}</li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    <aside className="checkout-sidebar">
                        <div className="checkout-summary-card">
                            <h3 className="checkout-summary-card__title">{t.checkout.orderSummary}</h3>

                            <div className="checkout-summary-card__rows">
                                <div className="checkout-summary-card__row">
                                    <span>{t.checkout.subtotalGames(checkoutItems.length)}</span>
                                    <span>{formatPrice(checkoutOriginalTotal)}</span>
                                </div>
                                {checkoutSavings > 0 && (
                                    <div className="checkout-summary-card__row checkout-summary-card__row--saving">
                                        <span>{t.checkout.promotion}</span>
                                        <span>- {formatPrice(checkoutSavings)}</span>
                                    </div>
                                )}
                                <div className="checkout-summary-card__row">
                                    <span>{t.checkout.paymentFee}</span>
                                    <span className="checkout-summary-card__free">{t.checkout.noFee}</span>
                                </div>
                                <div className="checkout-summary-card__row">
                                    <span>{t.checkout.deliveryMethod}</span>
                                    <span>
                                        {isGift
                                            ? isVi
                                                ? "Gửi CD-Key qua Email"
                                                : "CD-Key via Email"
                                            : t.checkout.onlineLibrary}
                                    </span>
                                </div>

                                {voucherDiscount > 0 && (
                                    <div className="checkout-summary-card__row checkout-summary-card__row--saving">
                                        <span>{t.cart.voucher} ({appliedVoucher?.code})</span>
                                        <span>- {formatPrice(voucherDiscount)}</span>
                                    </div>
                                )}

                                <div className="checkout-summary-card__divider" />

                                <div className="checkout-summary-card__row checkout-summary-card__row--total">
                                    <span>{t.checkout.total}</span>
                                    <span className="checkout-summary-card__total-amount">
                                        {formatPrice(finalTotal)}
                                    </span>
                                </div>
                            </div>
                            <div className="checkout-voucher-section">
                                {appliedVoucher ? (
                                    <div className="checkout-voucher-applied-box">
                                        <div className="voucher-applied-title">
                                            <Ticket size={15} />
                                            <span>{t.checkout.voucherApplied(appliedVoucher.code, formatPrice(voucherDiscount))}</span>
                                        </div>
                                        <button
                                            type="button"
                                            className="voucher-remove-link"
                                            onClick={() => {
                                                setAppliedVoucher(null);
                                                localStorage.removeItem("ata-applied-voucher");
                                            }}
                                        >
                                            {t.checkout.removeVoucher}
                                        </button>
                                    </div>
                                ) : (
                                    <div className="checkout-voucher-form">
                                        <input
                                            type="text"
                                            placeholder={t.checkout.voucherPlaceholder}
                                            value={voucherCodeInput}
                                            onChange={(e) => {
                                                setVoucherCodeInput(e.target.value);
                                                setVoucherError("");
                                            }}
                                            className="checkout-voucher-input"
                                        />
                                        <button
                                            type="button"
                                            className="checkout-voucher-btn"
                                            onClick={() => {
                                                const res = luckyWheelService.validateAndApplyVoucher(voucherCodeInput, checkoutTotal, user?.id, locale);
                                                if (res.success && res.voucher) {
                                                    setAppliedVoucher(res.voucher);
                                                    setVoucherError("");
                                                    localStorage.setItem("ata-applied-voucher", JSON.stringify(res.voucher));
                                                } else {
                                                    setVoucherError(res.error || t.checkout.invalidVoucher);
                                                }
                                            }}
                                        >
                                            {t.checkout.apply}
                                        </button>
                                    </div>
                                )}
                                {voucherError && <p className="checkout-voucher-error-msg">{voucherError}</p>}
                            </div>

                            <button
                                type="button"
                                className="checkout-btn checkout-btn--primary checkout-btn--full"
                                disabled={hasDuplicates || (!isGift && isCheckingDuplicates)}
                                onClick={() => {
                                    if (!validateGiftFields()) return;
                                    setStep("payment_select");
                                }}
                            >
                                <span>{t.checkout.continuePaymentMethod}</span>
                                <ArrowRight size={18} />
                            </button>

                            {hasDuplicates && (
                                <p className="checkout-summary-card__warn-msg">
                                    {t.checkout.removeDuplicates}
                                </p>
                            )}

                            <Link
                                to={isDirectCheckout && directCheckout ? `/games/${directCheckout.game.id}` : "/cart"}
                                className="checkout-btn checkout-btn--ghost checkout-btn--full"
                            >
                                <ArrowLeft size={16} />{" "}
                                {isDirectCheckout
                                    ? isVi
                                        ? "Quay lại chi tiết game"
                                        : "Back to game details"
                                    : t.checkout.back}
                            </Link>
                        </div>
                    </aside>
                </div>
            )}

            {step === "payment_select" && (
                <div className="checkout-layout">
                    <div className="checkout-main">
                        <div className="checkout-card">
                            <div className="checkout-card__header">
                                <h2 className="checkout-card__title">{t.checkout.selectPaymentMethod}</h2>
                            </div>

                            <div className="payment-methods-grid">
                                <button
                                    type="button"
                                    className={`payment-option ${paymentMethod === "visa" ? "payment-option--active" : ""}`}
                                    onClick={() => setPaymentMethod("visa")}
                                >
                                    <div className="payment-option__radio">
                                        {paymentMethod === "visa" && <div className="payment-option__dot" />}
                                    </div>
                                    <CreditCard size={28} className="payment-option__icon" />
                                    <div className="payment-option__info">
                                        <span className="payment-option__name">Visa / Mastercard</span>
                                        <span className="payment-option__sub">{t.checkout.internationalCard}</span>
                                    </div>
                                </button>

                                <button
                                    type="button"
                                    className={`payment-option ${paymentMethod === "qr" ? "payment-option--active" : ""}`}
                                    onClick={() => setPaymentMethod("qr")}
                                >
                                    <div className="payment-option__radio">
                                        {paymentMethod === "qr" && <div className="payment-option__dot" />}
                                    </div>
                                    <QrCode size={28} className="payment-option__icon" />
                                    <div className="payment-option__info">
                                        <span className="payment-option__name">{t.checkout.qrTransfer}</span>
                                        <span className="payment-option__sub">{t.checkout.qrBank}</span>
                                    </div>
                                </button>

                                <button
                                    type="button"
                                    className={`payment-option ${paymentMethod === "ewallet" ? "payment-option--active" : ""}`}
                                    onClick={() => setPaymentMethod("ewallet")}
                                >
                                    <div className="payment-option__radio">
                                        {paymentMethod === "ewallet" && <div className="payment-option__dot" />}
                                    </div>
                                    <Wallet size={28} className="payment-option__icon" />
                                    <div className="payment-option__info">
                                        <span className="payment-option__name">{t.checkout.ewallet}</span>
                                        <span className="payment-option__sub">MoMo / VNPAY</span>
                                    </div>
                                </button>
                            </div>

                            <div className="payment-details-panel">
                                {paymentMethod === "visa" && (
                                    <div className="payment-form">
                                        <div className="payment-form__header">
                                            <h3 className="payment-form__title">{t.checkout.cardTitle}</h3>
                                            <button
                                                type="button"
                                                className="sandbox-fill-btn"
                                                onClick={fillSandboxCard}
                                                title={t.checkout.fillSandboxTitle}
                                            >
                                                <Sparkles size={14} /> {t.checkout.fillSandbox}
                                            </button>
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="card-number" className="form-label">
                                                {t.checkout.cardNumber} <span className="text-danger">*</span>
                                            </label>
                                            <input
                                                id="card-number"
                                                type="text"
                                                className={`form-input ${cardErrors.cardNumber ? "form-input--error" : ""}`}
                                                placeholder="4242 •••• •••• 4242"
                                                maxLength={19}
                                                value={cardNumber}
                                                onChange={(e) => setCardNumber(e.target.value)}
                                            />
                                            {cardErrors.cardNumber && (
                                                <span className="form-error">{cardErrors.cardNumber}</span>
                                            )}
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="card-holder" className="form-label">
                                                {t.checkout.cardHolder} <span className="text-danger">*</span>
                                            </label>
                                            <input
                                                id="card-holder"
                                                type="text"
                                                className={`form-input ${cardErrors.cardHolder ? "form-input--error" : ""}`}
                                                placeholder="NGUYEN VAN A"
                                                value={cardHolder}
                                                onChange={(e) => setCardHolder(e.target.value)}
                                            />
                                            {cardErrors.cardHolder && (
                                                <span className="form-error">{cardErrors.cardHolder}</span>
                                            )}
                                        </div>

                                        <div className="form-row">
                                            <div className="form-group">
                                                <label htmlFor="card-expiry" className="form-label">
                                                    {t.checkout.cardExpiry} <span className="text-danger">*</span>
                                                </label>
                                                <input
                                                    id="card-expiry"
                                                    type="text"
                                                    className={`form-input ${cardErrors.cardExpiry ? "form-input--error" : ""}`}
                                                    placeholder="12/28"
                                                    maxLength={5}
                                                    value={cardExpiry}
                                                    onChange={(e) => setCardExpiry(e.target.value)}
                                                />
                                                {cardErrors.cardExpiry && (
                                                    <span className="form-error">{cardErrors.cardExpiry}</span>
                                                )}
                                            </div>
                                            <div className="form-group">
                                                <label htmlFor="card-cvv" className="form-label">
                                                    {t.checkout.cardCvv} <span className="text-danger">*</span>
                                                </label>
                                                <input
                                                    id="card-cvv"
                                                    type="password"
                                                    className={`form-input ${cardErrors.cardCvv ? "form-input--error" : ""}`}
                                                    placeholder="•••"
                                                    maxLength={4}
                                                    value={cardCvv}
                                                    onChange={(e) => setCardCvv(e.target.value)}
                                                />
                                                {cardErrors.cardCvv && (
                                                    <span className="form-error">{cardErrors.cardCvv}</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {paymentMethod === "qr" && (
                                    <div className="payment-qr-view">
                                        <div className="qr-box">
                                            <div className="qr-box__timer">
                                                <Clock size={15} />
                                                <span>{t.checkout.qrExpires} <strong>{formatTimer(qrSecondsLeft)}</strong></span>
                                            </div>

                                            <div className="qr-box__image-wrapper">
                                                <svg
                                                    className="qr-box__svg"
                                                    viewBox="0 0 200 200"
                                                    width="180"
                                                    height="180"
                                                    aria-label={t.checkout.qrAriaLabel}
                                                >
                                                    <rect width="200" height="200" fill="#ffffff" rx="10" />
                                                    <rect x="20" y="20" width="45" height="45" fill="#0b1120" rx="4" />
                                                    <rect x="27" y="27" width="31" height="31" fill="#ffffff" />
                                                    <rect x="34" y="34" width="17" height="17" fill="#1674cf" />
                                                    <rect x="135" y="20" width="45" height="45" fill="#0b1120" rx="4" />
                                                    <rect x="142" y="27" width="31" height="31" fill="#ffffff" />
                                                    <rect x="149" y="34" width="17" height="17" fill="#1674cf" />
                                                    <rect x="20" y="135" width="45" height="45" fill="#0b1120" rx="4" />
                                                    <rect x="27" y="142" width="31" height="31" fill="#ffffff" />
                                                    <rect x="34" y="149" width="17" height="17" fill="#1674cf" />
                                                    <rect x="75" y="25" width="12" height="12" fill="#0b1120" />
                                                    <rect x="95" y="35" width="18" height="12" fill="#0b1120" />
                                                    <rect x="75" y="55" width="20" height="15" fill="#1674cf" />
                                                    <rect x="105" y="60" width="15" height="25" fill="#0b1120" />
                                                    <rect x="30" y="75" width="25" height="12" fill="#0b1120" />
                                                    <rect x="25" y="95" width="18" height="18" fill="#1674cf" />
                                                    <rect x="70" y="85" width="40" height="40" fill="#0b1120" rx="4" />
                                                    <rect x="80" y="95" width="20" height="20" fill="#ffffff" />
                                                    <rect x="85" y="100" width="10" height="10" fill="#1674cf" />
                                                    <rect x="125" y="95" width="20" height="12" fill="#0b1120" />
                                                    <rect x="155" y="80" width="25" height="15" fill="#1674cf" />
                                                    <rect x="135" y="125" width="18" height="25" fill="#0b1120" />
                                                    <rect x="160" y="135" width="20" height="15" fill="#0b1120" />
                                                    <rect x="75" y="135" width="15" height="20" fill="#0b1120" />
                                                    <rect x="100" y="145" width="25" height="15" fill="#1674cf" />
                                                    <rect x="80" y="165" width="45" height="12" fill="#0b1120" />
                                                </svg>
                                            </div>
                                            <p className="qr-box__sub">{t.checkout.qrInstruction}</p>
                                        </div>

                                        <div className="qr-info-table">
                                            <div className="qr-info-table__row">
                                                <span className="qr-info-table__label">{t.checkout.bank}</span>
                                                <strong className="qr-info-table__value">
                                                    {isVi ? "MB Bank (Quân Đội)" : "MB Bank (Military Bank)"}
                                                </strong>
                                            </div>
                                            <div className="qr-info-table__row">
                                                <span className="qr-info-table__label">{t.checkout.accountNumber}</span>
                                                <strong className="qr-info-table__value">0988 7766 5588</strong>
                                            </div>
                                            <div className="qr-info-table__row">
                                                <span className="qr-info-table__label">{t.checkout.accountHolder}</span>
                                                <strong className="qr-info-table__value">
                                                    {isVi ? "CTY TNHH ATA GAMES" : "ATA GAMES CO., LTD"}
                                                </strong>
                                            </div>
                                            <div className="qr-info-table__row">
                                                <span className="qr-info-table__label">{t.checkout.amount}</span>
                                                <strong className="qr-info-table__value text-primary">
                                                    {formatPrice(finalTotal)}
                                                </strong>
                                            </div>
                                            <div className="qr-info-table__row">
                                                <span className="qr-info-table__label">{t.checkout.transferContent}</span>
                                                <strong className="qr-info-table__value qr-info-table__code">
                                                    ATAGAME {user?.id.slice(-6).toUpperCase()}
                                                </strong>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {paymentMethod === "ewallet" && (
                                    <div className="payment-ewallet-view">
                                        <div className="ewallet-tabs">
                                            <button
                                                type="button"
                                                className={`ewallet-tab ${ewalletProvider === "momo" ? "ewallet-tab--active" : ""}`}
                                                onClick={() => setEwalletProvider("momo")}
                                            >
                                                {isVi ? "Ví MoMo" : "MoMo Wallet"}
                                            </button>
                                            <button
                                                type="button"
                                                className={`ewallet-tab ${ewalletProvider === "vnpay" ? "ewallet-tab--active" : ""}`}
                                                onClick={() => setEwalletProvider("vnpay")}
                                            >
                                                {isVi ? "Ví VNPAY" : "VNPAY Wallet"}
                                            </button>
                                        </div>

                                        <div className="ewallet-instruction">
                                            <p>
                                                {t.checkout.ewalletInstruction(ewalletProvider === "momo" ? "MoMo" : "VNPAY")}
                                            </p>
                                            <div className="ewallet-badge-tag">
                                                <ShieldCheck size={16} /> {t.checkout.officialSandbox}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <aside className="checkout-sidebar">
                        <div className="checkout-summary-card">
                            <h3 className="checkout-summary-card__title">{t.checkout.orderToPay}</h3>

                            <div className="checkout-summary-card__rows">
                                <div className="checkout-summary-card__row">
                                    <span>{t.checkout.subtotal}</span>
                                    <span>{formatPrice(checkoutOriginalTotal)}</span>
                                </div>
                                {checkoutSavings > 0 && (
                                    <div className="checkout-summary-card__row checkout-summary-card__row--saving">
                                        <span>{t.checkout.discount}</span>
                                        <span>- {formatPrice(checkoutSavings)}</span>
                                    </div>
                                )}
                                {voucherDiscount > 0 && (
                                    <div className="checkout-summary-card__row checkout-summary-card__row--saving">
                                        <span>{t.cart.voucher}</span>
                                        <span>- {formatPrice(voucherDiscount)}</span>
                                    </div>
                                )}
                                {isGift && (
                                    <div className="checkout-summary-card__row">
                                        <span>{isVi ? "Người nhận quà" : "Gift recipient"}</span>
                                        <span className="checkout-summary-card__gift-email">{recipientEmail.trim()}</span>
                                    </div>
                                )}
                                <div className="checkout-summary-card__row">
                                    <span>{t.checkout.transactionFee}</span>
                                    <span className="checkout-summary-card__free">0₫</span>
                                </div>
                                <div className="checkout-summary-card__row checkout-summary-card__row--total">
                                    <span>{t.checkout.totalAmount}</span>
                                    <span className="checkout-summary-card__total-amount">
                                        {formatPrice(finalTotal)}
                                    </span>
                                </div>
                            </div>

                            <button
                                type="button"
                                className="checkout-btn checkout-btn--success checkout-btn--full"
                                disabled={isExecutingPayment}
                                onClick={handleExecutePayment}
                            >
                                <Lock size={16} />
                                <span>{isExecutingPayment ? t.checkout.processingAction : t.checkout.confirmPay}</span>
                            </button>

                            <button
                                type="button"
                                className="checkout-btn checkout-btn--ghost checkout-btn--full"
                                onClick={() => setStep("review")}
                            >
                                <ArrowLeft size={16} /> {t.checkout.reviewItems}
                            </button>
                        </div>
                    </aside>
                </div>
            )}

            {step === "processing" && (
                <div className="checkout-processing">
                    <div className="checkout-processing__card">
                        <RefreshCw size={44} className="checkout-processing__spinner" />
                        <h2 className="checkout-processing__title">{t.checkout.processingTitle}</h2>
                        <p className="checkout-processing__desc">{processingStepText}</p>
                        <div className="checkout-processing__progress-bar">
                            <div className="checkout-processing__progress-fill" />
                        </div>
                    </div>
                </div>
            )}

            {step === "result" && (
                <div className="checkout-result">
                    {!paymentError && createdOrder && (
                        <div className="checkout-result-card checkout-result-card--success">
                            <div className="checkout-result-card__icon checkout-result-card__icon--success">
                                <CheckCircle size={56} />
                            </div>

                            <h2 className="checkout-result-card__title">
                                {createdOrder.isGift
                                    ? isVi
                                        ? "Thanh toán quà tặng thành công!"
                                        : "Gift payment completed successfully!"
                                    : t.checkout.successTitle}
                            </h2>
                            <div className="checkout-result-meta">
                                <div>
                                    <span className="checkout-result-meta__label">{t.checkout.orderId}</span>
                                    <strong className="checkout-result-meta__value">{createdOrder.id}</strong>
                                </div>
                                <div>
                                    <span className="checkout-result-meta__label">{t.checkout.method}</span>
                                    <strong className="checkout-result-meta__value">
                                        {createdOrder.paymentMethod.toUpperCase()}
                                    </strong>
                                </div>
                                <div>
                                    <span className="checkout-result-meta__label">{t.checkout.totalAmount}</span>
                                    <strong className="checkout-result-meta__value text-primary">
                                        {formatPrice(createdOrder.totalAmount)}
                                    </strong>
                                </div>
                            </div>

                            {createdOrder.isGift && (
                                <div className="checkout-gift-result-box" role="status">
                                    <div className="checkout-gift-result-box__header">
                                        <Gift size={18} />
                                        <strong>
                                            {isVi ? "Đơn hàng quà tặng" : "Gift Order"}
                                        </strong>
                                    </div>
                                    <p className="checkout-gift-result-box__row">
                                        <span>{isVi ? "Email người nhận:" : "Recipient email:"}</span>{" "}
                                        <strong>{createdOrder.recipientEmail}</strong>
                                    </p>
                                    {createdOrder.giftMessage && (
                                        <p className="checkout-gift-result-box__row">
                                            <span>{isVi ? "Lời nhắn:" : "Message:"}</span>{" "}
                                            <em>"{createdOrder.giftMessage}"</em>
                                        </p>
                                    )}
                                    <p className="checkout-gift-result-box__notice">
                                        {isVi
                                            ? "Game không được thêm vào thư viện của bạn. Mã CD-Key đã được cấp và gửi đến email bạn bè."
                                            : "This game was not added to your library. The CD-Key has been issued and sent to your friend's email."}
                                    </p>
                                </div>
                            )}

                            {sentEmailRecord && (
                                <div className="checkout-email-delivery-box" role="status">
                                    <div className="checkout-email-delivery-box__top">
                                        <div className="checkout-email-delivery-box__status">
                                            <Send size={16} />
                                            <span>
                                                {sentEmailRecord.mode === "sandbox"
                                                    ? isVi
                                                        ? `Đã tạo email CD-Key tới ${sentEmailRecord.to} (Sandbox — cấu hình SMTP/EmailJS trong .env để gửi mail thật)`
                                                        : `CD-Key email prepared for ${sentEmailRecord.to} (Sandbox — configure SMTP/EmailJS in .env for real delivery)`
                                                    : isVi
                                                    ? `Đã gửi email thật kèm CD-Key tới ${sentEmailRecord.to}`
                                                    : `Real CD-Key email sent to ${sentEmailRecord.to}`}
                                            </span>
                                        </div>
                                        <div className="checkout-email-delivery-box__actions">
                                            <button
                                                type="button"
                                                className="order-game-item__copy-btn"
                                                onClick={() => setShowEmailPreview((prev) => !prev)}
                                            >
                                                {showEmailPreview
                                                    ? isVi
                                                        ? "Ẩn nội dung email"
                                                        : "Hide email content"
                                                    : isVi
                                                    ? "Xem nội dung email"
                                                    : "Preview email"}
                                            </button>
                                            <a
                                                href={buildMailtoUrl(
                                                    sentEmailRecord.to,
                                                    sentEmailRecord.subject,
                                                    sentEmailRecord.body
                                                )}
                                                className="order-game-item__copy-btn"
                                            >
                                                <ExternalLink size={13} />{" "}
                                                {isVi ? "Mở ứng dụng Mail" : "Open Mail App"}
                                            </a>
                                        </div>
                                    </div>
                                    {showEmailPreview && (
                                        <pre className="checkout-email-delivery-box__preview">
                                            {sentEmailRecord.body}
                                        </pre>
                                    )}
                                </div>
                            )}

                            <div className="order-games-box">
                                <h3 className="order-games-box__title">
                                    {createdOrder.isGift
                                        ? isVi
                                            ? "Mã CD-Key quà tặng đã được cấp:"
                                            : "Issued Gift CD-Keys:"
                                        : t.checkout.gamesReady}
                                </h3>
                                <ul className="order-games-list">
                                    {createdOrder.items.map((item) => (
                                        <li key={item.gameId} className="order-game-item">
                                            <div className="order-game-item__info">
                                                <strong className="order-game-item__name">{item.title}</strong>
                                                {createdOrder.isGift && item.cdKey ? (
                                                    <div className="order-game-item__gift-key-row">
                                                        <code className="order-game-item__cdkey">{item.cdKey}</code>
                                                        <button
                                                            type="button"
                                                            className="order-game-item__copy-btn"
                                                            onClick={() => {
                                                                if (navigator.clipboard && item.cdKey) {
                                                                    void navigator.clipboard.writeText(item.cdKey);
                                                                    setCopiedKeyId(item.gameId);
                                                                    window.setTimeout(() => setCopiedKeyId(null), 1800);
                                                                }
                                                            }}
                                                        >
                                                            {copiedKeyId === item.gameId ? (
                                                                <>
                                                                    <Check size={13} /> {isVi ? "Đã chép" : "Copied"}
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <Copy size={13} /> {isVi ? "Sao chép" : "Copy"}
                                                                </>
                                                            )}
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <span className="order-game-item__tag">
                                                        {t.checkout.digitalNote.replace("key", "")}
                                                    </span>
                                                )}
                                            </div>
                                            <span
                                                className={`order-game-item__badge ${
                                                    createdOrder.isGift ? "order-game-item__badge--gift" : ""
                                                }`}
                                            >
                                                {createdOrder.isGift
                                                    ? isVi
                                                        ? "Quà tặng"
                                                        : "Gift"
                                                    : t.checkout.alreadyOwned}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="checkout-result-actions">
                                {!createdOrder.isGift && (
                                    <Link to="/library" className="checkout-btn checkout-btn--primary">
                                        <CheckCircle2 size={18} /> {t.checkout.library}
                                    </Link>
                                )}
                                <Link
                                    to={createdOrder ? `/orders?detail=${createdOrder.id}` : "/orders"}
                                    className={`checkout-btn ${
                                        createdOrder.isGift ? "checkout-btn--primary" : "checkout-btn--secondary"
                                    }`}
                                >
                                    <FileText size={18} /> {t.checkout.viewOrder}
                                </Link>
                                <Link to="/store" className="checkout-btn checkout-btn--ghost">
                                    {t.checkout.continueShopping}
                                </Link>
                            </div>
                        </div>
                    )}

                    {paymentError && (
                        <div className="checkout-result-card checkout-result-card--error">
                            <div className="checkout-result-card__icon checkout-result-card__icon--error">
                                <XCircle size={56} />
                            </div>

                            <h2 className="checkout-result-card__title">{t.checkout.failedTitle}</h2>
                            <p className="checkout-result-card__desc">{paymentError}</p>

                            <div className="checkout-alert checkout-alert--danger">
                                <AlertCircle size={20} />
                                <div>
                                    {t.checkout.failedNotice}
                                </div>
                            </div>

                            <div className="checkout-result-actions">
                                <button
                                    type="button"
                                    className="checkout-btn checkout-btn--primary"
                                    onClick={() => {
                                        setPaymentError(null);
                                        setStep("payment_select");
                                    }}
                                >
                                    <RefreshCw size={16} /> {t.checkout.retryPayment}
                                </button>
                                <Link
                                    to={isDirectCheckout && directCheckout ? `/games/${directCheckout.game.id}` : "/cart"}
                                    className="checkout-btn checkout-btn--ghost"
                                >
                                    <ArrowLeft size={16} />{" "}
                                    {isDirectCheckout
                                        ? isVi
                                            ? "Quay lại chi tiết game"
                                            : "Back to game details"
                                        : t.checkout.backToCart}
                                </Link>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

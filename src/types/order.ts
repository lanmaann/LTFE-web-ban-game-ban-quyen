export type PaymentMethod = "visa" | "qr" | "ewallet" | "free";

export type OrderStatus =
    | "completed"
    | "pending"
    | "failed"
    | "refund_pending"
    | "refunded"
    | "refund_rejected";

export interface OrderItem {
    gameId: string;
    title: string;
    price: number;
    originalPrice?: number;
    coverImage?: string;
    developer?: string;
    cdKey?: string;
}

export interface PaymentDetails {
    method: PaymentMethod;
    cardLast4?: string;
    cardHolder?: string;
    qrTransactionCode?: string;
    walletType?: "momo" | "vnpay";
    paidAt: string;
}

export interface Order {
    id: string;
    userId: string;
    userEmail?: string;
    userName?: string;
    gameIds: string[];
    items: OrderItem[];
    subtotal: number;
    discount: number;
    fee: number;
    totalAmount: number;
    paymentMethod: PaymentMethod;
    paymentDetails?: PaymentDetails;
    status: OrderStatus;
    createdAt: string;
    isGift?: boolean;
    recipientEmail?: string;
    recipientName?: string;
    giftMessage?: string;
    checkoutSessionId?: string;
    emailDeliveryStatus?: "sent" | "failed";
    emailSentAt?: string;
    emailSentTo?: string;
    refundReason?: string;
    refundRequestedAt?: string;
    refundedAt?: string;
    refundRejectedAt?: string;
    refundRejectReason?: string;
    refundResponseNote?: string;
}

export interface CreateOrderPayload {
    userId: string;
    userEmail: string;
    userName: string;
    items: OrderItem[];
    subtotal: number;
    discount: number;
    fee: number;
    totalAmount: number;
    paymentMethod: PaymentMethod;
    isGift?: boolean;
    recipientEmail?: string;
    recipientName?: string;
    giftMessage?: string;
    checkoutSessionId?: string;
    emailDeliveryStatus?: "sent" | "failed";
    emailSentAt?: string;
    emailSentTo?: string;
    cardDetails?: {
        cardNumber: string;
        cardHolder: string;
        expiry: string;
        cvv: string;
    };
    walletType?: "momo" | "vnpay";
}

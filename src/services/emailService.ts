import { api } from "./api";
import type { Order, OrderItem } from "../types/order";

const SENT_EMAILS_STORAGE_KEY = "ata_sent_emails";
const SUPPORT_EMAIL = "cskh@atagames.vn";

export interface SentEmailRecord {
    id: string;
    orderId: string;
    to: string;
    subject: string;
    body: string;
    isGift: boolean;
    sentAt: string;
    mode: "emailjs" | "smtp";
}

function getStoredEmails(): SentEmailRecord[] {
    try {
        const raw = window.localStorage.getItem(SENT_EMAILS_STORAGE_KEY);
        if (!raw) return [];
        const parsed: unknown = JSON.parse(raw);
        return Array.isArray(parsed) ? (parsed as SentEmailRecord[]) : [];
    } catch {
        return [];
    }
}

function saveStoredEmail(record: SentEmailRecord): void {
    try {
        const list = getStoredEmails();
        const existingIndex = list.findIndex((item) => item.orderId === record.orderId);
        if (existingIndex >= 0) {
            list[existingIndex] = record;
        } else {
            list.unshift(record);
        }
        window.localStorage.setItem(SENT_EMAILS_STORAGE_KEY, JSON.stringify(list));
    } catch {

    }
}

export function getRecipientDisplayName(order: Order): string {
    if (order.recipientName?.trim()) return order.recipientName.trim();
    const email = order.recipientEmail?.trim() ?? "";
    if (email.includes("@")) {
        return email.split("@")[0];
    }
    return "Bạn";
}

export function buildGiftEmailContent(order: Order, item: OrderItem): {
    subject: string;
    body: string;
} {
    const recipientName = getRecipientDisplayName(order);
    const senderName = order.userName?.trim() || order.userEmail || "Bạn của bạn";
    const developer = item.developer?.trim() || "Đang cập nhật";
    const giftMessage = order.giftMessage?.trim() || "Chúc bạn chơi game thật vui vẻ!";
    const cdKey = item.cdKey?.trim() ?? "";
    if (!cdKey) {
        throw new Error("Game chưa được cấp CD-Key. Không thể tạo nội dung email quà tặng.");
    }


    const subject = `🎁 [ATA GAMES] Bạn nhận được game ${item.title} từ ${senderName}`;

    const body = `Xin chào ${recipientName}!

🎉 Bạn vừa nhận được một món quà từ ${senderName} thông qua ATA GAMES.

🎮 THÔNG TIN QUÀ TẶNG
• Tên game: ${item.title}
• Nhà phát triển: ${developer}
• Người tặng: ${senderName}

💌 Lời nhắn:
"${giftMessage}"

🔑 CD-KEY KÍCH HOẠT
${cdKey}

📌 HƯỚNG DẪN
1. Sao chép CD-Key phía trên.
2. Truy cập nền tảng phân phối tương ứng.
3. Chọn chức năng kích hoạt và nhập CD-Key để nhận game.

Lưu ý: CD-Key chỉ sử dụng một lần. Vui lòng bảo mật mã kích hoạt.

Cảm ơn bạn đã sử dụng ATA GAMES!

Chúc bạn có những trải nghiệm chơi game tuyệt vời.

ATA GAMES
Kết nối đam mê, chia sẻ trải nghiệm.
Hỗ trợ: ${SUPPORT_EMAIL}`;

    return { subject, body };

}

export function buildPersonalEmailContent(order: Order): {
    subject: string;
    body: string;
} {
    const buyerName = order.userName?.trim() || "Khách hàng";
    const lines = order.items
        .map((item, idx) => `${idx + 1}. ${item.title} — CD-Key: ${item.cdKey || "Đang cấp"}`)
        .join("\n");

    const subject = `[ATA GAME] Xác nhận đơn hàng #${order.id} & Mã kích hoạt CD-Key`;
    const body = `Xin chào ${buyerName}!

Cảm ơn bạn đã mua game bản quyền tại SportStore / ATA GAME.

Mã đơn hàng: ${order.id}

🔑 DANH SÁCH CD-KEY KÍCH HOẠT:
${lines}

Hướng dẫn nhận game:
1. Sao chép CD-Key ở trên.
2. Truy cập nền tảng phân phối game tương ứng (Steam, EA App hoặc nền tảng được chỉ định).
3. Chọn chức năng kích hoạt sản phẩm và nhập CD-Key.

ATA GAME – Kết nối đam mê, chia sẻ trải nghiệm.
Email hỗ trợ: ${SUPPORT_EMAIL}`;

    return { subject, body };
}

export function buildMailtoUrl(to: string, subject: string, body: string): string {
    return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export const emailService = {
    getSentEmailByOrderId(orderId: string): SentEmailRecord | null {
        return getStoredEmails().find((item) => item.orderId === orderId) ?? null;
    },

    async sendOrderCdKeyEmail(order: Order, forceResend = false): Promise<SentEmailRecord> {
        if (order.status !== "completed") {
            throw new Error("Đơn hàng chưa hoàn tất thanh toán. Không thể gửi email CD-Key.");
        }

        if (!forceResend) {
            if (order.emailDeliveryStatus === "sent") {
                const existing = this.getSentEmailByOrderId(order.id);
                if (existing) {
                    return existing;
                }
            }
            const existing = this.getSentEmailByOrderId(order.id);
            if (existing) {
                return existing;
            }
        }

        const isGift = Boolean(order.isGift);
        if (!order.items || order.items.length === 0) {
            throw new Error("Đơn hàng không có game.");
        }

        if (isGift && order.items.length !== 1) {
            throw new Error("Đơn hàng quà tặng chỉ được phép chứa một game.");
        }

        const firstItem = order.items[0];
        if (isGift && !firstItem?.cdKey?.trim()) {
            throw new Error("Game chưa được cấp CD-Key. Không thể gửi quà.");
        }

        if (!isGift && order.items.some((item) => !item.cdKey?.trim())) {
            throw new Error("Đơn hàng có game chưa được cấp CD-Key.");
        }

        if (isGift && !order.recipientEmail?.trim()) {
            throw new Error("Thiếu email người nhận quà.");
        }

        const to = (isGift ? order.recipientEmail : order.userEmail)?.trim() ?? "";
        if (!to) {
            throw new Error("Không có địa chỉ email người nhận để gửi CD-Key.");
        }

        const { subject, body } =
            isGift && firstItem
                ? buildGiftEmailContent(order, firstItem)
                : buildPersonalEmailContent(order);

        let mode: "emailjs" | "smtp" = "emailjs";
        let sentSuccessfully = false;

        const mailApiUrl = import.meta.env.VITE_MAIL_API_URL as string | undefined;
        if (mailApiUrl?.trim()) {
            try {
                const res = await fetch(mailApiUrl.trim(), {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        to,
                        subject,
                        text: body,
                    }),
                });
                if (res.ok) {
                    mode = "smtp";
                    sentSuccessfully = true;
                }
            } catch {
                // Chuyển sang EmailJS
            }
        }

        const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID as string | undefined;
        const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID as string | undefined;
        const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY as string | undefined;

        const isConfiguredEmailJs = Boolean(
            serviceId?.trim() &&
            templateId?.trim() &&
            publicKey?.trim()
        );

        if (!sentSuccessfully && isConfiguredEmailJs) {
            try {
                const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        service_id: serviceId!.trim(),
                        template_id: templateId!.trim(),
                        user_id: publicKey!.trim(),
                        template_params: {
                            to_email: to,
                            to_name: isGift ? getRecipientDisplayName(order) : order.userName || "Bạn",
                            from_name: order.userName || "SportStore / ATA GAME",
                            subject,
                            message: body,
                            cd_key: firstItem?.cdKey ?? "",
                            game_title: firstItem?.title ?? "",
                            developer: firstItem?.developer ?? "Đang cập nhật",
                            gift_message: order.giftMessage?.trim() || "Chúc bạn chơi game thật vui vẻ!",
                            support_email: SUPPORT_EMAIL,
                        },
                    }),
                });
                if (!res.ok) {
                    throw new Error("EmailJS không gửi được email.");
                }
                mode = "emailjs";
                sentSuccessfully = true;
            } catch (error) {
                console.error("EmailJS error:", error);
            }
        }

        if (!sentSuccessfully) {
            throw new Error("Không thể gửi email. Vui lòng thử gửi lại.");
        }

        const record: SentEmailRecord = {
            id: `mail-${Date.now()}`,
            orderId: order.id,
            to,
            subject,
            body,
            isGift,
            sentAt: new Date().toISOString(),
            mode,
        };

        saveStoredEmail(record);

        try {
            await api.post("/emails", record);
        } catch {
            // Optional json-server endpoint
        }

        return record;
    },
};

import { useState, useEffect, useCallback, useTransition } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { useI18n } from "../i18n/I18nContext";
import { luckyWheelService, getLocalizedPrizeName } from "../services/luckyWheelService";
import type { SpinPrize, SpinResult } from "../types/voucher";

interface LuckyWheelProps {
    prizes: SpinPrize[];
    rotation: number;
    isSpinning: boolean;
    spinDuration?: number;
    onTransitionEnd?: () => void;
}

function LuckyWheel({
    prizes,
    rotation,
    isSpinning,
    spinDuration = 4.5,
    onTransitionEnd,
}: LuckyWheelProps) {
    const { locale } = useI18n();
    const size = 400;
    const center = size / 2;
    const radius = 185;
    const totalSlices = prizes.length;
    const sliceAngle = 360 / totalSlices;

    const slices = prizes.map((prize, index) => {
        const startAngle = (index * sliceAngle * Math.PI) / 180;
        const endAngle = ((index + 1) * sliceAngle * Math.PI) / 180;

        const x1 = center + radius * Math.sin(startAngle);
        const y1 = center - radius * Math.cos(startAngle);
        const x2 = center + radius * Math.sin(endAngle);
        const y2 = center - radius * Math.cos(endAngle);

        const pathData = `M ${center} ${center} L ${x1} ${y1} A ${radius} ${radius} 0 0 1 ${x2} ${y2} Z`;
        const midAngle = index * sliceAngle + sliceAngle / 2;

        return {
            prize,
            pathData,
            midAngle,
        };
    });

    const lights = Array.from({ length: 16 }).map((_, i) => {
        const angle = (i * (360 / 16) * Math.PI) / 180;
        const lightRadius = radius + 8;
        const cx = center + lightRadius * Math.sin(angle);
        const cy = center - lightRadius * Math.cos(angle);
        return { cx, cy, isEven: i % 2 === 0 };
    });

    return (
        <div className="lucky-wheel-wrapper">
            <div className={`lucky-wheel-pointer ${isSpinning ? "pointer-ticking" : ""}`}>
                <svg width="44" height="52" viewBox="0 0 44 52" fill="none">
                    <defs>
                        <linearGradient id="pointerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#f59e0b" />
                            <stop offset="50%" stopColor="#ef4444" />
                            <stop offset="100%" stopColor="#b91c1c" />
                        </linearGradient>
                        <filter id="pointerShadow" x="-20%" y="-20%" width="140%" height="140%">
                            <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000" floodOpacity="0.5" />
                        </filter>
                    </defs>
                    <path
                        d="M 22 50 L 6 12 C 3 6, 8 2, 14 2 L 30 2 C 36 2, 41 6, 38 12 Z"
                        fill="url(#pointerGrad)"
                        stroke="#fef08a"
                        strokeWidth="2.5"
                        filter="url(#pointerShadow)"
                    />
                    <circle cx="22" cy="16" r="6" fill="#fef08a" />
                </svg>
            </div>

            <div
                className="lucky-wheel-rotator"
                style={{
                    transform: `rotate(${rotation}deg)`,
                    transition: isSpinning
                        ? `transform ${spinDuration}s cubic-bezier(0.12, 0.8, 0.25, 1)`
                        : "none",
                }}
                onTransitionEnd={onTransitionEnd}
            >
                <svg
                    width={size}
                    height={size}
                    viewBox={`0 0 ${size} ${size}`}
                    className="lucky-wheel-svg"
                >
                    <defs>
                        <radialGradient id="wheelRimGrad" cx="50%" cy="50%" r="50%">
                            <stop offset="90%" stopColor="#1e293b" />
                            <stop offset="95%" stopColor="#3b82f6" />
                            <stop offset="100%" stopColor="#1d4ed8" />
                        </radialGradient>
                    </defs>

                    <circle
                        cx={center}
                        cy={center}
                        r={radius + 12}
                        fill="url(#wheelRimGrad)"
                        stroke="#38bdf8"
                        strokeWidth="3"
                        className="wheel-outer-rim"
                    />

                    {lights.map((l, idx) => (
                        <circle
                            key={idx}
                            cx={l.cx}
                            cy={l.cy}
                            r="4.5"
                            className={`wheel-led ${l.isEven ? "led-even" : "led-odd"}`}
                        />
                    ))}

                    {slices.map((slice, idx) => (
                        <g key={slice.prize.id || idx}>
                            <path
                                d={slice.pathData}
                                fill={slice.prize.color}
                                stroke="#0f172a"
                                strokeWidth="2.5"
                            />

                            <g
                                transform={`rotate(${slice.midAngle} ${center} ${center})`}
                                style={{ pointerEvents: "none" }}
                            >
                                <text
                                    x={center}
                                    y={center - radius * 0.72}
                                    textAnchor="middle"
                                    dominantBaseline="central"
                                    fontSize="20"
                                >
                                </text>

                                <text
                                    x={center}
                                    y={center - radius * 0.48}
                                    textAnchor="middle"
                                    dominantBaseline="central"
                                    fill={slice.prize.textColor || "#ffffff"}
                                    fontSize="12.5"
                                    fontWeight="bold"
                                    letterSpacing="0.2px"
                                >
                                    {getLocalizedPrizeName(slice.prize.name, locale)}
                                </text>
                            </g>
                        </g>
                    ))}

                    <circle
                        cx={center}
                        cy={center}
                        r="38"
                        fill="#0f172a"
                        stroke="#f59e0b"
                        strokeWidth="3.5"
                    />
                    <circle
                        cx={center}
                        cy={center}
                        r="28"
                        fill="#1e293b"
                    />
                    <text
                        x={center}
                        y={center}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize="20"
                    >
                    </text>
                </svg>
            </div>
        </div>
    );
}

interface SpinButtonProps {
    isSpinning: boolean;
    canSpin: boolean;
    isLoggedIn: boolean;
    remainingSpins: number;
    onSpin: () => void;
    onLoginClick: () => void;
}

function SpinButton({
    isSpinning,
    canSpin,
    isLoggedIn,
    remainingSpins,
    onSpin,
    onLoginClick,
}: SpinButtonProps) {
    const { locale } = useI18n();
    const tr = (vi: string, en: string) => locale === "vi" ? vi : en;

    if (!isLoggedIn) {
        return (
            <div className="spin-button-container">
                <button
                    type="button"
                    className="spin-btn spin-btn--login"
                    onClick={onLoginClick}
                >
                    <span>{tr("Đăng nhập để quay", "Log in to spin")}</span>
                </button>
                <p className="spin-hint">{tr("Đăng nhập tài khoản để nhận 1 lượt quay miễn phí mỗi ngày", "Log in to receive 1 free spin every day")}</p>
            </div>
        );
    }

    const isDisabled = isSpinning || !canSpin || remainingSpins <= 0;

    return (
        <div className="spin-button-container">
            <button
                type="button"
                className={`spin-btn ${isDisabled ? "spin-btn--disabled" : "spin-btn--active"} ${
                    isSpinning ? "spin-btn--spinning" : ""
                }`}
                disabled={isDisabled}
                onClick={onSpin}
            >
                {isSpinning ? (
                    <>
                        <span className="spin-loader" />
                        <span>{tr("Đang quay thưởng...", "Spinning...")}</span>
                    </>
                ) : remainingSpins > 0 ? (
                    <>

                        <span>{tr("QUAY NGAY", "SPIN NOW")}</span>
                    </>
                ) : (
                    <>
                        <span>{tr("Đã quay hôm nay", "Already spun today")}</span>
                    </>
                )}
            </button>
            <div className="spin-spins-left">
                {tr("Lượt quay hôm nay:", "Spins today:")} <strong>{remainingSpins}/1</strong>
            </div>
        </div>
    );
}

interface SpinCountdownProps {
    nextSpinAt: string | null;
    onCountdownEnd?: () => void;
}

function SpinCountdown({ nextSpinAt, onCountdownEnd }: SpinCountdownProps) {
    const { locale } = useI18n();
    const tr = (vi: string, en: string) => locale === "vi" ? vi : en;
    const calculateTime = useCallback(() => {
        if (!nextSpinAt) return null;
        const diff = new Date(nextSpinAt).getTime() - Date.now();
        if (diff <= 0) return { hours: 0, minutes: 0, seconds: 0 };
        return {
            hours: Math.floor(diff / (1000 * 60 * 60)),
            minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
            seconds: Math.floor((diff % (1000 * 60)) / 1000),
        };
    }, [nextSpinAt]);

    const [timeLeft, setTimeLeft] = useState<{ hours: number; minutes: number; seconds: number } | null>(calculateTime);

    useEffect(() => {
        if (!nextSpinAt) return;
        const interval = setInterval(() => {
            const next = calculateTime();
            setTimeLeft(next);
            if (next && next.hours === 0 && next.minutes === 0 && next.seconds === 0) {
                if (onCountdownEnd) onCountdownEnd();
            }
        }, 1000);
        return () => clearInterval(interval);
    }, [nextSpinAt, calculateTime, onCountdownEnd]);

    if (!timeLeft) return null;

    const pad = (n: number) => n.toString().padStart(2, "0");

    return (
        <div className="spin-countdown">
            <span className="spin-countdown__label">{tr("Lượt quay tiếp theo sau:", "Next spin in:")}</span>
            <div className="spin-countdown__timer">
                <span className="timer-box">{pad(timeLeft.hours)}</span>
                <span className="timer-colon">:</span>
                <span className="timer-box">{pad(timeLeft.minutes)}</span>
                <span className="timer-colon">:</span>
                <span className="timer-box">{pad(timeLeft.seconds)}</span>
            </div>
            <span className="spin-countdown__note">({tr("Làm mới lúc 00:00 GMT+7", "Resets at 00:00 GMT+7")})</span>
        </div>
    );
}

interface SpinResultModalProps {
    result: SpinResult | null;
    onClose: () => void;
    onViewVouchers: () => void;
}

function SpinResultModal({
    result,
    onClose,
    onViewVouchers,
}: SpinResultModalProps) {
    const { locale } = useI18n();
    const tr = (vi: string, en: string) => locale === "vi" ? vi : en;
    const [copied, setCopied] = useState(false);

    if (!result) return null;

    const { prize, voucherCode } = result;
    const isWin = prize.type !== "NONE";

    const handleCopy = () => {
        if (!voucherCode) return;
        navigator.clipboard.writeText(voucherCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="spin-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
            <div
                className={`spin-modal-card ${isWin ? "spin-modal--win" : "spin-modal--lose"}`}
                onClick={(e) => e.stopPropagation()}
            >
                <button
                    type="button"
                    className="spin-modal__close"
                    onClick={onClose}
                    aria-label={tr("Đóng popup", "Close dialog")}
                >
                    ✕
                </button>

                <div className="spin-modal__header">
                    <div className="spin-modal__badge">
                        {isWin ? tr("CHÚC MỪNG BẠN!", "CONGRATULATIONS!") : tr("CHÚC BẠN MAY MẮN!", "BETTER LUCK NEXT TIME!")}
                    </div>
                    <h2 className="spin-modal__title">
                        {isWin ? getLocalizedPrizeName(prize.name, locale) : tr("Không trúng rồi!", "No luck this time!")}
                    </h2>
                </div>

                <div className="spin-modal__body">
                    {isWin ? (
                        <>
                            <p className="spin-modal__desc">
                                {tr("Bạn vừa nhận được phần thưởng từ Vòng quay may mắn hằng ngày. Mã voucher đã được lưu tự động vào kho của bạn!", "You received a reward from the daily Lucky Wheel. The voucher has been automatically saved to your wallet!")}
                            </p>
                            {voucherCode && (
                                <div className="voucher-code-box">
                                    <span className="voucher-code-label">{tr("MÃ GIẢM GIÁ:", "VOUCHER CODE:")}</span>
                                    <div className="voucher-code-row">
                                        <code className="voucher-code-text">{voucherCode}</code>
                                        <button
                                            type="button"
                                            className="voucher-copy-btn"
                                            onClick={handleCopy}
                                        >
                                            {copied ? tr("✓ Đã chép", "✓ Copied") : tr("Sao chép", "Copy")}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <p className="spin-modal__desc">
                            {tr("Hôm nay bạn chưa nhận được voucher. Đừng buồn nhé, lượt quay mới sẽ được làm mới vào lúc", "You did not receive a voucher today. Don’t worry, your next spin will be available at")} <strong>00:00</strong> {tr("đêm nay!", " tonight!")}
                        </p>
                    )}
                </div>

                <div className="spin-modal__footer">
                    {isWin ? (
                        <>
                            <button
                                type="button"
                                className="spin-modal-btn spin-modal-btn--primary"
                                onClick={() => {
                                    onClose();
                                    onViewVouchers();
                                }}
                            >
                                 {tr("Xem kho voucher", "View voucher wallet")}
                            </button>
                            <button
                                type="button"
                                className="spin-modal-btn spin-modal-btn--secondary"
                                onClick={onClose}
                            >
                                {tr("Đóng", "Close")}
                            </button>
                        </>
                    ) : (
                        <button
                            type="button"
                            className="spin-modal-btn spin-modal-btn--primary"
                            onClick={onClose}
                        >
                            {tr("Đã hiểu", "Got it")}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

interface LuckyWheelPageProps {
    initialTab?: "wheel" | "vouchers" | "history" | "rules";
}

export default function LuckyWheelPage({ initialTab = "wheel" }: LuckyWheelPageProps) {
    const { user } = useAuth();
    const { locale, formatPrice } = useI18n();
    const tr = (vi: string, en: string) => locale === "vi" ? vi : en;
    const numberLocale = locale === "vi" ? "vi-VN" : "en-US";
    const navigate = useNavigate();
    const [, startTransition] = useTransition();

    const [prizes] = useState<SpinPrize[]>(() => luckyWheelService.getPrizes());
    const [isSpinning, setIsSpinning] = useState(false);
    const [rotation, setRotation] = useState(0);
    const [pendingResult, setPendingResult] = useState<SpinResult | null>(null);
    const [resultModal, setResultModal] = useState<SpinResult | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const [tabOverride, setTabOverride] = useState<"wheel" | "vouchers" | "history" | "rules" | null>(null);
    const activeTab = tabOverride ?? initialTab;
    const setActiveTab = (tab: "wheel" | "vouchers" | "history" | "rules") => setTabOverride(tab);

    const [, setRefreshTick] = useState(0);
    const status = luckyWheelService.getSpinStatus(user?.id);
    const userVouchers = user ? luckyWheelService.getUserVouchers(user.id) : [];
    const history = user ? luckyWheelService.getSpinHistory(user.id) : [];

    const loadUserData = useCallback(() => {
        setRefreshTick((t) => t + 1);
    }, []);

    const handleSpin = async () => {
        if (!user) {
            navigate("/login");
            return;
        }

        if (isSpinning || !status.canSpin) {
            return;
        }

        setErrorMessage(null);
        setIsSpinning(true);

        try {
            const spinResult = await luckyWheelService.executeSpin(user.id, locale);
            setPendingResult(spinResult);

            const prizeIndex = prizes.findIndex((p) => p.id === spinResult.prize.id);
            const targetIndex = prizeIndex >= 0 ? prizeIndex : 0;

            const sliceAngle = 360 / prizes.length;
            const targetSliceCenter = targetIndex * sliceAngle + sliceAngle / 2;

            const fullSpins = 360 * 6;
            const currentMod = rotation % 360;
            const alignToZero = 360 - currentMod;
            const offsetToSlice = 360 - targetSliceCenter;
            const finalRotation = rotation + fullSpins + alignToZero + offsetToSlice;

            setRotation(finalRotation);
        } catch (err) {
            setIsSpinning(false);
            setErrorMessage(err instanceof Error ? err.message : tr("Đã có lỗi xảy ra khi quay thưởng.", "An error occurred while spinning."));
        }
    };

    const handleTransitionEnd = () => {
        if (!isSpinning) return;
        setIsSpinning(false);

        if (pendingResult) {
            setResultModal(pendingResult);
            setPendingResult(null);
            loadUserData();
        }
    };

    return (
        <div className="lucky-page-container">
            <div className="lucky-page-header">
                <h1 className="lucky-page-title">{tr("VÒNG QUAY MAY MẮN", "LUCKY WHEEL")}</h1>
                <p className="lucky-page-subtitle">
                    {tr("Đăng nhập mỗi ngày để nhận ngay 1 lượt quay miễn phí. Cơ hội sở hữu voucher giảm tới", "Log in every day to get 1 free spin and a chance to win vouchers worth up to")} <strong>{locale === "vi" ? "50.000₫" : "50,000₫"}</strong> {tr("hoặc", "or")} <strong>20%</strong> {tr("cho kho game bản quyền!", " for licensed games!")}
                </p>
            </div>

            {errorMessage && (
                <div className="lucky-alert lucky-alert--error" role="alert">
                    <span>⚠️ {errorMessage}</span>
                    <button type="button" onClick={() => setErrorMessage(null)}>✕</button>
                </div>
            )}

            <div className="lucky-tabs">
                <button
                    type="button"
                    className={`lucky-tab ${activeTab === "wheel" ? "lucky-tab--active" : ""}`}
                    onClick={() => setActiveTab("wheel")}
                >
                     {tr("Vòng quay", "Lucky Wheel")}
                </button>
                <button
                    type="button"
                    className={`lucky-tab ${activeTab === "vouchers" ? "lucky-tab--active" : ""}`}
                    onClick={() => setActiveTab("vouchers")}
                >
                     {tr("Kho voucher", "Vouchers")} {userVouchers.length > 0 && <span className="tab-pill">{userVouchers.length}</span>}
                </button>
                <button
                    type="button"
                    className={`lucky-tab ${activeTab === "history" ? "lucky-tab--active" : ""}`}
                    onClick={() => setActiveTab("history")}
                >
                     {tr("Lịch sử quay", "Spin History")}
                </button>
                <button
                    type="button"
                    className={`lucky-tab ${activeTab === "rules" ? "lucky-tab--active" : ""}`}
                    onClick={() => setActiveTab("rules")}
                >
                     {tr("Thể lệ & Tỷ lệ", "Rules & Odds")}
                </button>
            </div>

            {activeTab === "wheel" && (
                <div className="lucky-wheel-section">
                    <div className="lucky-wheel-stage">
                        <LuckyWheel
                            prizes={prizes}
                            rotation={rotation}
                            isSpinning={isSpinning}
                            spinDuration={5}
                            onTransitionEnd={handleTransitionEnd}
                        />

                        <SpinButton
                            isSpinning={isSpinning}
                            canSpin={status.canSpin}
                            isLoggedIn={Boolean(user)}
                            remainingSpins={status.remainingSpins}
                            onSpin={handleSpin}
                            onLoginClick={() => navigate("/login")}
                        />

                        {user && !status.canSpin && !isSpinning && (
                            <SpinCountdown
                                nextSpinAt={status.nextSpinAt}
                                onCountdownEnd={loadUserData}
                            />
                        )}
                    </div>
                </div>
            )}

            {activeTab === "vouchers" && (
                <div className="lucky-card-section">
                    <div className="section-head">
                        <h2>{tr("Kho Voucher Của Bạn", "Your Voucher Wallet")}</h2>
                    </div>

                    {!user ? (
                        <div className="lucky-empty-state">
                            <p>{tr("Bạn cần đăng nhập để xem kho voucher cá nhân.", "Please log in to view your voucher wallet.")}</p>
                            <button
                                type="button"
                                className="lucky-btn lucky-btn--primary"
                                onClick={() => navigate("/login")}
                            >
                                {tr("Đăng nhập ngay", "Log in now")}
                            </button>
                        </div>
                    ) : userVouchers.length === 0 ? (
                        <div className="lucky-empty-state">
                            <p>{tr("Kho voucher của bạn hiện đang trống. Hãy quay vòng quay may mắn để nhận thưởng nhé!", "Your voucher wallet is empty. Try the Lucky Wheel to win a reward!")}</p>
                            <button
                                type="button"
                                className="lucky-btn lucky-btn--primary"
                                onClick={() => setActiveTab("wheel")}
                            >
                                {tr("Quay ngay", "Spin now")}
                            </button>
                        </div>
                    ) : (
                        <div className="vouchers-grid">
                            {userVouchers.map((v) => (
                                <div key={v.id} className="voucher-item-card">
                                    <div className="voucher-item-badge">
                                        {v.type === "PERCENT" ? `-${v.value}%` : `-${formatPrice(v.value)}`}
                                    </div>
                                    <div className="voucher-item-info">
                                        <h3 className="voucher-item-title">{getLocalizedPrizeName(v.name, locale)}</h3>
                                        <p className="voucher-item-sub">
                                            {tr("Đơn tối thiểu", "Minimum order")} {formatPrice(v.minOrderValue)}
                                        </p>
                                        <div className="voucher-item-code-row">
                                            <code>{v.code}</code>
                                            <button
                                                type="button"
                                                className="voucher-copy-sm"
                                                onClick={() => {
                                                    navigator.clipboard.writeText(v.code);
                                                    alert(`${tr("Đã sao chép mã", "Code copied")}: ${v.code}`);
                                                }}
                                            >
                                                {tr("Sao chép", "Copy")}
                                            </button>
                                        </div>
                                        <span className="voucher-item-exp">
                                            {tr("Hạn dùng:", "Expires:")} {new Date(v.expiresAt).toLocaleDateString(numberLocale)}
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        className="voucher-use-btn"
                                        onClick={() => navigate("/store")}
                                    >
                                        {tr("Dùng ngay", "Use now")}
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {activeTab === "history" && (
                <div className="lucky-card-section">
                    <div className="section-head">
                        <h2>{tr("Lịch Sử Quay Thưởng", "Spin History")}</h2>
                    </div>

                    {!user ? (
                        <div className="lucky-empty-state">
                            <p>{tr("Vui lòng đăng nhập để xem lịch sử quay của bạn.", "Please log in to view your spin history.")}</p>
                        </div>
                    ) : history.length === 0 ? (
                        <div className="lucky-empty-state">
                            <p>{tr("Bạn chưa thực hiện lượt quay nào.", "You have not spun the wheel yet.")}</p>
                        </div>
                    ) : (
                        <div className="table-responsive">
                            <table className="lucky-table">
                                <thead>
                                    <tr>
                                        <th>{tr("Thời gian", "Time")}</th>
                                        <th>{tr("Ngày (VN)", "Date (VN)")}</th>
                                        <th>{tr("Phần thưởng", "Reward")}</th>
                                        <th>{tr("Mã Voucher", "Voucher Code")}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {history.map((item) => (
                                        <tr key={item.id}>
                                            <td>{new Date(item.createdAt).toLocaleString(numberLocale)}</td>
                                            <td>{item.spinDate}</td>
                                            <td>
                                                <span className={`prize-tag prize-tag--${item.prizeType.toLowerCase()}`}>
                                                    {getLocalizedPrizeName(item.prizeName, locale)}
                                                </span>
                                            </td>
                                            <td>
                                                {item.voucherCode ? <code>{item.voucherCode}</code> : <span className="text-muted">—</span>}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {activeTab === "rules" && (
                <div className="lucky-card-section">
                    <div className="section-head">
                        <h2>{tr("Thể Lệ & Tỷ Lệ Trúng Thưởng", "Rules & Winning Odds")}</h2>
                    </div>

                    <div className="rules-content">
                        <h3>1. {tr("Quy định tham gia", "Participation Rules")}</h3>
                        <ul>
                            <li>{tr("Mỗi tài khoản hợp lệ được tặng", "Each eligible account receives")} <strong>{tr("1 lượt quay miễn phí mỗi ngày", "1 free spin per day")}</strong>.</li>
                            <li>{tr("Lượt quay được làm mới tự động vào đúng", "The spin is automatically reset at exactly")} <strong>00:00 {tr("hằng ngày theo giờ Việt Nam", "every day, Vietnam time")} (GMT+7)</strong>.</li>
                            <li>{tr("Lượt quay trong ngày không được bảo lưu hoặc cộng dồn sang ngày hôm sau nếu không sử dụng.", "Unused daily spins cannot be saved or carried over to the next day.")}</li>
                            <li>{tr("Mọi hành vi gian lận hoặc can thiệp kỹ thuật sẽ bị vô hiệu hóa lượt quay và thu hồi voucher.", "Any fraud or technical tampering may result in the spin being invalidated and vouchers revoked.")}</li>
                        </ul>

                        <h3>2. {tr("Danh sách phần thưởng & Tỷ lệ trúng", "Rewards & Winning Odds")}</h3>
                        <div className="table-responsive">
                            <table className="lucky-table">
                                <thead>
                                    <tr>
                                        <th>{tr("Ô số", "Slot")}</th>
                                        <th>{tr("Phần thưởng", "Reward")}</th>
                                        <th>{tr("Loại", "Type")}</th>
                                        <th>{tr("Tỷ lệ xác suất", "Probability")}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {prizes.map((p, index) => (
                                        <tr key={p.id}>
                                            <td>#{index + 1}</td>
                                            <td>
                                                <strong>{p.name}</strong>
                                            </td>
                                            <td>{p.type === "PERCENT" ? tr("Giảm theo %", "Percentage discount") : p.type === "FIXED" ? tr("Giảm tiền mặt", "Fixed amount discount") : tr("Không trúng", "No prize")}</td>
                                            <td>
                                                <div className="prob-bar-container">
                                                    <span className="prob-text">{p.probability}%</span>
                                                    <div className="prob-bar" style={{ width: `${p.probability * 2.5}%` }} />
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            <SpinResultModal
                result={resultModal}
                onClose={() => setResultModal(null)}
                onViewVouchers={() => {
                    startTransition(() => {
                        setActiveTab("vouchers");
                    });
                }}
            />
        </div>
    );
}

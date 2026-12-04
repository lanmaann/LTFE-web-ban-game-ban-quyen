import { useEffect, useState } from "react";
import {
    ArrowUp,
    BookOpen,
    ChevronDown,
    CircleHelp,
    CreditCard,
    Gamepad2,
    Headset,
    KeyRound,
    Search,
    ShoppingCart,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext";

const getSteps = (isVi: boolean) => [
    {
        title: isVi ? "Tìm kiếm game" : "Find a game",
        summary: isVi
            ? "Chọn đúng phiên bản và nền tảng trước khi mua."
            : "Choose the correct edition and platform before purchasing.",
        image: "/images/games/hdmg_1.png",
        details: isVi
            ? [
                  "Dùng thanh tìm kiếm hoặc duyệt danh sách trong Cửa hàng để tìm tựa game bạn muốn.",
                  "Mở trang chi tiết để xem giá, mô tả, nền tảng hỗ trợ và các thông tin của phiên bản game.",
                  "Kiểm tra kỹ nền tảng và khu vực áp dụng trước khi thêm game vào giỏ.",
              ]
            : [
                  "Use the search bar or browse the Store to find the game you want.",
                  "Open the game details page to review its price, description, supported platforms, and edition information.",
                  "Check the supported platform and region before adding the game to your cart.",
              ],
    },
    {
        title: isVi ? "Thêm game vào giỏ hàng" : "Add games to your cart",
        summary: isVi
            ? "Rà soát sản phẩm và ưu đãi trước khi thanh toán."
            : "Review your products and discounts before checkout.",
        image: "/images/games/hdmg_2.png",
        details: isVi
            ? [
                  "Tại trang game, chọn Thêm vào giỏ hàng; bạn có thể tiếp tục chọn thêm game khác.",
                  "Mở Giỏ hàng để kiểm tra các game đã chọn. Nếu chưa muốn mua game nào, hãy xóa game đó khỏi giỏ.",
                  "Nhập mã voucher nếu có, áp dụng và kiểm tra lại số tiền cần thanh toán trước khi tiếp tục.",
              ]
            : [
                  "On the game page, select Add to cart. You can continue browsing and add other games.",
                  "Open your Cart to review the selected games. Remove any game you no longer want to purchase.",
                  "Enter a voucher code if you have one, apply it, and review the total before continuing.",
              ],
    },
    {
        title: isVi ? "Tiến hành thanh toán" : "Proceed to checkout",
        summary: isVi
            ? "Đăng nhập, xác nhận đơn và làm theo hướng dẫn thanh toán."
            : "Sign in, confirm your order, and follow the payment instructions.",
        image: "/images/games/hdmg_3.png",
        imageAlt: isVi ? "Hình minh họa bước thanh toán" : "Illustration of the checkout step",
        details: isVi
            ? [
                  "Đăng nhập tài khoản để tiếp tục. Trước khi xác nhận, kiểm tra lại game, tổng tiền và thông tin đơn hàng.",
                  "Chọn một trong các phương thức đang hiển thị: thẻ Visa/Mastercard, chuyển khoản QR hoặc ví điện tử.",
                  "Làm theo hướng dẫn trên màn hình để hoàn tất. Tránh gửi lại thanh toán khi chưa kiểm tra trạng thái đơn hàng.",
                  "Khi giao dịch thành công, đơn hàng sẽ được ghi nhận trong mục Đơn hàng.",
              ]
            : [
                  "Sign in to continue. Before confirming, review the games, total amount, and order information.",
                  "Choose one of the available payment methods: Visa/Mastercard, QR bank transfer, or an e-wallet.",
                  "Follow the on-screen instructions to complete payment. Do not submit another payment before checking your order status.",
                  "Once the transaction succeeds, your order will appear in the Orders section.",
              ],
    },
    {
        title: isVi ? "Nhận game bản quyền" : "Receive your licensed game",
        summary: isVi
            ? "Xem mã kích hoạt và dùng đúng nền tảng."
            : "Find your activation key and use the correct platform.",
        image: "/images/games/hdmg_4.png",
        details: isVi
            ? [
                  "Mở menu tài khoản, chọn Đơn hàng rồi mở đơn vừa hoàn tất để xem thông tin game và mã kích hoạt.",
                  "Với Steam: mở ứng dụng Steam, chọn Trò chơi (Games) > Kích hoạt sản phẩm trên Steam (Activate a Product on Steam), rồi nhập CD-Key.",
                  "Với PlayStation: trên PS5, mở Cài đặt > Người dùng và tài khoản > Tài khoản > Thanh toán và đăng ký > Đổi mã; trên PS4, mở PlayStation Store > Đổi mã (Redeem Codes).",
                  "Chỉ nhập mã trên đúng nền tảng ghi ở trang game và bảo đảm mã/khu vực tương thích với tài khoản của bạn. Không chia sẻ hoặc đăng công khai mã kích hoạt.",
                  "Game đã mua cũng có thể xuất hiện trong Thư viện game của tài khoản.",
              ]
            : [
                  "Open your account menu, select Orders, and open the completed order to view the game details and activation key.",
                  "For Steam: open the Steam app, select Games > Activate a Product on Steam, then enter the CD-Key.",
                  "For PlayStation: on PS5, go to Settings > Users and Accounts > Account > Payment and Subscriptions > Redeem Codes; on PS4, open PlayStation Store > Redeem Codes.",
                  "Only redeem the key on the platform listed on the game page, and make sure its region is compatible with your account. Do not share or publicly post your activation key.",
                  "Your purchased game may also appear in your account's Game Library.",
              ],
    },
    {
        title: isVi ? "Hỗ trợ sau mua hàng" : "After-sales support",
        summary: isVi
            ? "Kiểm tra giao dịch và chuẩn bị thông tin khi cần trợ giúp."
            : "Check your transaction and prepare the details needed for support.",
        image: "/images/games/hdmg_5.png",
        imageAlt: isVi
            ? "Hình minh họa thư viện và hỗ trợ sau khi mua game"
            : "Illustration of the game library and post-purchase support",
        details: isVi
            ? [
                  "Nếu chưa thấy game hoặc mã kích hoạt, kiểm tra trạng thái đơn hàng và tải lại trang Đơn hàng.",
                  "Nếu đơn đã hoàn tất nhưng vẫn gặp lỗi, ghi lại mã đơn hàng, tên game và thông báo lỗi để tiện đối chiếu.",
                  "Không gửi mật khẩu, mã OTP hoặc toàn bộ thông tin thẻ khi yêu cầu hỗ trợ.",
                  "Dùng kênh liên hệ được công bố trên website để gửi yêu cầu.",
              ]
            : [
                  "If you cannot find the game or activation key, check the order status and refresh the Orders page.",
                  "If the order is complete but an issue remains, note the order number, game title, and error message for reference.",
                  "Never send your password, OTP, or full payment card details when requesting support.",
                  "Use the contact channels published on the website to submit your request.",
              ],
    },
];

const getFaqs = (isVi: boolean): [string, string][] =>
    isVi
        ? [
              ["Tôi tìm game muốn mua bằng cách nào?", "Dùng thanh tìm kiếm hoặc duyệt Cửa hàng. Trước khi mua, mở trang game để kiểm tra giá, nền tảng và khu vực áp dụng."],
              ["Tôi có cần đăng nhập để mua game không?", "Có. Hãy đăng nhập tài khoản trước khi thanh toán để đơn hàng và game đã mua được ghi nhận đúng tài khoản."],
              ["Tôi có thể dùng voucher ở đâu?", "Nhập mã voucher tại Giỏ hàng nếu có, nhấn Áp dụng và kiểm tra số tiền sau giảm trước khi chuyển sang thanh toán."],
              ["Mã game nằm ở đâu sau khi thanh toán?", "Mở menu tài khoản, vào Đơn hàng và chọn đơn đã hoàn tất để xem mã kích hoạt. Game cũng có thể xuất hiện trong Thư viện."],
              ["Tôi đã thanh toán nhưng chưa thấy mã?", "Kiểm tra trạng thái đơn hàng và tải lại trang. Nếu đơn đã hoàn tất mà mã chưa hiển thị, liên hệ hỗ trợ kèm mã đơn và tên game."],
              ["Làm sao để kích hoạt mã?", "Dùng ứng dụng của nền tảng ghi trên trang game, chọn chức năng kích hoạt sản phẩm rồi làm theo hướng dẫn. Kiểm tra khu vực hỗ trợ trước khi nhập mã."],
          ]
        : [
              ["How do I find a game to purchase?", "Use the search bar or browse the Store. Before purchasing, open the game page to check its price, platform, and supported region."],
              ["Do I need to sign in to buy a game?", "Yes. Sign in before checkout so the order and purchased game are correctly associated with your account."],
              ["Where can I use a voucher?", "Enter your voucher code in the Cart, select Apply, and review the discounted total before proceeding to checkout."],
              ["Where can I find my game key after payment?", "Open your account menu, go to Orders, and select the completed order to view the activation key. The game may also appear in your Library."],
              ["I paid but cannot see my key. What should I do?", "Check your order status and refresh the page. If the order is complete but the key is still missing, contact support with your order number and game title."],
              ["How do I activate a game key?", "Use the platform app listed on the game page, select its product activation feature, and follow the instructions. Check the supported region before entering the key."],
          ];

const stepIcons = [Search, ShoppingCart, CreditCard, KeyRound, Headset];

export default function PurchaseGuide() {
    const { locale } = useI18n();
    const isVi = locale === "vi";
    const steps = getSteps(isVi);
    const faqs = getFaqs(isVi);

    const [expanded, setExpanded] = useState<number[]>(() =>
        window.location.hash === "#activation-guide" ? [3] : [],
    );
    const [openFaq, setOpenFaq] = useState<number | null>(null);
    const [query, setQuery] = useState("");
    const [showTop, setShowTop] = useState(false);

    useEffect(() => {
        const onScroll = () => setShowTop(window.scrollY > 420);
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    useEffect(() => {
        if (window.location.hash !== "#activation-guide") return;
        document.getElementById("activation-guide")?.scrollIntoView();
    }, []);

    const visibleFaqs = faqs
        .map(([question, answer], index) => ({ question, answer, index }))
        .filter(({ question, answer }) =>
            `${question} ${answer}`
                .toLocaleLowerCase(isVi ? "vi" : "en")
                .includes(query.trim().toLocaleLowerCase(isVi ? "vi" : "en")),
        );

    return (
        <div className="support-page">
            <header className="support-hero">
                <div className="support-hero__copy">
                    <span className="support-eyebrow">
                        <Gamepad2 size={16} /> ATA GAMES / {isVi ? "HỖ TRỢ" : "SUPPORT"}
                    </span>
                    <h1>{isVi ? "Hướng dẫn mua hàng" : "Purchase Guide"}</h1>
                    <p>
                        {isVi
                            ? "Từ chọn game, thanh toán đến xem mã kích hoạt — làm theo các bước dưới đây để hoàn tất đơn hàng."
                            : "From choosing a game and paying to finding your activation key — follow these steps to complete your order."}
                    </p>
                    <a className="support-primary-button" href="#guide-steps">
                        <BookOpen size={17} /> {isVi ? "Xem hướng dẫn" : "View guide"}
                    </a>
                </div>
                <div className="support-hero__image" aria-label={isVi ? "Một số tựa game trong cửa hàng" : "Some games available in the store"}>
                    <img src="/images/games/1245620-banner.jpg" alt="Elden Ring cover" />
                    <img src="/images/games/1091500-banner.jpg" alt="Cyberpunk 2077 cover" />
                    <img src="/images/games/1086940-banner.jpg" alt="Baldur's Gate 3 cover" />
                </div>
            </header>

            <div className="support-layout">
                <aside className="support-sidebar">
                    <span className="support-sidebar__label">
                        {isVi ? "TRUNG TÂM HỖ TRỢ" : "HELP CENTER"}
                    </span>
                    <a className="support-sidebar__link support-sidebar__link--active" href="#guide-steps">
                        <ShoppingCart size={17} />
                        <span>{isVi ? "Hướng dẫn mua hàng" : "Purchase Guide"}</span>
                    </a>
                    <Link className="support-sidebar__link" to="/support/policies">
                        <BookOpen size={17} />
                        <span>{isVi ? "Chính sách & Điều khoản" : "Policies & Terms"}</span>
                    </Link>
                    <div className="support-sidebar__divider" />
                    <span className="support-sidebar__label">{isVi ? "NỘI DUNG" : "CONTENTS"}</span>
                    <a className="support-sidebar__sub-link" href="#guide-steps">
                        {isVi ? "Các bước mua hàng" : "Purchase steps"}
                    </a>
                    <a className="support-sidebar__sub-link" href="#guide-faq">
                        {isVi ? "Câu hỏi thường gặp" : "Frequently asked questions"}
                    </a>
                    <a className="support-sidebar__sub-link" href="#support-contact">
                        {isVi ? "Liên hệ hỗ trợ" : "Contact support"}
                    </a>
                </aside>

                <main className="support-content">
                    <section id="guide-steps" className="guide-section">
                        <div className="support-heading">
                            <span className="support-heading__icon"><ShoppingCart size={20} /></span>
                            <div>
                                <h2>{isVi ? "Các bước mua hàng" : "How to purchase"}</h2>
                                <p className="support-section-intro">
                                    {isVi
                                        ? "Mở từng bước để xem chi tiết và hình minh họa."
                                        : "Expand each step to see detailed instructions and illustrations."}
                                </p>
                            </div>
                        </div>
                        <div className="guide-steps">
                            {steps.map((step, index) => {
                                const Icon = stepIcons[index];
                                const isOpen = expanded.includes(index);
                                return (
                                    <article
                                        className={`guide-step${isOpen ? " guide-step--open" : ""}`}
                                        key={step.title}
                                        id={index === 3 ? "activation-guide" : undefined}
                                    >
                                        <button
                                            className="guide-step__toggle"
                                            type="button"
                                            aria-expanded={isOpen}
                                            onClick={() =>
                                                setExpanded((current) =>
                                                    current.includes(index)
                                                        ? current.filter((value) => value !== index)
                                                        : [...current, index],
                                                )
                                            }
                                        >
                                            <span className="guide-step__number">
                                                {String(index + 1).padStart(2, "0")}
                                            </span>
                                            <span className="guide-step__icon"><Icon size={20} /></span>
                                            <span className="guide-step__title">
                                                <strong>{step.title}</strong>
                                                <small>{step.summary}</small>
                                            </span>
                                            <ChevronDown className="guide-step__chevron" size={19} />
                                        </button>
                                        {isOpen && (
                                            <div className="guide-step__details">
                                                <div className="guide-step__visual">
                                                    <img
                                                        src={step.image}
                                                        alt={step.imageAlt ?? (isVi ? `Minh họa: ${step.title}` : `Illustration: ${step.title}`)}
                                                        loading="lazy"
                                                    />
                                                    <span>
                                                        <Icon size={15} /> {isVi ? "BƯỚC" : "STEP"} {index + 1} · ATA GAMES
                                                    </span>
                                                </div>
                                                <div className="guide-step__instructions">
                                                    <ol>
                                                        {step.details.map((detail) => <li key={detail}>{detail}</li>)}
                                                    </ol>
                                                    {index === 0 && (
                                                        <Link to="/store" className="support-text-link">
                                                            {isVi ? "Khám phá cửa hàng" : "Explore the store"} <span>→</span>
                                                        </Link>
                                                    )}
                                                    {index === 3 && (
                                                        <Link to="/library" className="support-text-link">
                                                            {isVi ? "Mở thư viện game" : "Open game library"} <span>→</span>
                                                        </Link>
                                                    )}
                                                    {index === 4 && (
                                                        <Link to="/orders" className="support-text-link">
                                                            {isVi ? "Xem đơn hàng" : "View orders"} <span>→</span>
                                                        </Link>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </article>
                                );
                            })}
                        </div>
                    </section>

                    <section className="guide-section guide-faq" id="guide-faq">
                        <div className="support-heading">
                            <span className="support-heading__icon"><CircleHelp size={20} /></span>
                            <div>
                                <span className="support-eyebrow">{isVi ? "GIẢI ĐÁP NHANH" : "QUICK ANSWERS"}</span>
                                <h2>{isVi ? "Câu hỏi thường gặp" : "Frequently asked questions"}</h2>
                            </div>
                        </div>
                        <label className="support-search">
                            <Search size={18} />
                            <input
                                type="search"
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                placeholder={isVi ? "Tìm câu hỏi của bạn..." : "Search your question..."}
                                aria-label={isVi ? "Tìm câu hỏi thường gặp" : "Search frequently asked questions"}
                            />
                        </label>
                        <div className="guide-faq__list">
                            {visibleFaqs.map(({ question, answer, index }) => (
                                <article className="guide-faq__item" key={question}>
                                    <button
                                        type="button"
                                        aria-expanded={openFaq === index}
                                        onClick={() => setOpenFaq(openFaq === index ? null : index)}
                                    >
                                        <span>{question}</span>
                                        <ChevronDown className={openFaq === index ? "is-open" : ""} size={19} />
                                    </button>
                                    {openFaq === index && <p>{answer}</p>}
                                </article>
                            ))}
                            {visibleFaqs.length === 0 && (
                                <p className="support-empty">
                                    {isVi
                                        ? "Không tìm thấy câu hỏi phù hợp. Hãy thử từ khóa khác."
                                        : "No matching questions found. Try another keyword."}
                                </p>
                            )}
                        </div>
                    </section>

                    <section className="support-contact" id="support-contact">
                        <span className="support-contact__icon"><Headset size={23} /></span>
                        <div>
                            <h2>{isVi ? "Vẫn cần trợ giúp?" : "Still need help?"}</h2>
                            <p>
                                {isVi
                                    ? "Gửi câu hỏi cùng mã đơn hàng (nếu có) để đội ngũ hỗ trợ có thêm thông tin kiểm tra."
                                    : "Send your question with your order number (if available) so our support team can investigate."}
                            </p>
                            <small>
                                {isVi
                                    ? "Địa chỉ email liên hệ bên dưới là dữ liệu mẫu, cần xác nhận trước khi sử dụng."
                                    : "The contact email below is sample data and must be verified before use."}
                            </small>
                        </div>
                        <a
                            className="support-primary-button"
                            href={`mailto:hotro@atagames.vn?subject=${encodeURIComponent(isVi ? "Yeu cau ho tro ATA Games" : "ATA Games support request")}`}
                        >
                            <Headset size={17} /> {isVi ? "Liên hệ hỗ trợ" : "Contact support"}
                        </a>
                    </section>
                </main>
            </div>

            {showTop && (
                <button
                    className="support-back-top"
                    type="button"
                    aria-label={isVi ? "Quay lại đầu trang" : "Back to top"}
                    onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                >
                    <ArrowUp size={19} />
                </button>
            )}
        </div>
    );
}

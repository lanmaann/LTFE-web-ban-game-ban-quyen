import { useEffect, useState } from "react";
import {
    ArrowUp,
    BookOpen,
    ChevronRight,
    CreditCard,
    FileText,
    LockKeyhole,
    RotateCcw,
    Search,
    ShieldCheck,
    ShoppingBag,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext";

type PolicySection = { heading: string; paragraphs: string[] };
type Policy = { title: string; summary: string; icon: LucideIcon; sections: PolicySection[] };

const getPolicies = (isVi: boolean): Policy[] => [
    {
        title: isVi ? "Điều khoản sử dụng" : "Terms of Use",
        summary: isVi
            ? "Tài khoản, trách nhiệm và cách sử dụng dịch vụ."
            : "Accounts, responsibilities, and how to use the service.",
        icon: FileText,
        sections: [
            {
                heading: isVi ? "Đăng ký tài khoản" : "Account Registration",
                paragraphs: isVi
                    ? ["Cung cấp thông tin chính xác và cập nhật khi có thay đổi. Người dùng cần đủ điều kiện sử dụng dịch vụ theo quy định áp dụng tại nơi cư trú."]
                    : ["Provide accurate information and update it when changes occur. Users must be eligible to use the service under the rules applicable in their place of residence."],
            },
            {
                heading: isVi ? "Trách nhiệm của người dùng" : "User Responsibilities",
                paragraphs: isVi
                    ? [
                          "Tự chịu trách nhiệm về hoạt động thực hiện từ tài khoản của mình và sử dụng cửa hàng phù hợp với mục đích mua, sử dụng game hợp pháp.",
                          "Kiểm tra kỹ thông tin sản phẩm, nền tảng và khu vực hỗ trợ trước khi đặt hàng.",
                      ]
                    : [
                          "You are responsible for activities carried out through your account and must use the store for the lawful purchase and use of games.",
                          "Carefully review product information, platform compatibility, and supported regions before placing an order.",
                      ],
            },
            {
                heading: isVi ? "Hành vi bị cấm" : "Prohibited Conduct",
                paragraphs: isVi
                    ? [
                          "Không sử dụng dịch vụ cho hành vi gian lận, xâm phạm quyền của người khác, gây gián đoạn hệ thống hoặc phân phối trái phép mã kích hoạt.",
                          "Các biện pháp xử lý cụ thể cần được đơn vị vận hành xác nhận và công bố chính thức.",
                      ]
                    : [
                          "Do not use the service for fraud, infringement of others' rights, disruption of the system, or unauthorized distribution of activation keys.",
                          "Specific enforcement measures must be confirmed and officially published by the operator.",
                      ],
            },
            {
                heading: isVi ? "Bảo mật tài khoản" : "Account Security",
                paragraphs: isVi
                    ? ["Giữ bí mật thông tin đăng nhập, không chia sẻ mật khẩu và thông báo sớm khi phát hiện truy cập bất thường. Không gửi mật khẩu hoặc mã xác thực cho người khác."]
                    : ["Keep your login credentials confidential, do not share your password, and promptly report any suspicious access. Never send your password or verification code to anyone else."],
            },
        ],
    },
    {
        title: isVi ? "Chính sách mua hàng" : "Purchase Policy",
        summary: isVi
            ? "Thông tin sản phẩm, đặt hàng và mã kích hoạt."
            : "Product information, ordering, and activation keys.",
        icon: ShoppingBag,
        sections: [
            {
                heading: isVi ? "Quy trình đặt hàng" : "Ordering Process",
                paragraphs: isVi
                    ? [
                          "Chọn game, kiểm tra giỏ hàng, cung cấp thông tin cần thiết và hoàn tất các bước thanh toán được hiển thị trên trang.",
                          "Đơn hàng được xem là hoàn tất khi hệ thống ghi nhận trạng thái thành công.",
                      ]
                    : [
                          "Select a game, review your cart, provide the required information, and complete the checkout steps displayed on the page.",
                          "An order is considered complete when the system records a successful status.",
                      ],
            },
            {
                heading: isVi ? "Xác nhận đơn hàng" : "Order Confirmation",
                paragraphs: isVi
                    ? [
                          "Thông tin và trạng thái đơn hàng được hiển thị trong tài khoản tại mục Đơn hàng. Hãy lưu mã đơn để tiện tra cứu hoặc liên hệ hỗ trợ.",
                          "Thời gian xác nhận phụ thuộc vào phương thức thanh toán; chi tiết cần được ATA Games xác nhận trong chính sách chính thức.",
                      ]
                    : [
                          "Your order information and status are displayed in the Orders section of your account. Keep your order number for reference or when contacting support.",
                          "Confirmation time depends on the payment method; ATA Games must confirm the details in its official policy.",
                      ],
            },
            {
                heading: isVi ? "Sản phẩm game bản quyền" : "Licensed Game Products",
                paragraphs: isVi
                    ? [
                          "Thông tin về nền tảng, khu vực sử dụng và phương thức giao game được trình bày trên trang sản phẩm. Vui lòng kiểm tra các điều kiện này trước khi mua.",
                          "Mô tả nguồn gốc và phạm vi bản quyền cần được đơn vị vận hành xác nhận theo từng sản phẩm.",
                      ]
                    : [
                          "Platform, region, and game delivery information are provided on each product page. Please review these conditions before purchasing.",
                          "The operator must confirm the distribution source and licensing scope for each product.",
                      ],
            },
            {
                heading: isVi ? "Mã kích hoạt game" : "Game Activation Keys",
                paragraphs: isVi
                    ? [
                          "Mã kỹ thuật số được lưu trong Thư viện hoặc chi tiết đơn hàng sau khi giao dịch được xác nhận.",
                          "Một số mã có thể giới hạn theo nền tảng hoặc khu vực. Điều kiện xử lý cụ thể cần được công bố chính thức.",
                      ]
                    : [
                          "Digital keys are stored in the Library or order details after the transaction is confirmed.",
                          "Some keys may be restricted to certain platforms or regions. Specific handling conditions must be officially published.",
                      ],
            },
        ],
    },
    {
        title: isVi ? "Chính sách thanh toán" : "Payment Policy",
        summary: isVi
            ? "Phương thức thanh toán và xử lý giao dịch."
            : "Payment methods and transaction processing.",
        icon: CreditCard,
        sections: [
            {
                heading: isVi ? "Phương thức thanh toán được hỗ trợ" : "Supported Payment Methods",
                paragraphs: isVi
                    ? ["Các phương thức khả dụng được hiển thị trực tiếp tại bước thanh toán. Phương thức có thể thay đổi theo thời điểm và cấu hình của cửa hàng."]
                    : ["Available payment methods are displayed directly at checkout. Methods may change depending on the time and the store's configuration."],
            },
            {
                heading: isVi ? "Xác nhận thanh toán" : "Payment Confirmation",
                paragraphs: isVi
                    ? [
                          "Chỉ thực hiện theo hướng dẫn hiển thị trong quy trình thanh toán. Kiểm tra trạng thái đơn hàng trước khi thử thanh toán lại để tránh tạo giao dịch trùng.",
                          "Thời gian đối soát theo từng phương thức là nội dung mẫu, cần được đơn vị vận hành xác nhận.",
                      ]
                    : [
                          "Follow only the instructions shown during checkout. Check your order status before attempting payment again to avoid duplicate transactions.",
                          "The reconciliation time for each method is sample content and must be confirmed by the operator.",
                      ],
            },
            {
                heading: isVi ? "Giao dịch thất bại" : "Failed Transactions",
                paragraphs: isVi
                    ? [
                          "Nếu giao dịch báo thất bại, kiểm tra trạng thái đơn hàng và thông báo từ ngân hàng hoặc đơn vị thanh toán. Không gửi thông tin thẻ hoặc mật khẩu qua kênh hỗ trợ.",
                          "Quy trình tra soát và thời gian hoàn tiền cần được nhà cung cấp thanh toán và ATA Games xác nhận.",
                      ]
                    : [
                          "If a transaction fails, check your order status and any notification from your bank or payment provider. Do not send card details or passwords through support channels.",
                          "The investigation process and refund timeline must be confirmed by the payment provider and ATA Games.",
                      ],
            },
            {
                heading: isVi ? "Thanh toán trùng lặp" : "Duplicate Payments",
                paragraphs: isVi
                    ? ["Nếu tài khoản bị ghi nhận nhiều khoản thanh toán cho một đơn, lưu lại mã giao dịch và liên hệ hỗ trợ để được đối chiếu. Không cung cấp đầy đủ thông tin thẻ trong yêu cầu hỗ trợ."]
                    : ["If multiple payments are recorded for one order, keep the transaction references and contact support for reconciliation. Do not provide your full card details in a support request."],
            },
        ],
    },
    {
        title: isVi ? "Chính sách hoàn tiền và đổi trả" : "Refund and Return Policy",
        summary: isVi
            ? "Điều kiện yêu cầu và cách gửi thông tin tra soát."
            : "Request conditions and how to submit information for review.",
        icon: RotateCcw,
        sections: [
            {
                heading: isVi ? "Điều kiện yêu cầu hoàn tiền" : "Refund Eligibility",
                paragraphs: isVi
                    ? [
                          "Khả năng hoàn tiền có thể phụ thuộc trạng thái đơn hàng, mã kích hoạt và quy định của nhà phát hành hoặc nền tảng. Vui lòng liên hệ hỗ trợ để được kiểm tra trường hợp cụ thể.",
                          "Điều kiện “14 ngày nếu chưa kích hoạt” đang xuất hiện trong giao diện thanh toán là dữ liệu mẫu, chưa phải cam kết chính thức.",
                      ]
                    : [
                          "Refund eligibility may depend on the order status, activation key, and the publisher's or platform's rules. Contact support to have your specific case reviewed.",
                          "The “14 days if not activated” condition currently shown in the checkout interface is sample data, not an official commitment.",
                      ],
            },
            {
                heading: isVi ? "Các trường hợp cần xem xét riêng" : "Cases Requiring Individual Review",
                paragraphs: isVi
                    ? [
                          "Mã đã hiển thị, tiết lộ hoặc kích hoạt có thể ảnh hưởng đến khả năng xử lý. Việc đánh giá cần dựa trên bằng chứng giao dịch và quy định áp dụng.",
                          "Nội dung mẫu này không xác nhận tự động việc chấp nhận hoặc từ chối yêu cầu hoàn tiền.",
                      ]
                    : [
                          "A key that has been displayed, disclosed, or activated may affect how a request can be handled. Reviews must be based on transaction evidence and applicable rules.",
                          "This sample content does not automatically confirm acceptance or rejection of a refund request.",
                      ],
            },
            {
                heading: isVi ? "Quy trình gửi yêu cầu" : "How to Submit a Request",
                paragraphs: isVi
                    ? [
                          "Chuẩn bị mã đơn hàng, thời điểm giao dịch và mô tả vấn đề. Không gửi mật khẩu, mã OTP hoặc toàn bộ thông tin thanh toán.",
                          "Dùng kênh liên hệ chính thức sau khi ATA Games công bố thông tin đã xác nhận.",
                      ]
                    : [
                          "Prepare your order number, transaction time, and a description of the issue. Do not send passwords, OTPs, or complete payment details.",
                          "Use the official contact channel once ATA Games has published verified contact information.",
                      ],
            },
            {
                heading: isVi ? "Thời gian xử lý dự kiến" : "Estimated Processing Time",
                paragraphs: isVi
                    ? ["Thời gian phản hồi và xử lý dự kiến chưa được xác nhận. Nội dung thời hạn cụ thể cần được đơn vị vận hành bổ sung trước khi công bố chính thức."]
                    : ["The expected response and processing times have not yet been confirmed. The operator must provide specific timelines before official publication."],
            },
        ],
    },
    {
        title: isVi ? "Chính sách bảo mật" : "Privacy Policy",
        summary: isVi
            ? "Thông tin tài khoản, quyền riêng tư và bảo vệ dữ liệu."
            : "Account information, privacy, and data protection.",
        icon: LockKeyhole,
        sections: [
            {
                heading: isVi ? "Thông tin được thu thập" : "Information We Collect",
                paragraphs: isVi
                    ? [
                          "Ứng dụng hiện sử dụng thông tin tài khoản như tên, email và dữ liệu cần thiết để quản lý giỏ hàng, đơn hàng, thư viện và trải nghiệm sử dụng.",
                          "Phạm vi dữ liệu thu thập thực tế cần được đối chiếu và xác nhận bởi đơn vị vận hành trước khi ban hành chính sách chính thức.",
                      ]
                    : [
                          "The application currently uses account information such as your name, email, and data needed to manage your cart, orders, library, and user experience.",
                          "The actual scope of collected data must be reviewed and confirmed by the operator before the official policy is issued.",
                      ],
            },
            {
                heading: isVi ? "Mục đích sử dụng thông tin" : "How We Use Information",
                paragraphs: isVi
                    ? [
                          "Thông tin được sử dụng để cung cấp chức năng tài khoản, xử lý giao dịch, hiển thị lịch sử mua hàng và hỗ trợ người dùng.",
                          "Thời hạn lưu trữ, cơ sở xử lý và các mục đích bổ sung chưa được xác nhận trong nội dung mẫu này.",
                      ]
                    : [
                          "Information is used to provide account features, process transactions, display purchase history, and assist users.",
                          "Retention periods, legal bases for processing, and any additional purposes have not been confirmed in this sample content.",
                      ],
            },
            {
                heading: isVi ? "Quyền riêng tư của người dùng" : "User Privacy Rights",
                paragraphs: isVi
                    ? ["Tránh gửi thông tin nhạy cảm trong nội dung đánh giá hoặc yêu cầu hỗ trợ. Yêu cầu truy cập, cập nhật hoặc xóa dữ liệu cần được gửi qua kênh chính thức sau khi được công bố."]
                    : ["Avoid including sensitive information in reviews or support requests. Requests to access, update, or delete data should be submitted through the official channel once it has been published."],
            },
            {
                heading: isVi ? "Biện pháp bảo vệ tài khoản" : "Account Protection Measures",
                paragraphs: isVi
                    ? [
                          "Dùng mật khẩu riêng, đăng xuất trên thiết bị dùng chung và liên hệ hỗ trợ nếu nghi ngờ tài khoản bị truy cập trái phép.",
                          "Biện pháp kỹ thuật, quy trình lưu trữ và thông tin đơn vị tiếp nhận yêu cầu cần được ATA Games xác nhận.",
                      ]
                    : [
                          "Use a unique password, sign out on shared devices, and contact support if you suspect unauthorized access to your account.",
                          "ATA Games must confirm the technical safeguards, storage procedures, and contact details for receiving requests.",
                      ],
            },
        ],
    },
    {
        title: isVi ? "Chính sách bản quyền" : "Copyright Policy",
        summary: isVi
            ? "Quyền sử dụng game, mã kích hoạt và sở hữu trí tuệ."
            : "Game usage rights, activation keys, and intellectual property.",
        icon: ShieldCheck,
        sections: [
            {
                heading: isVi ? "Cam kết cung cấp game bản quyền" : "Commitment to Licensed Games",
                paragraphs: isVi
                    ? ["ATA Games hướng tới việc cung cấp game và mã kích hoạt hợp pháp. Nguồn phân phối, giấy phép và cam kết áp dụng cho từng sản phẩm cần được đơn vị vận hành xác nhận; nội dung mẫu này không thay thế xác nhận đó."]
                    : ["ATA Games aims to provide games and activation keys through lawful channels. The distribution source, licenses, and commitments applicable to each product must be confirmed by the operator; this sample content is not a substitute for that confirmation."],
            },
            {
                heading: isVi ? "Quy định sử dụng mã kích hoạt" : "Activation Key Usage",
                paragraphs: isVi
                    ? [
                          "Mã kích hoạt dùng theo điều kiện của nhà phát hành và nền tảng tương ứng. Không công khai hoặc chia sẻ mã với người khác trước khi kích hoạt.",
                          "Quyền sử dụng sau khi kích hoạt được điều chỉnh bởi điều khoản của nhà phát hành hoặc nền tảng.",
                      ]
                    : [
                          "Activation keys must be used in accordance with the terms of the relevant publisher and platform. Do not publicly disclose or share a key with others before activation.",
                          "Usage rights after activation are governed by the publisher's or platform's terms.",
                      ],
            },
            {
                heading: isVi ? "Quyền sở hữu trí tuệ" : "Intellectual Property Rights",
                paragraphs: isVi
                    ? ["Tên game, hình ảnh, nhãn hiệu và nội dung liên quan thuộc quyền của các chủ thể tương ứng. Việc hiển thị trên cửa hàng không đồng nghĩa ATA Games sở hữu các tài sản đó."]
                    : ["Game titles, images, trademarks, and related content belong to their respective rights holders. Displaying them in the store does not mean ATA Games owns those assets."],
            },
            {
                heading: isVi ? "Chia sẻ hoặc sử dụng trái phép mã game" : "Unauthorized Sharing or Use of Game Keys",
                paragraphs: isVi
                    ? ["Không sao chép, mua bán lại hoặc phân phối mã trái với điều kiện của nhà phát hành. Nếu phát hiện vấn đề về quyền sở hữu hoặc mã sản phẩm, hãy gửi thông tin đơn hàng để được kiểm tra."]
                    : ["Do not copy, resell, or distribute keys in violation of the publisher's terms. If you identify an issue involving ownership or a product key, submit your order information for review."],
            },
        ],
    },
];

export default function Policies() {
    const { locale } = useI18n();
    const isVi = locale === "vi";
    const policies = getPolicies(isVi);

    const [active, setActive] = useState(0);
    const [query, setQuery] = useState("");
    const [showTop, setShowTop] = useState(false);
    const current = policies[active];
    const normalized = query.trim().toLocaleLowerCase(isVi ? "vi" : "en");

    const matchesContent = (policy: Policy) =>
        !normalized ||
        `${policy.title} ${policy.summary} ${policy.sections
            .map((section) => `${section.heading} ${section.paragraphs.join(" ")}`)
            .join(" ")}`
            .toLocaleLowerCase(isVi ? "vi" : "en")
            .includes(normalized);

    const visibleCategories = policies
        .map((policy, index) => ({ policy, index }))
        .filter(({ policy }) => matchesContent(policy));

    const visibleSections = current.sections
        .map((section, index) => ({ section, index }))
        .filter(
            ({ section }) =>
                !normalized ||
                `${section.heading} ${section.paragraphs.join(" ")}`
                    .toLocaleLowerCase(isVi ? "vi" : "en")
                    .includes(normalized),
        );

    const Icon = current.icon;

    useEffect(() => {
        const onScroll = () => setShowTop(window.scrollY > 420);
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    return (
        <div className="support-page">
            <header className="support-hero support-hero--policy">
                <div className="support-hero__copy">
                    <span className="support-eyebrow">
                        <ShieldCheck size={16} /> ATA GAMES / {isVi ? "HỖ TRỢ" : "SUPPORT"}
                    </span>
                    <h1>{isVi ? "Chính sách & Điều khoản" : "Policies & Terms"}</h1>
                    <p>
                        {isVi
                            ? "Thông tin tham khảo về cách sử dụng cửa hàng, mua game và bảo vệ tài khoản."
                            : "Reference information about using the store, purchasing games, and protecting your account."}
                    </p>
                </div>
            </header>

            <div className="support-layout support-layout--policy">
                <aside className="support-sidebar">
                    <span className="support-sidebar__label">
                        {isVi ? "TRUNG TÂM HỖ TRỢ" : "HELP CENTER"}
                    </span>
                    <Link className="support-sidebar__link" to="/support/purchase-guide">
                        <BookOpen size={17} />
                        <span>{isVi ? "Hướng dẫn mua hàng" : "Purchase Guide"}</span>
                    </Link>
                    <a
                        className="support-sidebar__link support-sidebar__link--active"
                        href="#policy-document"
                    >
                        <ShieldCheck size={17} />
                        <span>{isVi ? "Chính sách & Điều khoản" : "Policies & Terms"}</span>
                    </a>
                    <div className="support-sidebar__divider" />
                    <span className="support-sidebar__label">
                        {isVi ? "DANH MỤC CHÍNH SÁCH" : "POLICY CATEGORIES"}
                    </span>
                    <nav
                        className="policy-nav"
                        aria-label={isVi ? "Danh mục chính sách" : "Policy categories"}
                    >
                        {visibleCategories.map(({ policy, index }) => {
                            const CategoryIcon = policy.icon;
                            return (
                                <button
                                    className={
                                        index === active
                                            ? "policy-nav__item is-active"
                                            : "policy-nav__item"
                                    }
                                    type="button"
                                    key={policy.title}
                                    aria-current={index === active ? "page" : undefined}
                                    onClick={() => setActive(index)}
                                >
                                    <CategoryIcon size={16} />
                                    <span>{policy.title}</span>
                                    <ChevronRight size={15} />
                                </button>
                            );
                        })}
                        {visibleCategories.length === 0 && (
                            <p className="support-empty">
                                {isVi ? "Không có danh mục phù hợp." : "No matching categories."}
                            </p>
                        )}
                    </nav>
                </aside>

                <main className="support-content" id="policy-document">
                    <label className="support-search">
                        <Search size={18} />
                        <input
                            type="search"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder={
                                isVi
                                    ? "Tìm trong nội dung chính sách..."
                                    : "Search within the policies..."
                            }
                            aria-label={
                                isVi
                                    ? "Tìm trong nội dung chính sách"
                                    : "Search within the policies"
                            }
                        />
                    </label>

                    {visibleCategories.some(({ index }) => index === active) ? (
                        <article className="policy-document">
                            <header className="policy-document__header">
                                <span className="support-heading__icon"><Icon size={21} /></span>
                                <div>
                                    <span className="support-eyebrow">ATA GAMES</span>
                                    <h2>{current.title}</h2>
                                    <p>{current.summary}</p>
                                </div>
                            </header>
                            <div className="policy-document__body">
                                <nav
                                    className="policy-toc"
                                    aria-label={isVi ? "Mục lục" : "Table of contents"}
                                >
                                    <strong>
                                        <BookOpen size={15} /> {isVi ? "Mục lục" : "Contents"}
                                    </strong>
                                    {visibleSections.map(({ section, index }) => (
                                        <a
                                            key={section.heading}
                                            href={`#policy-${active}-${index}`}
                                        >
                                            {section.heading}<ChevronRight size={14} />
                                        </a>
                                    ))}
                                    {visibleSections.length === 0 && (
                                        <p className="support-empty">
                                            {isVi
                                                ? "Không tìm thấy nội dung trong danh mục này."
                                                : "No content found in this category."}
                                        </p>
                                    )}
                                </nav>
                                <div className="policy-sections">
                                    {visibleSections.map(({ section, index }) => (
                                        <section
                                            id={`policy-${active}-${index}`}
                                            className="policy-section"
                                            key={section.heading}
                                        >
                                            <h3>
                                                <span>{String(index + 1).padStart(2, "0")}</span>
                                                {section.heading}
                                            </h3>
                                            {section.paragraphs.map((paragraph) => (
                                                <p key={paragraph}>{paragraph}</p>
                                            ))}
                                        </section>
                                    ))}
                                </div>
                            </div>
                        </article>
                    ) : (
                        <div className="support-empty policy-no-results">
                            {visibleCategories.length > 0 ? (
                                <>
                                    <strong>
                                        {isVi
                                            ? "Tìm thấy nội dung trong các danh mục:"
                                            : "Matching content found in these categories:"}
                                    </strong>
                                    <div className="policy-search-results">
                                        {visibleCategories.map(({ policy, index }) => {
                                            const ResultIcon = policy.icon;
                                            return (
                                                <button
                                                    type="button"
                                                    key={policy.title}
                                                    onClick={() => setActive(index)}
                                                >
                                                    <ResultIcon size={16} />
                                                    {policy.title}
                                                    <ChevronRight size={15} />
                                                </button>
                                            );
                                        })}
                                    </div>
                                </>
                            ) : (
                                isVi
                                    ? "Không tìm thấy nội dung phù hợp. Hãy thử từ khóa khác."
                                    : "No matching content found. Try another keyword."
                            )}
                        </div>
                    )}

                    <div className="policy-contact">
                        <ShieldCheck size={20} />
                        <p>
                            {isVi ? "Cần được giải đáp thêm? " : "Need more help? "}
                            <Link to="/support/purchase-guide#support-contact">
                                {isVi ? "Liên hệ hỗ trợ" : "Contact support"} <span>→</span>
                            </Link>
                        </p>
                    </div>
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

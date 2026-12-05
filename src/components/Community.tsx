import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
    ArrowRight,
    CalendarDays,
    CheckCircle2,
    Gamepad2,
    Heart,
    ImagePlus,
    MessageCircle,
    MessageSquareText,
    Search,
    Send,
    Sparkles,
    Trophy,
    UsersRound,
} from "lucide-react";
import type { CommunityPost, CommunityPostType } from "../types/community";
import { communityService } from "../services/communityService";
import { useAuth } from "../auth/useAuth";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { fetchGames, selectGames, selectGamesStatus } from "../store/gamesSlice";
import { useI18n } from "../i18n/I18nContext";

type FeedFilter = "all" | CommunityPostType;
const PAGE_LOADED_AT = Date.now();

function getPostTypes(isVi: boolean): { id: CommunityPostType; label: string; icon: typeof MessageCircle }[] {
    return [
        { id: "discussion", label: isVi ? "Thảo luận" : "Discussion", icon: MessageCircle },
        { id: "question", label: isVi ? "Hỏi đáp" : "Q&A", icon: MessageSquareText },
        { id: "achievement", label: isVi ? "Thành tích" : "Achievement", icon: Trophy },
    ];
}

function getFilterTabs(isVi: boolean, postTypes: { id: CommunityPostType; label: string; icon: typeof MessageCircle }[]): { id: FeedFilter; label: string }[] {
    return [
        { id: "all", label: isVi ? "Tất cả" : "All" },
        ...postTypes,
    ];
}

function formatDate(value: string, locale: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-US", {
        day: "numeric",
        month: "short",
        year: "numeric",
    }).format(date);
}

const SAMPLE_POST_EN: Record<string, { title: string; content: string }> = {
    "sample-community-1": {
        title: "Stardew Valley is really that 'one more in-game day' and suddenly the whole evening is gone",
        content: "At first I only planned to water crops and sleep early, then ended up wandering into the mines and dropping by a festival. Do you usually prioritize upgrading the farm or exploring first?",
    },
    "sample-community-2": {
        title: "Just started Elden Ring — which direction should I explore first?",
        content: "I'm playing for the first time and a bit overwhelmed by how huge the map is. Any recommended early areas to get used to the game without spoiling the story?",
    },
    "sample-community-3": {
        title: "Finally spent an entire evening strolling through Night City",
        content: "I kept telling myself 'just one more side gig' and kept getting pulled into another district. Which spot in the game is your favorite for taking in the view?",
    },
};

function getPostTypeLabel(type: CommunityPostType, isVi: boolean) {
    const labels: Record<CommunityPostType, string> = {
        discussion: isVi ? "Thảo luận" : "Discussion",
        question: isVi ? "Hỏi đáp" : "Q&A",
        achievement: isVi ? "Thành tích" : "Achievement",
    };
    return labels[type] ?? labels.discussion;
}

export default function Community() {
    const { user } = useAuth();
    const { locale } = useI18n();
    const isVi = locale === "vi";
    const tr = (vi: string, en: string) => isVi ? vi : en;
    const postTypes = getPostTypes(isVi);
    const filterTabs = getFilterTabs(isVi, postTypes);
    const location = useLocation();
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const games = useAppSelector(selectGames);
    const gamesStatus = useAppSelector(selectGamesStatus);
    const [posts, setPosts] = useState<CommunityPost[]>([]);
    const [filter, setFilter] = useState<FeedFilter>("all");
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(true);
    const [composerOpen, setComposerOpen] = useState(false);
    const [postType, setPostType] = useState<CommunityPostType>("discussion");
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [selectedGameId, setSelectedGameId] = useState("");
    const [sending, setSending] = useState(false);
    const [replyingTo, setReplyingTo] = useState<string | null>(null);
    const [replyDraft, setReplyDraft] = useState("");
    const [busyAction, setBusyAction] = useState("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    useEffect(() => {
        let active = true;
        void communityService.getPosts().then((loadedPosts) => {
            if (!active) return;
            setPosts(loadedPosts);
            setLoading(false);
        });
        return () => { active = false; };
    }, []);

    useEffect(() => {
        if (gamesStatus === "idle") void dispatch(fetchGames());
    }, [dispatch, gamesStatus]);

    const normalizedQuery = query.trim().toLocaleLowerCase(isVi ? "vi" : "en");
    const visiblePosts = useMemo(() => posts.filter((post) => {
        const matchesFilter = filter === "all" || post.type === filter;
        const searchable = `${post.title} ${post.content} ${post.userName} ${post.gameTitle ?? ""}`.toLocaleLowerCase(isVi ? "vi" : "en");
        return matchesFilter && (!normalizedQuery || searchable.includes(normalizedQuery));
    }), [filter, isVi, normalizedQuery, posts]);

    const upcomingGames = useMemo(() => games
        .filter((game) => {
            const releaseTime = new Date(game.releaseDate).getTime();
            return Number.isFinite(releaseTime) && releaseTime > PAGE_LOADED_AT;
        })
        .sort((a, b) => a.releaseDate.localeCompare(b.releaseDate))
        .slice(0, 3), [games]);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!user) return;
        const cleanTitle = title.trim();
        const cleanContent = content.trim();
        if (cleanTitle.length < 5 || cleanContent.length < 10) {
            setError(tr("Tiêu đề cần ít nhất 5 ký tự và nội dung ít nhất 10 ký tự.", "The title must be at least 5 characters and the content at least 10 characters."));
            return;
        }
        const game = games.find((item) => item.id === selectedGameId);
        setSending(true);
        setError("");
        setNotice("");
        try {
            const createdPost = await communityService.createPost({
                userId: user.id,
                userName: user.name,
                type: postType,
                title: cleanTitle,
                content: cleanContent,
                ...(game ? {
                    gameId: game.id,
                    gameTitle: game.title,
                    gameCover: game.coverImage,
                } : {}),
            });
            setPosts((current) => [createdPost, ...current.filter((post) => post.id !== createdPost.id)]);
            setNotice(tr("Đã đăng bài viết. Bài được lưu trên thiết bị hiện tại.", "Post published. It has been saved on this device."));
            setTitle("");
            setContent("");
            setSelectedGameId("");
            setPostType("discussion");
            setComposerOpen(false);
        } catch (submitError) {
            setError(submitError instanceof Error ? submitError.message : tr("Không thể đăng bài. Vui lòng thử lại.", "Unable to publish the post. Please try again."));
        } finally {
            setSending(false);
        }
    }

    async function handleLike(post: CommunityPost) {
        if (!user) {
            navigate("/login", { state: { from: location } });
            return;
        }
        setBusyAction(`like-${post.id}`);
        setError("");
        try {
            const updatedPost = await communityService.toggleLike(post, user.id);
            setPosts((current) => current.map((item) => item.id === post.id ? updatedPost : item));
        } catch (actionError) {
            setError(actionError instanceof Error ? actionError.message : tr("Không thể cập nhật lượt thích.", "Unable to update the like."));
        } finally {
            setBusyAction("");
        }
    }

    async function handleReply(event: FormEvent<HTMLFormElement>, post: CommunityPost) {
        event.preventDefault();
        if (!user) return;
        const cleanReply = replyDraft.trim();
        if (cleanReply.length < 2) {
            setError(tr("Câu trả lời cần có ít nhất 2 ký tự.", "Your reply must contain at least 2 characters."));
            return;
        }
        setBusyAction(`reply-${post.id}`);
        setError("");
        try {
            const updatedPost = await communityService.addReply(post, {
                userId: user.id,
                userName: user.name,
                content: cleanReply,
            });
            setPosts((current) => current.map((item) => item.id === post.id ? updatedPost : item));
            setReplyDraft("");
            setReplyingTo(null);
            setNotice(tr("Đã gửi câu trả lời. Nội dung được lưu trên thiết bị hiện tại.", "Reply sent. It has been saved on this device."));
        } catch (replyError) {
            setError(replyError instanceof Error ? replyError.message : tr("Không thể gửi câu trả lời.", "Unable to send the reply."));
        } finally {
            setBusyAction("");
        }
    }

    return (
        <div className="community-page">
            <header className="community-hero">
                <div className="community-hero__copy">
                    <span className="community-eyebrow"><UsersRound size={15} /> {tr("ATA GAMES · CỘNG ĐỒNG", "ATA GAMES · COMMUNITY")}</span>
                    <h1>{tr("Chơi game vui hơn", "Gaming is better")}<br /><span>{tr("khi có đồng đội.", "with teammates.")}</span></h1>
                    <p>{tr("Chia sẻ câu chuyện, hỏi đáp và cùng nhau khám phá thế giới game.", "Share stories, ask questions, and explore the gaming world together.")}</p>
                    {user ? (
                        <button className="community-primary-button" type="button" onClick={() => setComposerOpen(true)}>
                            <ImagePlus size={17} /> {tr("Tạo bài viết", "Create a post")}
                        </button>
                    ) : (
                        <Link className="community-primary-button" to="/login" state={{ from: location }}>
                            <UsersRound size={17} /> {tr("Tham gia cộng đồng", "Join the community")}
                        </Link>
                    )}
                </div>
                <div className="community-hero__art" aria-hidden="true">
                    <div className="community-hero__game community-hero__game--back"><img src="/images/games/1091500-banner.jpg" alt="" /></div>
                    <div className="community-hero__game community-hero__game--front"><img src="/images/games/1245620-banner.jpg" alt="" /></div>
                </div>
            </header>

            <div className="community-highlights">
                <div><span className="community-highlight__icon"><MessageCircle size={19} /></span><span><strong>{tr("Thảo luận", "Discussion")}</strong><small>{tr("Chia sẻ góc nhìn game", "Share your gaming perspective")}</small></span></div>
                <div><span className="community-highlight__icon"><MessageSquareText size={19} /></span><span><strong>{tr("Hỏi đáp", "Q&A")}</strong><small>{tr("Cùng nhau tìm câu trả lời", "Find answers together")}</small></span></div>
                <div><span className="community-highlight__icon"><Trophy size={19} /></span><span><strong>{tr("Thành tích", "Achievements")}</strong><small>{tr("Khoe những khoảnh khắc đáng nhớ", "Show off your memorable moments")}</small></span></div>
                <div><span className="community-highlight__icon"><Sparkles size={19} /></span><span><strong>{tr("Sắp ra mắt", "Coming soon")}</strong><small>{tr("Theo dõi game mới trong cửa hàng", "Keep track of upcoming store releases")}</small></span></div>
            </div>

            <div className="community-layout">
                <main className="community-feed">
                    <section className="community-composer">
                        {user ? (
                            <>
                                <div className="community-composer__prompt">
                                    <span className="community-avatar">{user.name.trim().charAt(0).toLocaleUpperCase("vi") || "G"}</span>
                                    <button type="button" onClick={() => setComposerOpen((open) => !open)}>{tr("Bạn đang nghĩ gì về game?", "What are you thinking about games?")}</button>
                                </div>
                                <div className="community-composer__actions">
                                    <button type="button" onClick={() => { setPostType("discussion"); setComposerOpen(true); }}><MessageCircle size={17} /> {tr("Thảo luận", "Discussion")}</button>
                                    <button type="button" onClick={() => { setPostType("question"); setComposerOpen(true); }}><MessageSquareText size={17} /> {tr("Đặt câu hỏi", "Ask a question")}</button>
                                    <button type="button" onClick={() => { setPostType("achievement"); setComposerOpen(true); }}><Trophy size={17} /> {tr("Khoe thành tích", "Share an achievement")}</button>
                                </div>
                                {composerOpen && (
                                    <form className="community-post-form" onSubmit={handleSubmit}>
                                        <label className="community-field"><span>{tr("Loại bài viết", "Post type")}</span>
                                            <select value={postType} onChange={(event) => setPostType(event.target.value as CommunityPostType)}>
                                                {postTypes.map((type) => <option value={type.id} key={type.id}>{type.label}</option>)}
                                            </select>
                                        </label>
                                        <label className="community-field"><span>{tr("Gắn với game", "Attach a game")}</span>
                                            <select value={selectedGameId} onChange={(event) => setSelectedGameId(event.target.value)}>
                                                <option value="">{tr("Chọn game", "Select a game")}</option>
                                                {games.map((game) => <option value={game.id} key={game.id}>{game.title}</option>)}
                                            </select>
                                        </label>
                                        <label className="community-field"><span>{tr("Tiêu đề", "Title")}</span>
                                            <input value={title} onChange={(event) => setTitle(event.target.value)} minLength={5} maxLength={100} placeholder={postType === "question" ? tr("Bạn muốn hỏi cộng đồng điều gì?", "What would you like to ask the community?") : postType === "achievement" ? tr("Bạn vừa đạt được thành tích gì?", "What achievement did you unlock?") : tr("Đặt tiêu đề cho bài viết", "Write a post title")} required />
                                        </label>
                                        <label className="community-field"><span>{tr("Nội dung", "Content")}</span>
                                            <textarea value={content} onChange={(event) => setContent(event.target.value)} minLength={10} maxLength={1500} placeholder={tr("Chia sẻ thêm chi tiết với mọi người...", "Share more details with the community...")} required />
                                        </label>
                                        <div className="community-post-form__footer">
                                            <span>{content.length}/1500 {tr("ký tự", "characters")}</span>
                                            <button type="button" className="community-secondary-button" onClick={() => setComposerOpen(false)}>{tr("Hủy", "Cancel")}</button>
                                            <button type="submit" className="community-primary-button" disabled={sending || title.trim().length < 5 || content.trim().length < 10}>
                                                <Send size={15} /> {sending ? tr("Đang đăng...", "Publishing...") : tr("Đăng bài", "Publish post")}
                                            </button>
                                        </div>
                                        {error && <p className="community-message community-message--error" role="alert">{error}</p>}
                                    </form>
                                )}
                            </>
                        ) : (
                            <div className="community-login-prompt">
                                <span className="community-avatar"><Gamepad2 size={19} /></span>
                                <div><strong>{tr("Cùng tham gia cuộc trò chuyện", "Join the conversation")}</strong><p>{tr("Đăng nhập để đăng bài, đặt câu hỏi và chia sẻ thành tích.", "Sign in to post, ask questions, and share achievements.")}</p></div>
                                <Link to="/login" state={{ from: location }}>{tr("Đăng nhập", "Sign in")}</Link>
                            </div>
                        )}
                    </section>

                    {notice && <p className="community-message community-message--notice" role="status"><CheckCircle2 size={16} />{notice}</p>}
                    {error && !composerOpen && <p className="community-message community-message--error" role="alert">{error}</p>}
                    <div className="community-feed__heading">
                        <div><span className="community-eyebrow">{tr("GÓC CỦA GAME THỦ", "GAMER CORNER")}</span><h2>{tr("Bảng tin cộng đồng", "Community feed")}</h2></div>
                        <label className="community-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={tr("Tìm bài viết...", "Search posts...")} aria-label={tr("Tìm bài viết trong cộng đồng", "Search community posts")} /></label>
                    </div>

                    <div className="community-tabs" role="tablist" aria-label={tr("Lọc bài viết", "Filter posts")}>
                        {filterTabs.map((tab) => (
                            <button type="button" role="tab" aria-selected={filter === tab.id} className={filter === tab.id ? "is-active" : ""} key={tab.id} onClick={() => setFilter(tab.id)}>{tab.label}</button>
                        ))}
                    </div>

                    {loading ? (
                        <div className="community-empty"><Gamepad2 size={27} /><p>{tr("Đang tải bảng tin...", "Loading community feed...")}</p></div>
                    ) : visiblePosts.length === 0 ? (
                        <div className="community-empty"><MessageCircle size={28} /><h3>{tr("Chưa có bài viết phù hợp", "No matching posts")}</h3><p>{tr("Hãy thử từ khóa khác hoặc bắt đầu cuộc trò chuyện đầu tiên.", "Try another search term or start the first conversation.")}</p></div>
                    ) : (
                        <div className="community-post-list">
                            {visiblePosts.map((post) => {
                                const TypeIcon = postTypes.find((item) => item.id === post.type)?.icon ?? MessageCircle;
                                const isLiked = Boolean(user && post.likes.includes(user.id));
                                return (
                                    <article className="community-post" key={post.id}>
                                        <header className="community-post__header">
                                            <span className="community-avatar">{post.userName.trim().charAt(0).toLocaleUpperCase("vi") || "G"}</span>
                                            <div className="community-post__author">
                                                <strong>{post.userName}</strong>
                                                <span><CalendarDays size={13} /> {formatDate(post.createdAt, locale)}</span>
                                            </div>
                                            <span className={`community-post__type community-post__type--${post.type}`}><TypeIcon size={14} />{getPostTypeLabel(post.type, isVi)}</span>
                                        </header>
                                        <h3>{!isVi && SAMPLE_POST_EN[post.id] ? SAMPLE_POST_EN[post.id].title : post.title}</h3>
                                        <p className="community-post__body">{!isVi && SAMPLE_POST_EN[post.id] ? SAMPLE_POST_EN[post.id].content : post.content}</p>
                                        {post.gameTitle && (
                                            <Link to={post.gameId ? `/games/${post.gameId}` : "/store"} className="community-post__game">
                                                {post.gameCover && <img src={post.gameCover} alt="" loading="lazy" />}
                                                <span><small>{tr("ĐANG NÓI VỀ", "DISCUSSING")}</small><strong>{post.gameTitle}</strong></span>
                                                <ArrowRight size={16} />
                                            </Link>
                                        )}
                                        <div className="community-post__actions">
                                            <button type="button" className={isLiked ? "is-liked" : ""} aria-pressed={isLiked} disabled={busyAction === `like-${post.id}`} onClick={() => void handleLike(post)}>
                                                <Heart size={17} fill={isLiked ? "currentColor" : "none"} /> {tr("Thích", "Like")} <span>{post.likes.length || ""}</span>
                                            </button>
                                            <button type="button" onClick={() => { setReplyingTo(replyingTo === post.id ? null : post.id); setError(""); }}>
                                                <MessageCircle size={17} /> {tr("Trả lời", "Reply")} <span>{post.replies.length || ""}</span>
                                            </button>
                                        </div>
                                        {post.replies.length > 0 && (
                                            <div className="community-replies">
                                                {post.replies.map((reply) => (
                                                    <div className="community-reply" key={reply.id}>
                                                        <span className="community-avatar community-avatar--small">{reply.userName.trim().charAt(0).toLocaleUpperCase("vi") || "G"}</span>
                                                        <p><strong>{reply.userName}</strong><span>{reply.content}</span></p>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                        {replyingTo === post.id && (
                                            user ? (
                                                <form className="community-reply-form" onSubmit={(event) => void handleReply(event, post)}>
                                                    <input value={replyDraft} onChange={(event) => setReplyDraft(event.target.value)} maxLength={500} placeholder={tr("Viết câu trả lời...", "Write a reply...")} aria-label={tr("Viết câu trả lời", "Write a reply")} required />
                                                    <button type="submit" aria-label={tr("Gửi câu trả lời", "Send reply")} disabled={busyAction === `reply-${post.id}`}><Send size={16} /></button>
                                                </form>
                                            ) : (
                                                <p className="community-reply-login">{tr("Hãy", "Please")} <Link to="/login" state={{ from: location }}>{tr("đăng nhập", "sign in")}</Link> {tr("để trả lời bài viết.", "to reply to this post.")}</p>
                                            )
                                        )}
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </main>

                <aside className="community-sidebar">
                    <section className="community-side-card community-upcoming">
                        <div className="community-side-card__heading"><span><Sparkles size={17} /></span><div><h2>{tr("Game sắp ra mắt", "Upcoming games")}</h2></div></div>
                        {upcomingGames.length > 0 ? (
                            <div className="community-upcoming__list">
                                {upcomingGames.map((game) => (
                                    <Link to={`/games/${game.id}`} className="community-upcoming__item" key={game.id}>
                                        <img src={game.coverImage} alt="" loading="lazy" />
                                        <span><strong>{game.title}</strong><small><CalendarDays size={12} /> {formatDate(game.releaseDate, locale)}</small></span>
                                    </Link>
                                ))}
                            </div>
                        ) : (
                            <div className="community-upcoming__empty"><CalendarDays size={21} /><p>{tr("Chưa có ngày phát hành sắp tới được công bố trong cửa hàng.", "No upcoming release dates have been announced in the store.")}</p></div>
                        )}
                        <Link className="community-side-card__link" to="/store">{tr("Khám phá cửa hàng", "Explore the store")} <ArrowRight size={15} /></Link>
                    </section>

                    <section className="community-side-card community-guidelines">
                        <div className="community-side-card__heading"><span><UsersRound size={17} /></span><div><h2>{tr("Cùng chơi đẹp", "Play fair together")}</h2></div></div>
                        <ul>
                            <li>{tr("Tôn trọng ý kiến và trải nghiệm khác nhau.", "Respect different opinions and experiences.")}</li>
                            <li>{tr("Giữ nội dung liên quan đến game và cộng đồng.", "Keep content relevant to games and the community.")}</li>
                            <li>{tr("Không chia sẻ mã kích hoạt hoặc thông tin cá nhân.", "Do not share activation keys or personal information.")}</li>
                        </ul>
                        <Link className="community-side-card__link" to="/support/policies">{tr("Xem điều khoản cộng đồng", "View community guidelines")} <ArrowRight size={15} /></Link>
                    </section>

                    <div className="community-sidebar__foot"><Gamepad2 size={16} /> {tr("Cùng nhau xây dựng cộng đồng game tích cực.", "Let’s build a positive gaming community together.")}</div>
                </aside>
            </div>
        </div>
    );
}


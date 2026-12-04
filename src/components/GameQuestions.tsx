import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { MessageCircle, Send } from "lucide-react";
import { useAuth } from "../auth/useAuth";
import { useI18n, type Locale } from "../i18n/I18nContext";
import { questionService } from "../services/questionService";
import type { GameQuestion } from "../types/question";

interface GameQuestionsProps { gameId: string; gameTitle: string; }

function formatDate(value: string, locale: Locale) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? ""
        : date.toLocaleDateString(locale === "vi" ? "vi-VN" : "en-US", {
              day: "numeric",
              month: "long",
              year: "numeric",
          });
}

export default function GameQuestions({ gameId }: GameQuestionsProps) {
    const { user } = useAuth();
    const { locale } = useI18n();
    const isVi = locale === "vi";
    const location = useLocation();
    const [questions, setQuestions] = useState<GameQuestion[]>([]);
    const [content, setContent] = useState("");
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        void questionService.getByGame(gameId).then((items) => {
            if (active) setQuestions(items);
        }).finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [gameId]);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const trimmed = content.trim();
        if (!user) return;
        if (trimmed.length < 5) {
            setError(isVi ? "Câu hỏi cần có ít nhất 5 ký tự." : "Question must be at least 5 characters.");
            return;
        }
        setSending(true);
        setError("");
        try {
            const created = await questionService.create(gameId, user.id, user.name, trimmed);
            setQuestions((items) => [created, ...items]);
            setContent("");
        } catch {
            setError(isVi ? "Chưa thể gửi câu hỏi. Vui lòng thử lại." : "Unable to submit question. Please try again.");
        } finally {
            setSending(false);
        }
    }

    return (
        <section className="game-questions" aria-labelledby="game-questions-title">
            <div className="game-questions__heading">
                <MessageCircle size={21} />
                <div><h2 id="game-questions-title">{isVi ? "Hỏi đáp" : "Q&A"}</h2> </div>
            </div>
            {user ? (
                <form className="game-questions__form" onSubmit={handleSubmit}>
                    <label htmlFor={`question-${gameId}`} className="sr-only">{isVi ? "Nội dung câu hỏi" : "Question content"}</label>
                    <textarea id={`question-${gameId}`} value={content} onChange={(event) => setContent(event.target.value)} placeholder={isVi ? "Bạn muốn biết thêm điều gì về game này?" : "What would you like to know about this game?"} maxLength={1000} required />
                    <div className="game-questions__form-footer">
                        <span>{isVi ? "Đang gửi với tên" : "Posting as"} <strong>{user.name}</strong></span>
                        <button type="submit" disabled={sending || content.trim().length < 5}><Send size={16} />{sending ? (isVi ? "Đang gửi..." : "Sending...") : (isVi ? "Gửi câu hỏi" : "Submit question")}</button>
                    </div>
                    {error && <p className="game-questions__error" role="alert">{error}</p>}
                </form>
            ) : (
                <div className="game-questions__login">
                    {isVi ? (
                        <>Vui lòng <Link to="/login" state={{ from: location }}>đăng nhập</Link> để đặt câu hỏi và tham gia thảo luận.</>
                    ) : (
                        <>Please <Link to="/login" state={{ from: location }}>sign in</Link> to ask a question and join the discussion.</>
                    )}
                </div>
            )}
            <div className="game-questions__list-heading"><h3>{questions.length} {isVi ? "thảo luận" : (questions.length === 1 ? "discussion" : "discussions")}</h3></div>
            {loading ? <p className="game-questions__empty">{isVi ? "Đang tải thảo luận..." : "Loading discussions..."}</p> : questions.length === 0 ? (
                <div className="game-questions__empty">{isVi ? "Chưa có câu hỏi nào. Hãy là người đầu tiên bắt đầu thảo luận!" : "No questions yet. Be the first to start a discussion!"}</div>
            ) : (
                <div className="game-questions__list">
                    {questions.map((question) => (
                        <article className="game-question" key={question.id}>
                            <div className="game-question__avatar" aria-hidden="true">{question.userName.trim().charAt(0).toLocaleUpperCase(locale) || "U"}</div>
                            <div className="game-question__content">
                                <div className="game-question__meta"><strong>{question.userName}</strong><time dateTime={question.createdAt}>{formatDate(question.createdAt, locale)}</time></div>
                                <p>{question.content}</p>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </section>
    );
}

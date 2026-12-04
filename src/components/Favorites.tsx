import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, ArrowRight, Check, CheckCircle2, Heart, ShoppingCart } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { useOwnedGames } from "../hooks/useOwnedGames";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { addToCart, selectCartItems } from "../store/cartSlice";
import { fetchGames, selectGames, selectGamesStatus } from "../store/gamesSlice";
import { favoriteService } from "../services/favoriteService";
import type { Game } from "../types/game";
import GameItem from "./GameItem";
import StateMessage from "./StateMessage";
import { useI18n } from "../i18n/I18nContext";

export default function Favorites() {
    const { user } = useAuth();
    const dispatch = useAppDispatch();
    const games = useAppSelector(selectGames);
    const status = useAppSelector(selectGamesStatus);
    const cartItems = useAppSelector(selectCartItems);
    const ownedGames = useOwnedGames(user?.id);
    const { t, locale } = useI18n();
    const isVi = locale === "vi";
    const toastId = useId();
    const toastTimerRef = useRef<number | undefined>(undefined);
    const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
        user ? favoriteService.getFavorites(user.id) : []
    );
    const [toastMessage, setToastMessage] = useState<string | null>(null);
    const [toastSubtext, setToastSubtext] = useState<string>("");
    const [toastType, setToastType] = useState<"success" | "warning">("success");

    useEffect(() => {
        if (status === "idle") void dispatch(fetchGames());
    }, [dispatch, status]);

    useEffect(() => {
        const syncFavorites = () => {
            setFavoriteIds(user ? favoriteService.getFavorites(user.id) : []);
        };
        syncFavorites();
        window.addEventListener("ata-favorites-updated", syncFavorites);
        window.addEventListener("storage", syncFavorites);
        return () => {
            window.removeEventListener("ata-favorites-updated", syncFavorites);
            window.removeEventListener("storage", syncFavorites);
        };
    }, [user]);

    useEffect(() => {
        function handleOtherToast(event: Event) {
            const customEvent = event as CustomEvent<string>;
            if (customEvent.detail !== toastId) {
                window.clearTimeout(toastTimerRef.current);
                setToastMessage(null);
            }
        }
        window.addEventListener("ata-cart-toast", handleOtherToast);
        return () => {
            window.removeEventListener("ata-cart-toast", handleOtherToast);
            window.clearTimeout(toastTimerRef.current);
        };
    }, [toastId]);

    const favoriteGames = useMemo(
        () => games.filter((game) => favoriteIds.includes(game.id)),
        [games, favoriteIds]
    );

    const cartGameIds = useMemo(
        () => new Set(cartItems.map((item) => item.game.id)),
        [cartItems]
    );

    const gamesNotInCart = useMemo(
        () =>
            favoriteGames.filter(
                (game) => !cartGameIds.has(game.id) && !ownedGames.has(game.id)
            ),
        [favoriteGames, cartGameIds, ownedGames]
    );

    const hasBuyableFavorites = useMemo(
        () => favoriteGames.some((game) => !ownedGames.has(game.id)),
        [favoriteGames, ownedGames]
    );

    function showToast(message: string, subtext: string, type: "success" | "warning") {
        window.dispatchEvent(new CustomEvent("ata-cart-toast", { detail: toastId }));
        setToastMessage(message);
        setToastSubtext(subtext);
        setToastType(type);
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2000);
    }

    function handleAddOneToCart(game: Game) {
        if (ownedGames.has(game.id)) {
            showToast(
                isVi ? "Bạn đã sở hữu game này" : "You already own this game",
                game.title,
                "warning"
            );
            return;
        }
        if (cartGameIds.has(game.id)) {
            showToast(t.gameDetail.inCart, game.title, "warning");
            return;
        }
        dispatch(addToCart(game));
        showToast(isVi ? "Đã thêm vào giỏ hàng" : "Added to cart", game.title, "success");
    }

    function handleAddAllToCart() {
        if (!hasBuyableFavorites) {
            showToast(
                isVi ? "Bạn đã sở hữu tất cả game yêu thích" : "You already own all favorite games",
                isVi ? "Xem các game đã mua trong Thư viện" : "View your games in Library",
                "warning"
            );
            return;
        }
        if (gamesNotInCart.length === 0) {
            showToast(
                isVi ? "Tất cả game yêu thích đã có trong giỏ" : "All favorite games are already in cart",
                isVi ? "Kiểm tra giỏ hàng để thanh toán" : "Check your cart to checkout",
                "warning"
            );
            return;
        }
        gamesNotInCart.forEach((game) => dispatch(addToCart(game)));
        showToast(
            isVi ? "Đã thêm vào giỏ hàng" : "Added to cart",
            isVi
                ? `Đã thêm ${gamesNotInCart.length} game yêu thích vào giỏ`
                : `Added ${gamesNotInCart.length} favorite game(s) to cart`,
            "success"
        );
    }

    return (
        <section className="favorites-page">
            <div className="favorites-page__heading">
                <div>
                    <h1>{t.favorites.title}</h1>
                    {favoriteGames.length > 0 && (
                        <p>
                            {isVi
                                ? `${favoriteGames.length} game trong danh sách yêu thích`
                                : `${favoriteGames.length} games in your wishlist`}
                        </p>
                    )}
                </div>

                {favoriteGames.length > 0 && (
                    <div className="favorites-page__actions">
                        {hasBuyableFavorites && (
                            <button
                                type="button"
                                className={`favorites-action-btn favorites-action-btn--primary ${
                                    gamesNotInCart.length === 0 ? "favorites-action-btn--done" : ""
                                }`}
                                onClick={handleAddAllToCart}
                            >
                                {gamesNotInCart.length === 0 ? <Check size={16} /> : <ShoppingCart size={16} />}
                                <span>
                                    {gamesNotInCart.length === 0
                                        ? isVi
                                            ? "Tất cả đã có trong giỏ"
                                            : "All in cart"
                                        : isVi
                                          ? `Thêm tất cả vào giỏ (${gamesNotInCart.length})`
                                          : `Add all to cart (${gamesNotInCart.length})`}
                                </span>
                            </button>
                        )}
                        <Link to="/cart" className="favorites-action-btn favorites-action-btn--secondary">
                            <span>{isVi ? "Xem giỏ hàng" : "View Cart"}</span>
                            <ArrowRight size={16} />
                        </Link>
                    </div>
                )}
            </div>
            {status === "loading" || status === "idle" ? (
                <StateMessage
                    variant="loading"
                    title={isVi ? "Đang tải game" : "Loading games"}
                    message={isVi ? "Vui lòng đợi trong giây lát." : "Please wait a moment."}
                />
            ) : favoriteGames.length ? (
                <div className="home-game-grid">
                    {favoriteGames.map((game) => {
                        const isOwned = ownedGames.has(game.id);
                        const inCart = cartGameIds.has(game.id);
                        return (
                            <div key={game.id} className="favorites-card">
                                <GameItem game={game} />
                                <div className="favorites-card__footer">
                                    {isOwned ? (
                                        <Link
                                            to="/library"
                                            className="favorites-card__cart-btn favorites-card__cart-btn--in-cart"
                                        >
                                            <CheckCircle2 size={16} />
                                            <span>
                                                {isVi
                                                    ? "Đã sở hữu • Xem trong Thư viện"
                                                    : "Owned • View in Library"}
                                            </span>
                                        </Link>
                                    ) : inCart ? (
                                        <Link
                                            to="/cart"
                                            className="favorites-card__cart-btn favorites-card__cart-btn--in-cart"
                                        >
                                            <Check size={16} />
                                            <span>
                                                {isVi ? "Đã có trong giỏ · Xem giỏ hàng" : "In cart · View Cart"}
                                            </span>
                                        </Link>
                                    ) : (
                                        <button
                                            type="button"
                                            className="favorites-card__cart-btn"
                                            onClick={() => handleAddOneToCart(game)}
                                        >
                                            <ShoppingCart size={16} />
                                            <span>{isVi ? "Thêm vào giỏ hàng" : "Add to Cart"}</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="favorites-empty">
                    <Heart size={34} />
                    <h2>{t.favorites.empty}</h2>
                    <p>{isVi ? "Nhấn biểu tượng trái tim trên game để thêm vào danh sách này." : "Click the heart icon on any game to add it here."}</p>
                    <Link to="/store">{t.library.viewStore}</Link>
                </div>
            )}

            {toastMessage &&
                typeof document !== "undefined" &&
                createPortal(
                    <div
                        className={`cart-floating-toast ${toastType === "warning" ? "cart-floating-toast--warning" : ""}`}
                        role="status"
                        aria-live="polite"
                    >
                        <span className="cart-floating-toast__icon">
                            {toastType === "warning" ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
                        </span>
                        <div className="cart-floating-toast__content">
                            <strong>{toastMessage}</strong>
                            {toastSubtext && <span>{toastSubtext}</span>}
                        </div>
                        <Link to="/cart" className="cart-floating-toast__link">
                            {isVi ? "Xem giỏ" : "View cart"}
                        </Link>
                    </div>,
                    document.body
                )}
        </section>
    );
}

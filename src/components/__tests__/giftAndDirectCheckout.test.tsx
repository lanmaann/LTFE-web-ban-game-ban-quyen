// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import cartReducer from "../../store/cartSlice";
import gamesReducer from "../../store/gamesSlice";
import Checkout from "../Checkout";
import GameDetail from "../GameDetail";
import { AuthContext } from "../../auth/context";
import { I18nProvider } from "../../i18n/I18nContext";
import { orderService } from "../../services/orderService";
import { reviewService } from "../../services/reviewService";
import { emailService } from "../../services/emailService";
import { api } from "../../services/api";
import type { Game } from "../../types/game";

const makeGame = (id: string, title: string, price: number): Game => ({
    id,
    title,
    slug: title.toLowerCase().replace(/\s+/g, "-"),
    description: `${title} description`,
    price,
    originalPrice: price + 50000,
    discountPercent: 20,
    genre: "Action",
    platform: ["PC"],
    developer: "Test Studio",
    publisher: "Test Pub",
    releaseDate: "2026-01-01",
    rating: 4.8,
    coverImage: "/img.jpg",
    bannerImage: "/banner.jpg",
    isFeatured: false,
});

const gameA = makeGame("101", "Game Alpha", 100000);
const gameB = makeGame("102", "Game Beta", 200000);
const gameC = makeGame("103", "Game Gamma", 300000);
const gameD = makeGame("104", "Game Delta", 400000);

const mockUser = {
    id: "test-buyer-1",
    name: "Test Buyer",
    email: "buyer@example.com",
    role: "user" as const,
    createdAt: "2026-01-01T00:00:00.000Z",
};

function createTestStore(initialCartGames: Game[] = []) {
    const store = configureStore({
        reducer: {
            cart: cartReducer,
            games: gamesReducer,
        },
        preloadedState: {
            cart: {
                items: initialCartGames.map((g) => ({ game: g, quantity: 1 })),
            },
            games: {
                items: [gameA, gameB, gameC, gameD],
                status: "succeeded" as const,
                error: null,
            },
        },
    });
    return store;
}

function renderWithProviders(
    ui: React.ReactElement,
    {
        store = createTestStore(),
        initialEntries = ["/"],
    }: { store?: ReturnType<typeof createTestStore>; initialEntries?: Array<string | { pathname: string; state?: unknown }> } = {}
) {
    return render(
        <Provider store={store}>
            <AuthContext.Provider
                value={{
                    user: mockUser,
                    login: async () => mockUser,
                    register: async () => mockUser,
                    logout: () => {},
                }}
            >
                <I18nProvider>
                    <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
                </I18nProvider>
            </AuthContext.Provider>
        </Provider>
    );
}

describe("Gift Game & Direct Checkout", () => {
    afterEach(() => {
        cleanup();
    });

    beforeEach(() => {
        localStorage.clear();
        sessionStorage.clear();
        localStorage.setItem("ata-locale", "vi");
        vi.restoreAllMocks();
        vi.spyOn(api, "get").mockRejectedValue(new Error("offline"));
        vi.spyOn(api, "post").mockRejectedValue(new Error("offline"));
        vi.spyOn(api, "patch").mockRejectedValue(new Error("offline"));
        vi.spyOn(window, "scrollTo").mockImplementation(() => {});
        vi.stubGlobal(
            "fetch",
            vi.fn().mockResolvedValue({
                ok: true,
                status: 200,
                json: async () => ({}),
            })
        );
    });

    it("orderService: gift orders do not add game to buyer library and allow repeat gifting", async () => {
        const gift1 = await orderService.processOrder({
            userId: mockUser.id,
            userEmail: mockUser.email,
            userName: mockUser.name,
            items: [{ gameId: gameD.id, title: gameD.title, price: gameD.price }],
            subtotal: gameD.originalPrice,
            discount: 50000,
            fee: 0,
            totalAmount: gameD.price,
            paymentMethod: "visa",
            isGift: true,
            recipientEmail: "friend1@example.com",
            giftMessage: "Enjoy!",
            checkoutSessionId: "gift-sess-1",
        });

        expect(gift1.isGift).toBe(true);
        expect(gift1.recipientEmail).toBe("friend1@example.com");
        expect(gift1.items[0].cdKey).toBeTruthy();
        expect(gift1.emailDeliveryStatus).toBe("sent");
        expect(gift1.emailSentTo).toBe("friend1@example.com");

        const sentEmail = emailService.getSentEmailByOrderId(gift1.id);
        expect(sentEmail).not.toBeNull();
        expect(sentEmail?.body).toContain("Xin chào friend1!");
        expect(sentEmail?.body).toContain(gift1.items[0].cdKey!);
        expect(sentEmail?.body).toContain("Enjoy!");
        expect(sentEmail?.body).toContain("cskh@atagames.vn");

        const ownedAfterGift = await reviewService.getPurchasedGameIds(mockUser.id);
        expect(ownedAfterGift).not.toContain(gameD.id);

        // Repeat gift of the same game should succeed and produce a different CD-Key
        const gift2 = await orderService.processOrder({
            userId: mockUser.id,
            userEmail: mockUser.email,
            userName: mockUser.name,
            items: [{ gameId: gameD.id, title: gameD.title, price: gameD.price }],
            subtotal: gameD.originalPrice,
            discount: 50000,
            fee: 0,
            totalAmount: gameD.price,
            paymentMethod: "qr",
            isGift: true,
            recipientEmail: "friend2@example.com",
            checkoutSessionId: "gift-sess-2",
        });

        expect(gift2.items[0].cdKey).not.toBe(gift1.items[0].cdKey);
    });

    it("orderService: personal purchase adds to library and blocks duplicate self-purchase, but still allows gifting", async () => {
        await orderService.processOrder({
            userId: mockUser.id,
            userEmail: mockUser.email,
            userName: mockUser.name,
            items: [{ gameId: gameA.id, title: gameA.title, price: gameA.price }],
            subtotal: gameA.originalPrice,
            discount: 50000,
            fee: 0,
            totalAmount: gameA.price,
            paymentMethod: "visa",
            isGift: false,
            checkoutSessionId: "self-sess-1",
        });

        const owned = await reviewService.getPurchasedGameIds(mockUser.id);
        expect(owned).toContain(gameA.id);

        // Buying again for self should be blocked
        await expect(
            orderService.processOrder({
                userId: mockUser.id,
                userEmail: mockUser.email,
                userName: mockUser.name,
                items: [{ gameId: gameA.id, title: gameA.title, price: gameA.price }],
                subtotal: gameA.originalPrice,
                discount: 50000,
                fee: 0,
                totalAmount: gameA.price,
                paymentMethod: "visa",
                isGift: false,
                checkoutSessionId: "self-sess-2",
            })
        ).rejects.toThrow();

        // Buying already-owned game as a gift should succeed
        const giftOwned = await orderService.processOrder({
            userId: mockUser.id,
            userEmail: mockUser.email,
            userName: mockUser.name,
            items: [{ gameId: gameA.id, title: gameA.title, price: gameA.price }],
            subtotal: gameA.originalPrice,
            discount: 50000,
            fee: 0,
            totalAmount: gameA.price,
            paymentMethod: "visa",
            isGift: true,
            recipientEmail: "friend@example.com",
            checkoutSessionId: "gift-owned-1",
        });
        expect(giftOwned.isGift).toBe(true);
    });

    it("orderService: validates recipient email and prevents duplicate processing on same sessionId", async () => {
        await expect(
            orderService.processOrder({
                userId: mockUser.id,
                userEmail: mockUser.email,
                userName: mockUser.name,
                items: [{ gameId: gameD.id, title: gameD.title, price: gameD.price }],
                subtotal: gameD.originalPrice,
                discount: 0,
                fee: 0,
                totalAmount: gameD.price,
                paymentMethod: "visa",
                isGift: true,
                recipientEmail: "",
            })
        ).rejects.toThrow();

        await expect(
            orderService.processOrder({
                userId: mockUser.id,
                userEmail: mockUser.email,
                userName: mockUser.name,
                items: [{ gameId: gameD.id, title: gameD.title, price: gameD.price }],
                subtotal: gameD.originalPrice,
                discount: 0,
                fee: 0,
                totalAmount: gameD.price,
                paymentMethod: "visa",
                isGift: true,
                recipientEmail: mockUser.email,
            })
        ).rejects.toThrow();

        const first = await orderService.processOrder({
            userId: mockUser.id,
            userEmail: mockUser.email,
            userName: mockUser.name,
            items: [{ gameId: gameD.id, title: gameD.title, price: gameD.price }],
            subtotal: gameD.originalPrice,
            discount: 0,
            fee: 0,
            totalAmount: gameD.price,
            paymentMethod: "visa",
            isGift: true,
            recipientEmail: "buddy@example.com",
            checkoutSessionId: "idempotent-sess-1",
        });

        const second = await orderService.processOrder({
            userId: mockUser.id,
            userEmail: mockUser.email,
            userName: mockUser.name,
            items: [{ gameId: gameD.id, title: gameD.title, price: gameD.price }],
            subtotal: gameD.originalPrice,
            discount: 0,
            fee: 0,
            totalAmount: gameD.price,
            paymentMethod: "visa",
            isGift: true,
            recipientEmail: "buddy@example.com",
            checkoutSessionId: "idempotent-sess-1",
        });

        expect(second.id).toBe(first.id);
        expect(second.items[0].cdKey).toBe(first.items[0].cdKey);
    });

    it("GameDetail Buy Now navigates to direct Checkout with only Game D and preserves 3 games in Cart", async () => {
        const store = createTestStore([gameA, gameB, gameC]);
        renderWithProviders(
            <Routes>
                <Route path="/games/:id" element={<GameDetail />} />
                <Route path="/checkout" element={<Checkout />} />
            </Routes>,
            { store, initialEntries: [`/games/${gameD.id}`] }
        );

        const buyNowBtn = await screen.findByRole("button", { name: /Buy Now|Mua ngay/i });
        fireEvent.click(buyNowBtn);

        await waitFor(() => {
            expect(screen.getByText(gameD.title)).toBeInTheDocument();
        });
        expect(screen.queryByText(gameA.title)).not.toBeInTheDocument();
        expect(screen.queryByText(gameB.title)).not.toBeInTheDocument();
        expect(screen.queryByText(gameC.title)).not.toBeInTheDocument();
        expect(store.getState().cart.items).toHaveLength(3);
    });

    it("GameDetail Gift Flow: Checkout shows only Game D, validates email, completes gift, and keeps Cart intact", async () => {
        const store = createTestStore([gameA, gameB, gameC]);
        renderWithProviders(
            <Routes>
                <Route path="/games/:id" element={<GameDetail />} />
                <Route path="/checkout" element={<Checkout />} />
            </Routes>,
            { store, initialEntries: [`/games/${gameD.id}`] }
        );

        const giftBtn = await screen.findByRole("button", { name: /Buy as a Gift|Mua cho bạn bè/i });
        fireEvent.click(giftBtn);

        await waitFor(() => {
            expect(screen.getByText(gameD.title)).toBeInTheDocument();
        });
        expect(screen.queryByText(gameA.title)).not.toBeInTheDocument();
        const continueBtn = screen.getByRole("button", { name: /Continue|Tiếp tục/i });
        fireEvent.click(continueBtn);
        expect(screen.getByRole("alert")).toHaveTextContent(/email/i);

        const emailInput = screen.getByLabelText(/Recipient email|Email người nhận/i);
        fireEvent.change(emailInput, { target: { value: "friend@example.com" } });
        fireEvent.click(continueBtn);

        await waitFor(() => {
            expect(screen.getByRole("button", { name: /Confirm & Pay|Xác nhận & Thanh toán/i })).toBeInTheDocument();
        });

        fireEvent.click(screen.getByRole("button", { name: /Fill sample Sandbox card|Thẻ mẫu Sandbox/i }));
        fireEvent.click(screen.getByRole("button", { name: /Confirm & Pay|Xác nhận & Thanh toán/i }));

        await waitFor(
            () => {
                expect(
                    screen.getByText(/Gift payment completed successfully|Thanh toán quà tặng thành công/i)
                ).toBeInTheDocument();
            },
            { timeout: 4000 }
        );

        expect(screen.getByText("friend@example.com")).toBeInTheDocument();
        expect(
            screen.getByText(/not added to your library|không được thêm vào thư viện/i)
        ).toBeInTheDocument();
        expect(store.getState().cart.items.map((i) => i.game.id)).toEqual([
            gameA.id,
            gameB.id,
            gameC.id,
        ]);
    });

    it("emailService: rejects invalid gift orders/missing CD-Key and marks failed when EmailJS fails", async () => {
        await expect(
            emailService.sendOrderCdKeyEmail({
                id: "ord-no-key",
                userId: mockUser.id,
                userName: mockUser.name,
                userEmail: mockUser.email,
                gameIds: [gameD.id],
                items: [{ gameId: gameD.id, title: gameD.title, price: gameD.price }],
                subtotal: gameD.price,
                discount: 0,
                fee: 0,
                totalAmount: gameD.price,
                paymentMethod: "visa",
                status: "completed",
                createdAt: new Date().toISOString(),
                isGift: true,
                recipientEmail: "friend@example.com",
            })
        ).rejects.toThrow(/CD-Key/i);

        await expect(
            emailService.sendOrderCdKeyEmail({
                id: "ord-multi-gift",
                userId: mockUser.id,
                userName: mockUser.name,
                userEmail: mockUser.email,
                gameIds: [gameA.id, gameB.id],
                items: [
                    { gameId: gameA.id, title: gameA.title, price: gameA.price, cdKey: "KEY-A" },
                    { gameId: gameB.id, title: gameB.title, price: gameB.price, cdKey: "KEY-B" },
                ],
                subtotal: gameA.price + gameB.price,
                discount: 0,
                fee: 0,
                totalAmount: gameA.price + gameB.price,
                paymentMethod: "visa",
                status: "completed",
                createdAt: new Date().toISOString(),
                isGift: true,
                recipientEmail: "friend@example.com",
            })
        ).rejects.toThrow(/một game/i);

        vi.stubGlobal(
            "fetch",
            vi.fn().mockResolvedValue({
                ok: false,
                status: 500,
            })
        );

        const failedEmailOrder = await orderService.processOrder({
            userId: mockUser.id,
            userEmail: mockUser.email,
            userName: mockUser.name,
            items: [{ gameId: gameD.id, title: gameD.title, price: gameD.price }],
            subtotal: gameD.originalPrice,
            discount: 50000,
            fee: 0,
            totalAmount: gameD.price,
            paymentMethod: "visa",
            isGift: true,
            recipientEmail: "friend@example.com",
            checkoutSessionId: "fail-mail-sess-1",
        });

        expect(failedEmailOrder.emailDeliveryStatus).toBe("failed");
        expect(emailService.getSentEmailByOrderId(failedEmailOrder.id)).toBeNull();
    });
});

import { useEffect, useState } from "react";
import { reviewService } from "../services/reviewService";

const ownedCache = new Map<string, string[]>();
const inflightRequests = new Map<string, Promise<string[]>>();
const listeners = new Set<() => void>();
let globalListenersAttached = false;

function notifyListeners() {
    listeners.forEach((listener) => listener());
}

function attachGlobalListeners() {
    if (globalListenersAttached || typeof window === "undefined") return;
    globalListenersAttached = true;

    const handleRefresh = () => {
        const userIds = Array.from(ownedCache.keys());
        ownedCache.clear();
        inflightRequests.clear();
        userIds.forEach((uid) => {
            void fetchOwnedGames(uid, true);
        });
        notifyListeners();
    };

    window.addEventListener("ata-notifications-updated", handleRefresh);
    window.addEventListener("storage", (event) => {
        if (event.key === "ata_orders") {
            handleRefresh();
        }
    });
}

async function fetchOwnedGames(userId: string, force = false): Promise<string[]> {
    if (!userId) return [];
    if (!force && ownedCache.has(userId)) {
        return ownedCache.get(userId) ?? [];
    }
    const existing = inflightRequests.get(userId);
    if (existing) {
        return existing;
    }

    const request = reviewService
        .getPurchasedGameIds(userId)
        .then((ids) => {
            ownedCache.set(userId, ids);
            inflightRequests.delete(userId);
            notifyListeners();
            return ids;
        })
        .catch(() => {
            inflightRequests.delete(userId);
            return ownedCache.get(userId) ?? [];
        });

    inflightRequests.set(userId, request);
    return request;
}

export function useOwnedGames(userId?: string): Set<string> {
    const [ownedIds, setOwnedIds] = useState<string[]>(() =>
        userId ? ownedCache.get(userId) ?? [] : []
    );

    const [prevUserId, setPrevUserId] = useState(userId);
    if (prevUserId !== userId) {
        setPrevUserId(userId);
        setOwnedIds(userId ? ownedCache.get(userId) ?? [] : []);
    }

    useEffect(() => {
        attachGlobalListeners();
        if (!userId) return;

        let isMounted = true;
        const sync = () => {
            if (isMounted) {
                setOwnedIds(ownedCache.get(userId) ?? []);
            }
        };

        listeners.add(sync);
        void fetchOwnedGames(userId).then((ids) => {
            if (isMounted) {
                setOwnedIds(ids);
            }
        });

        return () => {
            isMounted = false;
            listeners.delete(sync);
        };
    }, [userId]);

    return new Set(ownedIds);
}

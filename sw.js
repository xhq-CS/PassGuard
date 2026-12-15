const CACHE_NAME = "passguard-v1";

const ASSETS = [
    "./",
    "./index.html",
    "./style.css",
    "./script.js",
    "./manifest.json",

    "./assets/vendor/bootstrap.min.css",
    "./assets/vendor/bootstrap.bundle.min.js",

    "./assets/images/weak-vs-strong.png",
    "./assets/images/passphrase.png",
    "./assets/images/password-reuse.png",
    "./assets/images/mfa-diagram.png",
    "./assets/images/bitwarden-logo.png",
    "./assets/images/proton-pass-logo.png",

    "./assets/icons/logo-transparent.png",
    "./assets/icons/hero-logo.png",
    "./assets/icons/icon-192.png",
    "./assets/icons/icon-512.png",

    "./assets/video/tutorial.mp4"
];

const AUDIO_FILES = [
    "./assets/audio/instructions.mp3",
    "./assets/audio/instructions.m4a",
    "./assets/audio/instructions.wav"
];


// Install service worker and save files
self.addEventListener("install", event => {
    event.waitUntil(
        (async () => {
            const cache = await caches.open(CACHE_NAME);

            await cache.addAll(ASSETS);

            // Cache whichever audio formats exist
            const results = await Promise.allSettled(
                AUDIO_FILES.map(file => cache.add(file))
            );

            if (!results.some(result =>
                result.status === "fulfilled")) {
                throw new Error("Audio file could not be cached.");
            }

            await self.skipWaiting();
        })()
    );
});


// Remove outdated PassGuard caches
self.addEventListener("activate", event => {
    event.waitUntil(
        (async () => {
            const keys = await caches.keys();

            await Promise.all(
                keys
                    .filter(key =>
                        key.startsWith("passguard-") &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))
            );

            await self.clients.claim();
        })()
    );
});


// Support offline audio and video playback
async function handleMediaRange(request, response) {
    const range = request.headers.get("range");
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);

    if (!match || (!match[1] && !match[2])) {
        return fetch(request);
    }

    const blob = await response.blob();
    const size = blob.size;

    let start;
    let end;

    if (match[1]) {
        start = Number(match[1]);
        end = match[2] ? Number(match[2]) : size - 1;
    } else {
        start = Math.max(size - Number(match[2]), 0);
        end = size - 1;
    }

    end = Math.min(end, size - 1);

    if (start >= size || start > end) {
        return new Response(null, {
            status: 416,
            headers: {
                "Content-Range": `bytes */${size}`
            }
        });
    }

    const chunk = blob.slice(start, end + 1);

    return new Response(chunk, {
        status: 206,
        statusText: "Partial Content",
        headers: {
            "Content-Type":
                response.headers.get("Content-Type") ||
                "application/octet-stream",
            "Content-Range": `bytes ${start}-${end}/${size}`,
            "Content-Length": String(chunk.size),
            "Accept-Ranges": "bytes"
        }
    });
}


// Serve saved files when offline
self.addEventListener("fetch", event => {
    const request = event.request;

    if (
        request.method !== "GET" ||
        !request.url.startsWith(self.registration.scope)
    ) {
        return;
    }

    event.respondWith(
        (async () => {
            const cache = await caches.open(CACHE_NAME);
            const cachedResponse = await cache.match(request.url);

            if (cachedResponse) {

                if (request.headers.has("range")) {
                    return handleMediaRange(
                        request,
                        cachedResponse
                    );
                }

                return cachedResponse;
            }

            try {
                return await fetch(request);
            } catch {
                if (request.mode === "navigate") {
                    return await cache.match("./index.html");
                }

                return new Response("Unavailable offline", {
                    status: 503
                });
            }
        })()
    );
});
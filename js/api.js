// ==========================================
// DEALER COMMENTS LIVE SYNC SYSTEM (FALLBACK & CACHE)
// ==========================================
window._dealerCommentsCache = window._dealerCommentsCache || {};
const DEALER_GAS_URL = "https://script.google.com/macros/s/AKfycbw_HtJl9dqW4J4OnjMZkDTM98nKmuvcwfnh7vnoBKWJGdlB2afWqKRi2nn19AgVkm1t8A/exec";

// ⚡ LIVE DEALER PRODUCT CATALOG SYNC (Resolves all 1,172+ images & DealerPrices automatically)
let _lastCatalogSyncTime = 0;
let _catalogSyncPromise = null;

function enrichAllOrdersInMemory() {
    if (!window.appData || !Array.isArray(window.appData.rawArray)) return false;
    let changed = false;
    window.appData.rawArray.forEach(o => {
        if (!o || !Array.isArray(o.items)) return;
        o.items.forEach(it => {
            if (typeof resolveProductDetails === 'function') {
                const res = resolveProductDetails(it);
                if (res.name && res.name !== it.name) { it.name = res.name; changed = true; }
                if (res.unitPrice > 0 && (!it.unitPrice || it.unitPrice <= 0)) { it.unitPrice = res.unitPrice; changed = true; }
                if (res.totalValue > 0 && (!it.totalValue || it.totalValue <= 0)) { it.totalValue = res.totalValue; changed = true; }
                if (res.image && !it.image) { it.image = res.image; changed = true; }
                if (res.brand && (!it.brand || it.brand === 'Unknown')) { it.brand = res.brand; changed = true; }
            }
        });
    });
    return changed;
}

function syncLiveCatalogFromDealer(force = false) {
    const now = Date.now();
    if (!force && _catalogSyncPromise) return _catalogSyncPromise;
    if (!force && _lastCatalogSyncTime > 0 && (now - _lastCatalogSyncTime) < 180000) {
        return Promise.resolve(window.LIVE_PRODUCT_INDEX);
    }

    _catalogSyncPromise = fetch(DEALER_GAS_URL + '?t=' + now, {
        method: 'POST',
        body: JSON.stringify({ action: 'getProducts' })
    })
    .then(r => r.json())
    .then(res => {
        const list = (res && res.success && Array.isArray(res.data)) ? res.data : (Array.isArray(res) ? res : null);
        if (list && list.length > 0) {
            _lastCatalogSyncTime = Date.now();
            try {
                localStorage.setItem('ym_live_products_v1', JSON.stringify({ data: list, timestamp: _lastCatalogSyncTime }));
            } catch (_) {}
            if (typeof buildLiveCatalogIndex === 'function') {
                buildLiveCatalogIndex(list);
            }
            const changed = enrichAllOrdersInMemory();
            if (changed) {
                if (typeof applyDateFilter === 'function') applyDateFilter();
                const modal = document.getElementById('detailModal');
                if (modal && !modal.classList.contains('hidden') && currentActiveOrder && typeof openOrderModal === 'function') {
                    openOrderModal(currentActiveOrder.orderId);
                }
            }
        }
        return window.LIVE_PRODUCT_INDEX;
    })
    .catch(err => {
        console.warn('Live dealer catalog sync notice:', err);
        return window.LIVE_PRODUCT_INDEX;
    })
    .finally(() => {
        _catalogSyncPromise = null;
    });

    return _catalogSyncPromise;
}

async function fetchMissingDealerComment(order) {
    if (!order || !order.orderId) return "";
    if (window._dealerCommentsCache[order.orderId]) {
        return window._dealerCommentsCache[order.orderId];
    }
    if (!order.phone) return "";

    try {
        const res = await fetch(DEALER_GAS_URL, {
            method: 'POST',
            body: JSON.stringify({ action: 'getDealerOrders', phone: String(order.phone).trim() })
        });
        const json = await res.json();
        if (json && json.success && Array.isArray(json.data)) {
            window._orderScreenshotsCache = window._orderScreenshotsCache || {};
            json.data.forEach(dOrder => {
                if (dOrder && dOrder.orderId) {
                    if (dOrder.items) {
                        const m = String(dOrder.items).match(/(?:DEALER NOTE|DEALER COMMENT|REMARK|NOTE):\s*([\s\S]*)/i);
                        if (m) {
                            const clean = m[1].split(/\s*\|\s*(?:🎁|ℹ️|🎯|🔥|Bulk|UPI|Daily|COD|Cash)/)[0].trim();
                            window._dealerCommentsCache[dOrder.orderId] = clean;
                        }
                    }
                    const sUrl = dOrder.PaymentScreenshot || dOrder.screenshotUrl || (dOrder.POD && dOrder.POD.includes('http') ? dOrder.POD : '');
                    if (sUrl && sUrl.includes('http')) {
                        window._orderScreenshotsCache[dOrder.orderId] = sUrl;
                        if (window.appData && window.appData.orders && window.appData.orders[dOrder.orderId]) {
                            window.appData.orders[dOrder.orderId].screenshotUrl = sUrl;
                        }
                    }
                }
            });
        }
    } catch (e) {
        console.warn("Dealer comment live sync notice:", e);
    }
    return window._dealerCommentsCache[order.orderId] || "";
}

﻿﻿﻿// js/api.js

// --- MASTER KEY BYPASS SYSTEM ---
// --- MASTER KEY BYPASS SYSTEM (NO HEADERS) ---
async function gasRequest(payloadObj, retries = 2) {
    let lastError = null;
    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            const controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
            const timeoutId = controller ? setTimeout(() => controller.abort(), 45000) : null;
            
            const fetchOptions = {
                method: 'POST',
                // Yahan se humne 'headers' puri tarah hata diye hain taaki browser isey 'text/plain' manega aur CORS block nahi karega.
                body: JSON.stringify(payloadObj)
            };
            if (controller) fetchOptions.signal = controller.signal;

            const bustUrl = API_URL + (API_URL.includes('?') ? '&' : '?') + 't=' + Date.now();
            fetchOptions.cache = 'no-store';
            const res = await fetch(bustUrl, fetchOptions);
            if (timeoutId) clearTimeout(timeoutId);
            
            const textResponse = await res.text();
            
            try {
                return JSON.parse(textResponse);
            } catch (parseErr) {
                console.error("Backend sent HTML instead of JSON:", textResponse);
                throw new Error("System Error: Google script failed to return JSON.");
            }
        } catch (networkErr) {
            lastError = networkErr;
            console.warn(`gasRequest attempt ${attempt + 1}/${retries + 1} notice:`, networkErr.message || networkErr);
            if (attempt < retries) {
                // Short wait before retry (1.5s, 3s) to overcome mobile network/DNS blips
                await new Promise(r => setTimeout(r, (attempt + 1) * 1500));
            }
        }
    }
    throw new Error("Failed to fetch: Check internet or Google Apps Script URL.");
}

window._isFetchingOrders = false;
async function fetchOrders(isSilent = false) {
    if (isSilent && window._isFetchingOrders) {
        return; // Prevent overlapping 1.5MB requests from piling up on TV
    }
    window._isFetchingOrders = true;
    const grid = document.getElementById('orderGrid');
    
    // Instant cache hydration on initial boot: never let staff see blank screen or wait 20s
    if (grid && !isSilent && (!window.appData.rawArray || window.appData.rawArray.length === 0)) {
        try {
            const cachedRaw = localStorage.getItem('ym_orders_cache_v1');
            if (cachedRaw) {
                const cachedParsed = JSON.parse(cachedRaw);
                if (cachedParsed && Array.isArray(cachedParsed.data) && cachedParsed.data.length > 0) {
                    console.log("⚡ [CACHE] Pre-loading " + cachedParsed.data.length + " orders from local storage for 0ms boot");
                    window.appData.rawArray = cachedParsed.data;
                    enrichAllOrdersInMemory();
                    cachedParsed.data.forEach(o => { if (o && o.orderId) window.appData.orders[o.orderId] = o; });
                    if (cachedParsed.settings) window.appSettings = cachedParsed.settings;
                    if (typeof applyDateFilter === 'function') applyDateFilter();
                }
            }
        } catch(cErr) {
            console.warn("Local storage cache load notice:", cErr);
        }

        if (!window.appData.rawArray || window.appData.rawArray.length === 0) {
            grid.innerHTML = `<div class="col-span-full py-20 text-center" id="empty-state"><div class="inline-block animate-spin w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full mb-4"></div><p class="text-indigo-400 font-bold tracking-widest uppercase text-sm">Syncing with Mainframe...</p></div>`;
        }
    }
    
    // Sync live 1,172+ dealer catalog in background (resolves any missing new product photos/prices)
    syncLiveCatalogFromDealer(false);

    try {
        const response = await gasRequest({ action: 'getOrders', staffName: currentUserName });
        
        if (response.status === 'success') {
            // Remove any previous sync error banner immediately upon success
            const prevErrorBanner = document.getElementById('system-sync-error');
            if (prevErrorBanner) prevErrorBanner.remove();

            if (response.settings) window.appSettings = response.settings;
            if (response.backendEarnings !== undefined && response.backendEarnings > 0) {
                let bBadge = document.getElementById('backendEarningsBadge');
                if (bBadge) {
                    bBadge.innerText = `💰 Earned Today: ₹${response.backendEarnings}`;
                    bBadge.classList.remove('hidden');
                }
            }

            let incoming = response.data || [];

            // ==========================================
            // OFFICE TV ALARM & NEW ORDER DETECTION
            // ==========================================
            if (window.knownOrderIds && window.isInitialOrdersLoaded) {
                const brandNewOrders = incoming.filter(o => o && o.orderId && !window.knownOrderIds.has(String(o.orderId)));
                if (brandNewOrders.length > 0) {
                    console.log("🚨 [ORDER ALARM] brand new order(s) detected:", brandNewOrders);
                    window.recentNewOrderIds = window.recentNewOrderIds || new Set();
                    brandNewOrders.forEach(o => {
                        window.knownOrderIds.add(String(o.orderId));
                        window.recentNewOrderIds.add(String(o.orderId));
                    });
                    
                    // Alarm strictly only triggers in TV mode
                    if (typeof isTvModeActive === 'function' && isTvModeActive()) {
                        if (typeof playNewOrderAlarm === 'function') {
                            playNewOrderAlarm(6);
                        }
                    }
                    if (typeof showNewOrderAlertBanner === 'function') {
                        showNewOrderAlertBanner(brandNewOrders);
                    }
                    if (typeof renderTvDisplayScreen === 'function') {
                        renderTvDisplayScreen();
                    } else if (typeof renderTvKdsBoard === 'function') {
                        renderTvKdsBoard();
                    }
                }
            } else {
                window.knownOrderIds = new Set(incoming.filter(o => o && o.orderId).map(o => String(o.orderId)));
                window.isInitialOrdersLoaded = true;

                // On first load, check if any fresh Stage 0 orders arrived TODAY within last 15 minutes
                try {
                    const nowTime = Date.now();
                    const freshRecentOrders = incoming.filter(o => {
                        if (!o || !o.orderId) return false;
                        if (Number(o.completedStages || 0) !== 0) return false;
                        const b = (typeof getOrderRelativeDateBadge === 'function') ? getOrderRelativeDateBadge(o.date) : { isToday: false };
                        if (!b.isToday) return false;
                        const d = (typeof parseCustomDate === 'function') ? parseCustomDate(o.date) : new Date(o.date || 0);
                        return (nowTime - d.getTime()) < 45 * 60 * 1000;
                    });

                    if (freshRecentOrders.length > 0) {
                        window.recentNewOrderIds = window.recentNewOrderIds || new Set();
                        freshRecentOrders.forEach(o => window.recentNewOrderIds.add(String(o.orderId)));
                        if (typeof isTvModeActive === 'function' && isTvModeActive()) {
                            if (typeof playNewOrderAlarm === 'function') {
                                playNewOrderAlarm(6);
                            }
                            if (typeof showNewOrderAlertBanner === 'function') {
                                showNewOrderAlertBanner(freshRecentOrders);
                            }
                        }
                    }
                } catch(e) {
                    console.warn("Initial load recent orders check notice:", e);
                }
            }
            
                        // Extract Dealer Comments from items, remarks, or cache
            incoming.forEach(o => {
                let c = "";
                (o.items || []).forEach(it => {
                    let n = (it.name || it.productName || "").trim();
                    let m = n.match(/(?:DEALER NOTE|DEALER COMMENT|REMARK|NOTE):\s*([\s\S]*)/i);
                    if (m) {
                        c = m[1] ? m[1].split(/\s*\|\s*(?:🎁|ℹ️|🎯|🔥|Bulk|UPI|Daily|COD|Cash)/)[0].trim() : n;
                    }
                });
                if (c) {
                    o.dealerComment = c;
                    window._dealerCommentsCache[o.orderId] = c;
                } else if (window._dealerCommentsCache[o.orderId]) {
                    o.dealerComment = window._dealerCommentsCache[o.orderId];
                } else if (o.remarks && String(o.remarks).trim()) {
                    o.dealerComment = String(o.remarks).trim();
                    window._dealerCommentsCache[o.orderId] = o.dealerComment;
                }
            });

            // Auto-enrich product names, unit prices, and images from live + static catalog
            incoming.forEach(o => {
                if (Array.isArray(o.items)) {
                    o.items.forEach(it => {
                        if (typeof resolveProductDetails === 'function') {
                            const res = resolveProductDetails(it);
                            it.name = res.name;
                            it.unitPrice = res.unitPrice;
                            it.totalValue = res.totalValue;
                            if (res.image && !it.image) it.image = res.image;
                            if (res.brand && (!it.brand || it.brand === 'Unknown')) it.brand = res.brand;
                        }
                    });
                }
            });

            // CRITICAL SAFEGUARD: Do not let a stale read replica revert a stage
            // that was already submitted and marked completed in this active session
            incoming.forEach(o => {
                let existing = window.appData.orders[o.orderId];
                if (existing) {
                    if ((existing.completedStages || 0) > (o.completedStages || 0)) {
                        o.completedStages = existing.completedStages;
                    }
                    if (existing.stageUrls && Array.isArray(existing.stageUrls)) {
                        if (!o.stageUrls) o.stageUrls = Array(9).fill("");
                        for (let s = 0; s < 9; s++) {
                            if (existing.stageUrls[s] && !o.stageUrls[s]) {
                                o.stageUrls[s] = existing.stageUrls[s];
                            }
                        }
                    }
                }
                window.appData.orders[o.orderId] = o;
                if (currentActiveOrder && currentActiveOrder.orderId === o.orderId) {
                    currentActiveOrder = o;
                }
            });

            window.appData.rawArray = incoming;

            // Save dataset snapshot to localStorage so next boot is 0ms instant
            try {
                localStorage.setItem('ym_orders_cache_v1', JSON.stringify({
                    data: incoming.slice(0, 120),
                    settings: response.settings || window.appSettings || {},
                    timestamp: Date.now()
                }));
            } catch(cacheSaveErr) {
                console.warn("Storage quota notice:", cacheSaveErr);
            }

            // Background prefetch missing dealer comments for active/recent orders
            try {
                const activeNeedingComments = incoming.filter(o => 
                    !o.dealerComment && 
                    o.phone && 
                    (o.completedStages < 9 || (typeof getOrderRelativeDateBadge === 'function' && getOrderRelativeDateBadge(o.date).isToday)) && 
                    window._dealerCommentsCache[o.orderId] === undefined
                );
                const phonesToQuery = [...new Set(activeNeedingComments.map(o => String(o.phone).trim()))];
                // Paced sequential fetch of max 3 active orders so mobile connections aren't congested
                (async () => {
                    for (const phone of phonesToQuery.slice(0, 3)) {
                        await fetchMissingDealerComment({ orderId: '__batch__', phone: phone }).catch(() => {});
                        await new Promise(r => setTimeout(r, 800));
                    }
                    let updatedAny = false;
                    incoming.forEach(ord => {
                        if (!ord.dealerComment && window._dealerCommentsCache[ord.orderId]) {
                            ord.dealerComment = window._dealerCommentsCache[ord.orderId];
                            updatedAny = true;
                        }
                    });
                    if (updatedAny) {
                        if (typeof applyDateFilter === 'function') applyDateFilter();
                        if (typeof isTvModeActive === 'function' && isTvModeActive() && typeof renderTvDisplayScreen === 'function') {
                            renderTvDisplayScreen();
                        }
                    }
                    if (currentActiveOrder && window._dealerCommentsCache[currentActiveOrder.orderId]) {
                        currentActiveOrder.dealerComment = window._dealerCommentsCache[currentActiveOrder.orderId];
                        const box = document.getElementById('modalDealerCommentBox');
                        const txt = document.getElementById('modalDealerCommentText');
                        if (box && txt) {
                            txt.innerText = `"${currentActiveOrder.dealerComment}"`;
                            box.classList.remove('hidden');
                        }
                    }
                })().catch(() => {});
            } catch(commentPrefetchErr) {
                console.warn("Dealer comments prefetch notice:", commentPrefetchErr);
            }
            
            try { 
                applyDateFilter(); 
            } catch(uiError) { 
                console.warn("UI Filter Notice:", uiError.message); 
            }

            if (typeof isTvModeActive === 'function' && isTvModeActive()) {
                if (typeof renderTvDisplayScreen === 'function') {
                    renderTvDisplayScreen();
                } else if (typeof renderTvKdsBoard === 'function') {
                    renderTvKdsBoard();
                }
            }
        } else {
            throw new Error(response.message || "Sync Failed.");
        }
    } catch (err) { 
        console.error(err); 
        if (!isSilent && grid) {
            // Only overwrite full grid if no orders exist yet; otherwise keep existing cards visible
            if (!window.appData.rawArray || window.appData.rawArray.length === 0) {
                grid.innerHTML = `<div id="system-sync-error" class="col-span-full py-10 bg-red-900/10 border border-red-500/30 rounded-2xl text-center mx-2 mt-8 shadow-lg"><div class="text-3xl mb-3 animate-bounce">⚠️</div><p class="text-red-400 font-black tracking-widest uppercase text-sm mb-2">System Sync Failed</p><p class="text-white text-xs mb-6 font-mono px-4 text-wrap-custom">${err.message}</p><button onclick="fetchOrders(false)" class="bg-red-600 hover:bg-red-500 text-white px-5 py-2.5 rounded-lg font-black text-xs uppercase tracking-widest transition-all">Retry Connection</button></div>`;
            } else {
                if (typeof showNotification === 'function') {
                    showNotification("Sync Notice", "Network slow: Reconnecting in background...", "warning");
                }
            }
        }
    } finally {
        window._isFetchingOrders = false;
    }
}

async function executeUnblock(orderId) {
    if (!confirm("Warning: You are bypassing the system Credit Lock for this dealer. Proceed?")) return;
    try {
        let data = await gasRequest({ action: 'unblockOrder', orderId: orderId });
        if (data.status === 'success') { 
            showNotification("OVERRIDE SUCCESS", "Order Unlocked."); 
            fetchOrders(true); 
        } else { 
            alert("Failed to unblock order."); 
        }
    } catch(e) { 
        alert("Network error."); 
    }
}

async function submitStage(stageNum) {
    const btn = document.getElementById(`submitBtn_${stageNum}`); 
    const statusLabel = document.getElementById(`status_${stageNum}`);
    
    // Safety check for currentActiveOrder
    if (!currentActiveOrder) {
        alert("System Error: No active order found to process.");
        return;
    }

    // Safety lock: prevent duplicate click while submission is transmitting
    if (btn && btn.disabled) {
        console.warn("Stage submission already in progress.");
        return;
    }

    let isCod = currentActiveOrder.paymentMode && currentActiveOrder.paymentMode.toUpperCase().includes('COD');

    let payload = { 
        action: 'updateStage', 
        orderId: currentActiveOrder.orderId, 
        stage: stageNum, 
        files: [], 
        isNoResponse: false, 
        isWhatsAppOnly: false, 
        partialStock: null, 
        staffName: currentUserName 
    };
    const noRespCheckbox = document.getElementById(`noResponse_${stageNum}`);
    if (noRespCheckbox && noRespCheckbox.checked) payload.isNoResponse = true; 
    
    if (stageNum === 6) { 
        let runnerVal = document.getElementById('runnerSelect')?.value;
        let transportVal = document.getElementById('transportSelect')?.value;
        
        let runner = runnerVal === "Others" ? document.getElementById('runnerOther')?.value : runnerVal;
        let transport = transportVal === "Others" ? document.getElementById('transportOther')?.value : transportVal;
        let dealerPerson = document.getElementById('dealerPersonName')?.value;
        if (dealerPerson && dealerPerson.trim()) runner = runner + ' - ' + dealerPerson.trim();
        
        if (!runner || !transport) { 
            alert("Accountability requires data!"); 
            if (btn) { btn.disabled = false; btn.innerText = "Allocate Logistics & Proceed"; } 
            return; 
        }
        payload.actionText = `Runner: ${runner} | Transport: ${transport}`;
    }
    
    if (stageNum === 8) {
        let collector = document.getElementById('stage8CollectorName')?.value;
        let isDealerBoxVisible = document.getElementById('stage8DealerBox') && !document.getElementById('stage8DealerBox').classList.contains('hidden');
        if (isDealerBoxVisible && collector && collector.trim()) {
            payload.staffName = `Dealer Self-Pickup: ${collector.trim()}`;
            payload.actionText = `🏢 Dealer Self-Pickup: ${collector.trim()} (Office Counter Handover)`;
            payload.comment = `🏢 Dealer Self-Pickup: ${collector.trim()} (Office Counter Handover)`;
        }
    }
    
    let fileRequired = !(payload.isNoResponse || stageNum === 9 || stageNum === 6 || stageNum === 2 || (stageNum === 7 && !isCod));
    if (fileRequired && queuedFiles.length === 0) { 
        alert(stageNum === 7 && isCod ? "For COD Orders, Call Recording is MANDATORY." : "A file proof (Screenshot/Photo) is mandatory."); 
        return; 
    }
    if (!fileRequired && queuedFiles.length === 0 && (stageNum === 2 || stageNum === 7)) payload.isWhatsAppOnly = true; 

    // Wrap entire execution in try/catch to ensure button state is always safely restored
    try {
        if (btn) { 
            btn.innerHTML = `<svg class="animate-spin inline-block w-5 h-5 mr-2 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> UPLOADING & SUBMITTING...`;
            btn.disabled = true; 
            btn.classList.add('opacity-70', 'cursor-not-allowed');
        }

        if (statusLabel) { 
            statusLabel.innerText = "⏳ Processing Proof Photos..."; 
            statusLabel.className = "text-[10px] font-black tracking-widest mt-3 text-indigo-400 block animate-pulse text-center uppercase"; 
            statusLabel.classList.remove('hidden'); 
        }

        // Convert files in parallel with pre-compressed in-memory objects
        if (queuedFiles.length > 0) {
            const convertFile = async (f) => {
                if (f && f.base64 && f.base64.length > 50) {
                    return {
                        name: f.name || "proof.jpg",
                        mimeType: f.mimeType || "image/jpeg",
                        base64: f.base64
                    };
                }
                if (f.type && (f.type.startsWith('image/') || f.type.includes('png') || f.type.includes('jpeg') || f.type.includes('jpg') || f.name.match(/\.(jpe?g|png|webp|heic)$/i))) {
                    if (typeof compressImage === 'function') {
                        return await compressImage(f);
                    }
                }
                return typeof getBase64 === 'function' ? await getBase64(f) : { name: f.name || "proof.jpg", mimeType: f.type || 'image/jpeg', base64: '' };
            };
            try {
                const converted = await Promise.all(queuedFiles.map(convertFile));
                payload.files = converted.filter(f => f && f.base64 && f.base64.length > 50);
            } catch(procErr) {
                console.error("Photo processing notice:", procErr);
                alert("Photo Processing Notice: " + (procErr.message || "Please take photo again."));
                if (btn) { btn.disabled = false; btn.innerText = "Execute & Proceed"; btn.classList.remove('opacity-70', 'cursor-not-allowed'); }
                if (statusLabel) statusLabel.classList.add('hidden');
                return;
            }

            if (fileRequired && payload.files.length === 0) {
                alert("Proof photo was empty. Please capture/select again.");
                if (btn) { btn.disabled = false; btn.innerText = "Execute & Proceed"; btn.classList.remove('opacity-70', 'cursor-not-allowed'); }
                if (statusLabel) statusLabel.classList.add('hidden');
                return;
            }
        }

        if (stageNum === 9) { 
            const satisfaction = (document.getElementById('stage9Satisfaction')?.value || '').trim();
            const rating = (document.getElementById('ratingInput')?.value || '').trim();
            const feedbackComment = (document.getElementById('stage9Comment')?.value || '').trim();

            if (!satisfaction && !rating) { 
                alert("Kripya 'Satisfied' ya 'Not Satisfied' select karein!"); 
                if (btn) { btn.disabled = false; btn.innerText = "Execute & Proceed"; btn.classList.remove('opacity-70', 'cursor-not-allowed'); } 
                return; 
            }
            if (satisfaction === 'Not Satisfied' && !feedbackComment) {
                alert("Dealer Not Satisfied hai — kripya niche comment box me problem likhein!");
                if (btn) { btn.disabled = false; btn.innerText = "Execute & Proceed"; btn.classList.remove('opacity-70', 'cursor-not-allowed'); }
                return;
            }
            payload.rating = rating || (satisfaction === 'Satisfied' ? '5' : '1');
            payload.satisfaction = satisfaction || (Number(rating) >= 3 ? 'Satisfied' : 'Not Satisfied');
            if (feedbackComment) payload.comment = feedbackComment;
            payload.actionText = (payload.satisfaction === 'Satisfied' ? '😊 Satisfied' : '😞 Not Satisfied') + (feedbackComment ? ' | Comment: ' + feedbackComment : '');
        }

        if (stageNum === 3) { 
            let processed = [], short = [];
            let stockItems = (currentActiveOrder.items || []).filter(item => {
                let n = (item.name || "").trim();
                return !n.match(/(?:DEALER NOTE|DEALER COMMENT|REMARK|NOTE|Discount|APPLIED:|Rewards Unlocked|FREE ITEM|SCHEME OFFER|SCHEME PRODUCTS|NO EXTRA DISCOUNT|0% Extra Disc)/i);
            });
            if (stockItems.length === 0) stockItems = currentActiveOrder.items || [];
            
            stockItems.forEach((item, idx) => {
                let chk = document.getElementById(`chk_item_${idx}`);
                let qtyInput = document.getElementById(`qty_item_${idx}`);
                if (chk && qtyInput) {
                    let userQty = parseInt(qtyInput.value) || 0;
                    let origQty = parseInt(item.qty) || 0;
                    
                    if (chk.checked && userQty > 0) { 
                        processed.push({ name: item.name, qty: userQty }); 
                        if (userQty < origQty) short.push({ name: item.name, qty: origQty - userQty }); 
                    } else { 
                        short.push({ name: item.name, qty: origQty }); 
                    }
                }
            });
            
            if (processed.length === 0) { 
                alert("You must dispatch at least one item."); 
                if (btn) { btn.disabled = false; btn.innerText = "Execute & Proceed"; btn.classList.remove('opacity-70', 'cursor-not-allowed'); } 
                return; 
            }
            if (short.length > 0) payload.partialStock = { processedItems: processed, shortItems: short }; 
        }

        if (statusLabel) { 
            statusLabel.innerText = "⏳ Transmitting Proof & Updating Server..."; 
        }

        const data = await gasRequest(payload);
        if (data.status === 'success') { 
            if (btn) { 
                btn.innerHTML = "✓ SUCCESS"; 
                btn.classList.remove('opacity-70', 'cursor-not-allowed'); 
                btn.classList.replace('bg-indigo-600', 'bg-emerald-600');
            } 
            
            // ====================================================
            // 1. OPTIMISTIC STATE UPDATE (INSTANT ADVANCEMENT!)
            // ====================================================
            let proofUrls = (data.fileUrls && data.fileUrls.length > 0)
                ? (payload.actionText ? `${data.fileUrls.join(', ')} || ${payload.actionText}` : data.fileUrls.join(', '))
                : (payload.actionText || (payload.isWhatsAppOnly ? "[WhatsApp Communication Sent]" : "Completed"));
            let stageEntry = `${proofUrls} || TIME: ${Date.now()} || STAFF: ${currentUserName || 'Staff'}`;
            
            if (!currentActiveOrder.stageUrls) {
                currentActiveOrder.stageUrls = Array(9).fill("");
            }
            currentActiveOrder.stageUrls[stageNum - 1] = stageEntry;
            currentActiveOrder.completedStages = Math.max(currentActiveOrder.completedStages || 0, stageNum);
            
            if (stageNum === 7 && data.fileUrls && data.fileUrls.length > 0) {
                currentActiveOrder.recentFileUrls = data.fileUrls;
            }

            // Sync with global store memory immediately
            window.appData.orders[currentActiveOrder.orderId] = currentActiveOrder;
            if (Array.isArray(window.appData.rawArray)) {
                let rIdx = window.appData.rawArray.findIndex(o => o.orderId === currentActiveOrder.orderId);
                if (rIdx !== -1) {
                    window.appData.rawArray[rIdx].completedStages = currentActiveOrder.completedStages;
                    window.appData.rawArray[rIdx].stageUrls = currentActiveOrder.stageUrls;
                }
            }
            
            // Clear queued files
            queuedFiles = []; 
            
            if (data.splitOrderId) { 
                alert(`⚠️ SPLIT ORDER CREATED!\nNew ID: ${data.splitOrderId}`); 
                showNotification("SPLIT ORDER CREATED", `New ID: ${data.splitOrderId}`); 
            }
            
            // Automatically record as shared so staff never faces duplicate share prompts
            try {
                localStorage.setItem('shared_' + currentActiveOrder.orderId + '_' + stageNum, 'true');
            } catch(shareErr) {}

            showNotification("STAGE ADVANCED", `Stage ${stageNum} (${STAGE_NAMES[stageNum - 1] || 'Completed'}) completed!`);

            // ====================================================
            // 2. INSTANT MODAL RE-RENDER (Zero lag on 1st click!)
            // ====================================================
            if (typeof openModal === 'function') {
                if (stageNum === 7 && currentActiveOrder.recentFileUrls) {
                    openModal(currentActiveOrder.orderId, { triggerWhatsApp: true });
                } else {
                    openModal(currentActiveOrder.orderId); 
                }
            }
            
            // ====================================================
            // 3. BACKGROUND MAINFRAME SYNC (Non-blocking)
            // ====================================================
            fetchOrders(true).catch(bgErr => console.warn("Background order sync notice:", bgErr));
            
        } else { 
            throw new Error(data.message); 
        }
    } catch (err) {
        console.error("Submission failed:", err);
        if (statusLabel) { 
            statusLabel.innerText = "❌ " + (err.message || "Network Drop."); 
            statusLabel.className = "text-[10px] font-black mt-3 text-pink-500 block text-center uppercase"; 
        }
        if (btn) { 
            btn.innerText = "Retry Transmission"; 
            btn.classList.replace('bg-indigo-600', 'bg-pink-600'); 
            btn.classList.replace('hover:bg-indigo-500', 'hover:bg-pink-500'); 
            btn.disabled = false; 
            btn.classList.remove('opacity-70', 'cursor-not-allowed'); 
        }
    }
}
async function saveHandover() {
    let inputElem = document.getElementById('handoverNoteInput');
    if (!inputElem) return alert("System Error: Handover input box not found.");
    
    let note = inputElem.value.trim();
    if (!note) return alert("Please write a note before submitting.");
    
    let btn = document.getElementById('btnSaveHandover'); 
    if (btn) { btn.innerText = "Saving..."; btn.disabled = true; }
    
    try {
        let data = await gasRequest({ action: 'saveHandover', staffName: currentUserName, note: note });
        if (data.status === 'success') { 
            inputElem.value = ''; 
            if (typeof fetchHandoverNotes === 'function') fetchHandoverNotes(); 
        } 
        else alert("Failed to save note.");
    } catch(e) { 
        alert("Network error."); 
    }
    
    if (btn) { btn.innerText = "Submit Handover Note"; btn.disabled = false; }
}

async function fetchHandoverNotes() {
    let historyDiv = document.getElementById('handoverHistory');
    if (!historyDiv) return;

    historyDiv.innerHTML = `<div class="text-center text-slate-500 text-xs py-4">Loading notes...</div>`;
    try {
        let data = await gasRequest({ action: 'getHandover' });
        if(data.status === 'success' && data.data.length > 0) {
            historyDiv.innerHTML = data.data.map(n => `<div class="bg-[#0B1121] p-3 rounded-lg border border-slate-800"><div class="flex justify-between items-center mb-2"><span class="text-xs font-black text-indigo-400">${n.staff}</span><span class="text-[9px] text-slate-500 font-mono">${new Date(n.time).toLocaleString('en-GB')}</span></div><p class="text-sm text-slate-300 leading-relaxed">${n.note}</p></div>`).join('');
        } else { 
            historyDiv.innerHTML = `<div class="text-center text-slate-500 text-xs py-4">No recent shift notes found.</div>`; 
        }
    } catch(e) { 
        historyDiv.innerHTML = `<div class="text-center text-pink-500 text-xs py-4">Error loading notes.</div>`; 
    }
}

// ==========================================
// NEW: AI INVOICE VERIFICATION API CALL
// ==========================================
async function verifyInvoiceWithAI(orderId, base64Image) {
    try {
        const payload = {
            action: 'verifyInvoice',
            orderId: orderId,
            base64Image: base64Image
        };

        const response = await gasRequest(payload);
        return response;
    } catch (err) {
        console.error("AI Verification Failed:", err);
        throw new Error("Failed to connect to AI server. Please try again.");
    }
}



window._orderScreenshotsCache = window._orderScreenshotsCache || {};

window.fetchOrderScreenshot = async function(orderId) {
    if (window._orderScreenshotsCache && window._orderScreenshotsCache[orderId]) {
        return window._orderScreenshotsCache[orderId];
    }
    const order = (window.appData && window.appData.orders) ? window.appData.orders[orderId] : (window.currentActiveOrder && window.currentActiveOrder.orderId === orderId ? window.currentActiveOrder : null);
    if (!order) return "";
    if (order.screenshotUrl && order.screenshotUrl.includes('http')) {
        window._orderScreenshotsCache[orderId] = order.screenshotUrl;
        return order.screenshotUrl;
    }
    if (typeof fetchMissingDealerComment === 'function') {
        await fetchMissingDealerComment(order);
    }
    return (window._orderScreenshotsCache && window._orderScreenshotsCache[orderId]) || (order.screenshotUrl && order.screenshotUrl.includes('http') ? order.screenshotUrl : "");
};

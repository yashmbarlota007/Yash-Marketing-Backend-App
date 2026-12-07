﻿﻿﻿if (typeof getOrderRelativeDateBadge !== 'function') {
    window.getOrderRelativeDateBadge = function(d) {
        return {
            label: "Today",
            subText: "Today",
            badgeClass: "bg-emerald-950/80 text-emerald-300 border-emerald-500/50",
            dotColor: "bg-emerald-400",
            isToday: true,
            isYesterday: false,
            diffDays: 0
        };
    };
}
﻿﻿// js/ui.js

function renderMdoDashboard() {
    const userName = localStorage.getItem('yash_user') || "";
    const isOwner = currentUserRole.toLowerCase() === 'admin' || currentUserRole.toLowerCase() === 'owner' || userName.toLowerCase().includes('yash');
    const mdoDiv = document.getElementById('mdoCommandCenter');
    
    if (!isOwner) { 
        mdoDiv.classList.add('hidden'); 
        return; 
    }
    
    mdoDiv.classList.remove('hidden');

    let totalVolume = 0; 
    let totalCompleted = 0; 
    let slaBreaches = 0; 
    let totalOrderValue = 0;
    let shopStats = {}; 
    let skuStats = {}; 
    let staffScores = {}; 
    let cityStats = {};
    let brandStats = {}; 
    let stageStuck = Array(STAGE_NAMES.length).fill(0);
    const nowTime = new Date().getTime();

    filteredData.forEach(o => {
        totalOrderValue += (o.totalValue || 0);

        if (o.completedStages >= STAGE_NAMES.length || o.isFullyCompleted) {
            totalCompleted++;
        } else { 
            if (o.completedStages < STAGE_NAMES.length) {
                stageStuck[o.completedStages]++; 
            }
            if ((nowTime - parseCustomDate(o.date).getTime()) > (48 * 60 * 60 * 1000)) {
                slaBreaches++;
            }
        }

        if(!shopStats[o.shopName]) {
            shopStats[o.shopName] = { items: 0, value: 0, area: o.area };
        }
        shopStats[o.shopName].value += (o.totalValue || 0); 

        o.items.forEach(i => {
            let qty = parseInt(i.qty || 1); 
            let itemVal = parseFloat(i.totalValue || 0);
            
            totalVolume += qty; 
            shopStats[o.shopName].items += qty;
            
            let cleanName = i.name ? i.name.trim() : "Unknown"; 
            if(!skuStats[cleanName]) {
                skuStats[cleanName] = { qty: 0, value: 0 }; 
            }
            skuStats[cleanName].qty += qty;
            skuStats[cleanName].value += itemVal;
            
            let brandName = i.brand && i.brand.trim() !== "" ? i.brand.trim() : "Unknown";
            if(!brandStats[brandName]) {
                brandStats[brandName] = 0;
            }
            brandStats[brandName] += itemVal; 
        });

        if (o.lastUpdatedBy && o.lastUpdatedBy !== "System") {
            let staffKey = o.lastUpdatedBy;
            if(!staffScores[staffKey]) {
                staffScores[staffKey] = { orders: 0, value: 0 };
            }
            staffScores[staffKey].orders += 1;
            staffScores[staffKey].value += (o.totalValue || 0);
        }
        
        let city = (o.area && o.area !== "Unknown Area" && o.area !== "") ? o.area : "Unmapped Dealer";
        
        if(!cityStats[city]) {
            cityStats[city] = { orders: 0, value: 0 };
        }
        cityStats[city].orders += 1;
        cityStats[city].value += (o.totalValue || 0);
    });

    let sortedShops = Object.entries(shopStats).sort((a,b) => b[1].value - a[1].value);
    let sortedSKUs = Object.entries(skuStats).sort((a,b) => b[1].qty - a[1].qty).slice(0, 5); 
    let sortedStaff = Object.entries(staffScores).sort((a,b) => b[1].value - a[1].value).slice(0, 5);
    let sortedCities = Object.entries(cityStats).sort((a,b) => b[1].value - a[1].value).slice(0, 5);
    let sortedBrands = Object.entries(brandStats).sort((a,b) => b[1] - a[1]);

    let topShopVolume = sortedShops.length > 0 ? sortedShops[0][1].value : 1;
    let maxStuck = Math.max(...stageStuck);
    let frictionIndex = maxStuck > 0 ? STAGE_NAMES[stageStuck.indexOf(maxStuck)].split(' (')[0] : "Smooth Pipeline";
    
    let completionRate = filteredData.length > 0 ? (totalCompleted / filteredData.length) * 100 : 100;
    let baseScore = completionRate; 
    let penalty = (filteredData.length > 0) ? ((slaBreaches / filteredData.length) * 50) : 0; 
    let healthScore = Math.max(0, Math.min(100, Math.round(baseScore - penalty)));
    
    if (filteredData.length === 0) {
        healthScore = 0; 
    }
    
    let healthColor = healthScore >= 80 ? 'text-emerald-400' : (healthScore >= 50 ? 'text-orange-400' : 'text-pink-500');

    let mdoHtml = `
        <div class="flex justify-between items-center bg-white border border-slate-200 p-4 rounded-2xl mb-4 shadow-xs">
            <div>
                <h2 class="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-orange-500 tracking-widest uppercase">
                    🔴 LIVE WAR ROOM
                </h2>
            </div>
            <div class="text-right">
                <div class="text-3xl font-black ${healthColor} drop-shadow-[0_0_10px_currentColor]">
                    ${healthScore}%
                </div>
                <div class="text-[10px] text-slate-400 uppercase tracking-widest font-bold">
                    Pipeline Health
                </div>
            </div>
        </div>
        
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            <div class="glass-panel p-4 rounded-2xl border-t-4 border-t-indigo-500 hover-card">
                <div class="text-[10px] text-slate-400 uppercase font-black tracking-widest mb-1">
                    Total Volume & Value
                </div>
                <div class="flex items-end gap-2 mt-2">
                    <span class="text-2xl font-black text-slate-900">${totalVolume} U</span>
                    <span class="text-xs text-indigo-400 font-bold mb-1 pb-1">₹${totalOrderValue.toLocaleString()}</span>
                </div>
            </div>
            
            <div class="glass-panel p-4 rounded-2xl border-t-4 border-t-emerald-500 hover-card">
                <div class="text-[10px] text-slate-400 uppercase font-black tracking-widest mb-1">
                    Delivery Success
                </div>
                <span class="text-2xl font-black text-emerald-400 mt-2 block">
                    ${Math.round(completionRate)}%
                </span>
                <div class="text-[9px] text-slate-500 mt-1 font-semibold">
                    ${totalCompleted} out of ${filteredData.length} Delivered
                </div>
            </div>
            
            <div class="glass-panel p-4 rounded-2xl border-t-4 ${slaBreaches > 0 ? 'border-t-pink-500 bg-pink-500/5' : 'border-t-slate-700'} hover-card">
                <div class="text-[10px] ${slaBreaches > 0 ? 'text-pink-400' : 'text-slate-400'} uppercase font-black tracking-widest mb-1 flex items-center gap-2">
                    ${slaBreaches > 0 ? '<span class="animate-pulse">⚠️</span>' : '✅'} SLA Breaches
                </div>
                <span class="text-2xl font-black ${slaBreaches > 0 ? 'text-pink-600' : 'text-slate-900'} mt-2 block">
                    ${slaBreaches}
                </span>
                <div class="text-[9px] text-slate-500 mt-1 font-semibold">
                    Orders pending > 48h
                </div>
            </div>
            
            <div class="glass-panel p-4 rounded-2xl border-t-4 border-t-orange-500 hover-card">
                <div class="text-[10px] text-slate-400 uppercase font-black tracking-widest mb-1">
                    Core Bottleneck
                </div>
                <div class="text-sm font-black text-orange-400 truncate mt-2 leading-tight">
                    ${frictionIndex}
                </div>
                <div class="inline-block mt-2 bg-orange-500/10 text-orange-400 text-[10px] font-bold px-2 py-0.5 rounded">
                    ${maxStuck} Stuck Here
                </div>
            </div>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div class="glass-panel p-5 rounded-2xl lg:col-span-1">
                <h3 class="text-xs font-black text-slate-900 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <span class="text-yellow-400">🔥</span> Hot Movers
                </h3>
                <div class="space-y-3">
                    ${sortedSKUs.length > 0 ? sortedSKUs.map((sku, i) => `
                        <div class="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                            <div class="text-xs font-bold text-slate-800 truncate mb-1">
                                ${i+1}. ${sku[0]}
                            </div>
                            <div class="flex justify-between items-end">
                                <span class="text-sm font-black text-yellow-400">
                                    ${sku[1].qty} <span class="text-[9px] text-slate-500">QTY</span>
                                </span>
                                <span class="text-xs font-black text-emerald-400">
                                    ₹${sku[1].value.toLocaleString()}
                                </span>
                            </div>
                        </div>
                    `).join('') : `<p class="text-slate-500 text-sm italic">No SKU data.</p>`}
                </div>
            </div>
            
            <div class="glass-panel p-5 rounded-2xl lg:col-span-1">
                <h3 class="text-xs font-black text-slate-900 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <span class="text-amber-400">🏆</span> Leaderboard
                </h3>
                <div class="space-y-3">
                    ${sortedStaff.length > 0 ? sortedStaff.map((staff, i) => `
                        <div class="flex justify-between items-center bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                            <span class="text-xs font-bold text-slate-800">#${i+1} ${staff[0]}</span>
                            <div class="text-right">
                                <span class="block text-xs font-black text-emerald-400">₹${staff[1].value.toLocaleString()}</span>
                                <span class="block text-[9px] text-slate-500 font-bold tracking-widest">${staff[1].orders} ORDERS</span>
                            </div>
                        </div>
                    `).join('') : `<p class="text-slate-500 text-sm italic">No staff data.</p>`}
                </div>
            </div>

            <div class="glass-panel p-5 rounded-2xl lg:col-span-1">
                <h3 class="text-xs font-black text-slate-900 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <span class="text-emerald-400">👑</span> VIP Dealers
                </h3>
                <div class="space-y-3 max-h-60 overflow-y-auto hide-scrollbar pr-2">
                    ${sortedShops.length > 0 ? sortedShops.slice(0, 5).map((v, i) => `
                        <div class="relative w-full bg-slate-50 rounded-xl p-2.5 overflow-hidden border border-slate-200 group">
                            <div class="absolute top-0 left-0 h-full bg-gradient-to-r from-emerald-900/40 to-transparent" style="width: ${(v[1].value / topShopVolume) * 100}%"></div>
                            <div class="relative z-10">
                                <div class="text-xs font-bold text-slate-800 truncate group-hover:text-blue-600">
                                    ${v[0]}
                                </div>
                                <div class="text-[9px] text-slate-400 uppercase tracking-widest mb-1">
                                    📍 ${v[1].area}
                                </div>
                                <div class="text-sm font-black text-emerald-400">
                                    ₹${v[1].value.toLocaleString()}
                                </div>
                            </div>
                        </div>
                    `).join('') : `<p class="text-slate-500 text-sm italic">No dealer data.</p>`}
                </div>
            </div>
            
            <div class="glass-panel p-5 rounded-2xl lg:col-span-1">
                <h3 class="text-xs font-black text-slate-900 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <span class="text-blue-400">📍</span> Area Heatmap
                </h3>
                <div class="space-y-3">
                    ${sortedCities.length > 0 ? sortedCities.map((city, i) => `
                        <div class="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                            <div class="text-xs font-bold text-slate-800 truncate mb-1">
                                #${i+1} ${city[0]}
                            </div>
                            <div class="flex justify-between items-end">
                                <span class="text-sm font-black text-blue-400">
                                    ${city[1].orders} <span class="text-[9px] text-slate-500">ORD</span>
                                </span>
                                <span class="text-xs font-black text-emerald-400">
                                    ₹${city[1].value.toLocaleString()}
                                </span>
                            </div>
                        </div>
                    `).join('') : `<p class="text-slate-500 text-sm italic">No area data.</p>`}
                </div>
            </div>
            
            <div class="glass-panel p-5 rounded-2xl lg:col-span-1 flex flex-col">
                <h3 class="text-xs font-black text-slate-900 uppercase tracking-widest mb-4 flex justify-between items-center">
                    <span class="flex items-center gap-2">
                        <span class="text-purple-400">📊</span> Brand Matrix
                    </span>
                </h3>
                <div class="flex-1 w-full h-40 relative flex justify-center items-center">
                    <canvas id="brandPieChart"></canvas>
                </div>
            </div>
        </div>
    `;
    
    mdoDiv.innerHTML = mdoHtml;
    
    setTimeout(() => { 
        const ctx = document.getElementById('brandPieChart');
        if (ctx && typeof Chart !== 'undefined') {
            if (brandChartInstance) {
                brandChartInstance.destroy();
            }
            
            const labels = sortedBrands.filter(b => b[1] > 0).map(b => b[0]);
            const dataVals = sortedBrands.filter(b => b[1] > 0).map(b => b[1]);
            const totalMatrixValue = dataVals.reduce((a, b) => a + b, 0);
            
            if (labels.length === 0) { 
                labels.push("No Data"); 
                dataVals.push(1); 
            }

            brandChartInstance = new Chart(ctx.getContext('2d'), {
                type: 'doughnut',
                data: {
                    labels: labels,
                    datasets: [{
                        data: dataVals,
                        backgroundColor: ['#ef4444', '#ec4899', '#f59e0b', '#3b82f6', '#10b981', '#a855f7', '#06b6d4', '#64748b'],
                        borderWidth: 0, 
                        hoverOffset: 5
                    }]
                },
                options: {
                    responsive: true, 
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { 
                            position: 'bottom', 
                            labels: { color: '#94a3b8', font: { size: 10 }, boxWidth: 10 } 
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    let label = context.label || '';
                                    let val = context.raw || 0;
                                    let percent = totalMatrixValue > 0 ? Math.round((val / totalMatrixValue) * 100) : 0;
                                    return `${label}: ₹${val.toLocaleString()} (${percent}%)`;
                                }
                            },
                            backgroundColor: 'rgba(15, 23, 42, 0.9)', 
                            titleFont: { size: 11 }, 
                            bodyFont: { size: 13, weight: 'bold' },
                            padding: 10, 
                            borderColor: '#6366F1', 
                            borderWidth: 1
                        }
                    }
                }
            });
        }
    }, 100);
}

function setStageFilter(stageIndex) { 
    activeStageFilter = stageIndex; 
    renderPipeline(); 
}

function renderPipeline() {
    const grid = document.getElementById('orderGrid');
    const filterBar = document.getElementById('stageFilterBar');
    
    // Separate pending and completed orders
    let pendingOrders = filteredData.filter(o => !o.isFullyCompleted);
    let completedOrders = filteredData.filter(o => o.isFullyCompleted || o.completedStages >= STAGE_NAMES.length);
    
    let stageCounts = Array(STAGE_NAMES.length).fill(0); 
    let shopPendingCount = {};
    
    pendingOrders.forEach(o => { 
        if (o.completedStages < STAGE_NAMES.length) {
            stageCounts[o.completedStages]++; 
        }
        if (o.completedStages < 3) { 
            shopPendingCount[o.shopName] = (shopPendingCount[o.shopName] || 0) + 1; 
        }
    });

    let filterHtml = `
        <div 
            onclick="setStageFilter(null)" 
            class="snap-start cursor-pointer ${activeStageFilter === null ? 'bg-slate-900 border-slate-900 text-white shadow-md' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-xs'} flex flex-col justify-between p-3 rounded-xl border min-w-[125px] shrink-0 transition-all"
        >
            <span class="${activeStageFilter === null ? 'text-slate-300' : 'text-slate-400'} text-[10px] font-extrabold uppercase tracking-wider mb-1">Overview</span>
            <span class="${activeStageFilter === null ? 'text-white' : 'text-slate-900'} text-sm font-extrabold mb-2">All Pending</span>
            <div class="flex items-center justify-between mt-auto pt-2 border-t ${activeStageFilter === null ? 'border-slate-800' : 'border-slate-100'}">
                <span class="text-[10px] ${activeStageFilter === null ? 'text-slate-300' : 'text-slate-500'} font-bold">COUNT</span>
                <span class="${activeStageFilter === null ? 'bg-white text-slate-900' : 'bg-slate-100 text-slate-700 border border-slate-200'} px-2 py-0.5 rounded-lg text-xs font-black">${pendingOrders.length}</span>
            </div>
        </div>
        
        <!-- COMPLETED ORDERS TAB -->
        <div 
            onclick="setStageFilter('completed')" 
            class="snap-start cursor-pointer ${activeStageFilter === 'completed' ? 'bg-emerald-600 border-emerald-600 text-white shadow-md' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-xs'} flex flex-col justify-between p-3 rounded-xl border min-w-[125px] shrink-0 transition-all"
        >
            <span class="${activeStageFilter === 'completed' ? 'text-emerald-100' : 'text-slate-400'} text-[10px] font-extrabold uppercase tracking-wider mb-1">History</span>
            <span class="${activeStageFilter === 'completed' ? 'text-white' : 'text-slate-900'} text-sm font-extrabold mb-2">Completed</span>
            <div class="flex items-center justify-between mt-auto pt-2 border-t ${activeStageFilter === 'completed' ? 'border-emerald-500' : 'border-slate-100'}">
                <span class="text-[10px] ${activeStageFilter === 'completed' ? 'text-emerald-100' : 'text-slate-500'} font-bold">DONE</span>
                <span class="${activeStageFilter === 'completed' ? 'bg-white text-emerald-800' : 'bg-slate-100 text-slate-700 border border-slate-200'} px-2 py-0.5 rounded-lg text-xs font-black">${completedOrders.length}</span>
            </div>
        </div>
    `;
    
    STAGE_NAMES.forEach((name, idx) => {
        let isActive = activeStageFilter === idx; 
        let orderCount = stageCounts[idx];
        let filterName = name.split(' (')[0]; 
        
        if (idx === 6) { 
            filterName = "Delivery Comms";
        }
        
        filterHtml += `
            <div 
                onclick="setStageFilter(${idx})" 
                class="snap-start cursor-pointer ${isActive ? 'bg-blue-600 border-blue-600 text-white shadow-md' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-xs'} flex flex-col justify-between p-3 rounded-xl border min-w-[130px] shrink-0 transition-all"
            >
                <span class="${isActive ? 'text-blue-100' : 'text-slate-400'} text-[10px] font-extrabold uppercase tracking-wider mb-1 flex items-center">
                    <span class="${isActive ? 'bg-white text-blue-700' : 'bg-slate-100 text-slate-600'} w-4 h-4 rounded-full text-[10px] font-bold inline-flex items-center justify-center mr-1.5">${idx+1}</span> Step ${idx+1}
                </span>
                <span class="${isActive ? 'text-white' : 'text-slate-800'} text-xs font-extrabold mb-2 leading-tight">${filterName}</span>
                <div class="flex items-center justify-between mt-auto pt-2 border-t ${isActive ? 'border-blue-500' : 'border-slate-100'}">
                    <span class="text-[10px] ${isActive ? 'text-blue-100' : 'text-slate-500'} font-bold">STUCK</span>
                    <span class="${orderCount > 0 ? (isActive ? 'bg-white text-blue-800' : 'bg-rose-50 text-rose-700 border border-rose-200') : (isActive ? 'bg-blue-700 text-blue-100' : 'bg-slate-100 text-slate-500 border border-slate-200')} px-2 py-0.5 rounded-lg text-xs font-black">${orderCount}</span>
                </div>
            </div>
        `;
    });
    
    filterBar.innerHTML = filterHtml;

    // Display Logic Update
    let displayOrders = [];
    if (activeStageFilter === 'completed') {
        displayOrders = completedOrders;
    } else if (activeStageFilter === 9) {
        // Step 10 (Payment Collection): orders that completed Step 9 and are not yet recorded as paid in Stage 10
        displayOrders = filteredData.filter(o => Number(o.completedStages) === 9 && !localStorage.getItem('ym_stage10_paid_' + o.orderId));
    } else if (activeStageFilter !== null) {
        displayOrders = pendingOrders.filter(o => o.completedStages === activeStageFilter);
    } else {
        displayOrders = pendingOrders;
    }
    
    if (displayOrders.length === 0) { 
        grid.innerHTML = `
            <div class="col-span-full bg-white border border-slate-200 p-10 rounded-2xl text-center shadow-xs" id="empty-state">
                <div class="text-4xl mb-3">${activeStageFilter === 'completed' ? '📦' : '🍃'}</div>
                <p class="text-slate-700 text-lg font-bold">${activeStageFilter === 'completed' ? 'No completed orders found.' : 'Inbox Zero for this view.'}</p>
            </div>
        `; 
        return; 
    }

    const emptyState = document.getElementById('empty-state');
    if (emptyState) {
        emptyState.remove();
    }
    const syncError = document.getElementById('system-sync-error');
    if (syncError) {
        syncError.remove();
    }

    const userName = localStorage.getItem('yash_user') || "";
    const isOwner = currentUserRole.toLowerCase() === 'admin' || currentUserRole.toLowerCase() === 'owner' || userName.toLowerCase().includes('yash');

    const currentIds = new Set();

    displayOrders.forEach(order => {
        const cardId = `order-card-${order.orderId}`;
        currentIds.add(cardId);

        const orderStateHash = btoa(encodeURIComponent(JSON.stringify(order) + activeStageFilter));
        let existingCard = document.getElementById(cardId);

        if (existingCard && existingCard.getAttribute('data-state-hash') === orderStateHash) {
            grid.appendChild(existingCard); 
            return; 
        }

        const progress = (Math.min(order.completedStages, STAGE_NAMES.length) / STAGE_NAMES.length) * 100; 
        let isCod = order.paymentMode && order.paymentMode.toUpperCase().includes('COD');
        let nextStepName = "Fully Completed";
        
        if (order.completedStages < STAGE_NAMES.length) {
            if (order.completedStages === 6) {
                nextStepName = isCod ? "Call 2" : " 2";
            } else {
                nextStepName = STAGE_NAMES[order.completedStages].split(' (')[0];
            }
        }
        
        let orderDateObj = parseCustomDate(order.date);
        let exactDateStr = formatExactDate(order.date);
        let timeData = getTimeAgoUI(order.date);
        let dateBadge = getOrderRelativeDateBadge(order.date);
        let orderItemsCount = order.items.reduce((sum, item) => sum + parseInt(item.qty || 1), 0);
        let cardComment = getOrderDealerComment(order);
        let commentBadge = cardComment ? `<div class="mt-2.5 bg-amber-50/90 border border-amber-200 rounded-xl p-2.5 text-xs font-semibold text-amber-900 flex items-start gap-2 shadow-2xs"><span class="shrink-0 text-base leading-none">💬</span> <span class="leading-tight break-words whitespace-pre-line"><b class="text-amber-800 uppercase text-[9px] tracking-wider block mb-0.5 font-bold">Dealer Comment:</b> ${cardComment}</span></div>` : "";
        
        let isSplit = String(order.orderId).toUpperCase().includes('SPLIT');
        let splitBadge = "";
        
        if (isSplit) {
            splitBadge = `
                <span class="bg-purple-600 text-white text-[10px] px-2 py-1 rounded border border-purple-400 font-black uppercase shadow-[0_0_10px_purple] animate-pulse shrink-0">
                    ✂️ PENDING SPLIT
                </span>
            `;
        }
        
        let lockOverlay = ""; 
        let clickAction = `onclick="openModal('${order.orderId}')"`; 
        let cursorStyle = "cursor-pointer"; 
        let vipClass = order.isVIP ? "vip-corridor bg-white border-red-500" : "bg-white hover:border-blue-500 border-slate-200/90";
        
        // =========================================================
        // AGGRESSIVE HIGHLIGHT FOR SPLIT ORDERS
        // =========================================================
        if (isSplit && activeStageFilter !== 'completed') {
             vipClass = "bg-purple-50/40 border-2 border-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.15)]";
        }        
        if (order.creditLocked && !order.ceoOverride) {
            let unlockBtn = isOwner ? `
                <button 
                    onclick="event.stopPropagation(); executeUnblock('${order.orderId}')" 
                    class="mt-3 w-full bg-red-600 hover:bg-red-500 text-white text-[10px] py-1.5 rounded font-black uppercase tracking-widest transition-all"
                >🔓 CEO Override: Unblock</button>
            ` : `
                <p class="mt-2 text-[9px] text-pink-400 font-bold uppercase">Contact Yash Sir to Unblock</p>
            `;
            
            lockOverlay = `
                <div class="absolute inset-0 bg-black/80 backdrop-blur-[2px] z-20 flex flex-col items-center justify-center p-4 text-center rounded-2xl border-2 border-red-500">
                    <span class="text-3xl mb-1">🛑</span>
                    <span class="text-white font-black text-xs tracking-widest uppercase">SYSTEM LOCK</span>
                    <span class="text-red-400 font-bold text-[10px] mt-1 uppercase tracking-wider">${order.lockReason}</span>
                    ${unlockBtn}
                </div>
            `;
            clickAction = ""; 
            cursorStyle = "cursor-not-allowed"; 
            vipClass = "bg-red-900/10 border-red-500/50";
        }
        
        let vipBadge = order.isVIP ? `<span class="bg-red-500 text-white text-[9px] px-2 py-1 rounded font-black uppercase shadow-[0_0_10px_red] animate-pulse shrink-0">🔥 VIP</span>` : "";
        let slaBadge = timeData.isSLAWarning ? `<span class="text-[9px] bg-yellow-500/20 text-yellow-400 font-black border border-yellow-500 px-2 py-1 rounded animate-pulse tracking-widest shrink-0">⏳ NEAR BREACH</span>` : "";
        let tatBadge = ""; 
        
        if (orderDateObj._hasTime !== false && orderDateObj.getHours() < 18 && order.completedStages < 5 && activeStageFilter !== 'completed') { 
            let targetTime = orderDateObj.getTime() + (60 * 60 * 1000);
            tatBadge = `<span class="tat-timer bg-orange-900/30 text-orange-400 text-[10px] px-2 py-1 rounded font-black border border-orange-500/30 shrink-0 animate-pulse" data-target="${targetTime}">⏳ TAT: Calc...</span>`;
        }
        
        let logInfo = "";
        if (order.completedStages >= 5 || (order.stageUrls && order.stageUrls[5])) {
            let runnerName = "";
            let transportName = "";
            let handoverUrl = "";
            if (order.stageUrls && order.stageUrls[5]) {
                let text = String(order.stageUrls[5]);
                let mR = text.match(/Runner:\s*([^||\n]+)/i);
                if (mR) runnerName = mR[1].trim();
                let mT = text.match(/Transport:\s*([^||\n]+)/i);
                if (mT) transportName = mT[1].trim();
                let mU = text.match(/https:\/\/drive\.google\.com[^\s,|]+/i);
                if (mU) handoverUrl = mU[0].trim();
            }
            if (!handoverUrl && order.stageUrls && order.stageUrls[7]) {
                let mU8 = String(order.stageUrls[7]).match(/https:\/\/drive\.google\.com[^\s,|]+/i);
                if (mU8) handoverUrl = mU8[0].trim();
            }
            if (runnerName) {
                let isSelf = runnerName.toLowerCase().includes("dealer") || runnerName.toLowerCase().includes("pickup");
                let badgeBg = isSelf ? "bg-emerald-50 border-emerald-200 text-emerald-900" : "bg-purple-50 border-purple-200 text-purple-900";
                let icon = isSelf ? "🏢" : "🚪";
                let title = isSelf ? "Dealer Self-Pickup:" : "Office Se Bahar Le Gaya:";
                let photoBtn = handoverUrl ? `<a href="${handoverUrl}" target="_blank" onclick="event.stopPropagation()" class="px-2 py-0.5 bg-white border border-slate-300 rounded text-[9px] font-black text-blue-700 hover:bg-blue-100 flex items-center gap-1 shadow-2xs shrink-0">📸 Proof Photo</a>` : "";
                logInfo = `
                    <div class="mt-2.5 p-2 rounded-xl border ${badgeBg} flex items-center justify-between gap-1.5 text-xs">
                        <div class="flex items-center gap-1.5 min-w-0">
                            <span class="text-sm shrink-0">${icon}</span>
                            <div class="truncate">
                                <span class="text-[9px] uppercase font-extrabold text-slate-500 block leading-none mb-0.5">${title}</span>
                                <span class="font-black text-slate-900">${runnerName}</span>
                                ${transportName ? `<span class="text-[10px] font-bold text-slate-600 ml-1">(${transportName})</span>` : ''}
                            </div>
                        </div>
                        ${photoBtn}
                    </div>
                `;
            }
        }
        const fullCardHtml = `
            <div id="${cardId}" data-state-hash="${orderStateHash}" ${clickAction} class="${vipClass} rounded-2xl p-4 shadow-xs hover:shadow-lg hover:border-blue-500 hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between relative overflow-hidden group hover-card ${cursorStyle} border ${activeStageFilter === 'completed' ? 'border-emerald-200 bg-emerald-50/20' : ''}">
                ${lockOverlay}
                <div class="mb-3 relative z-10">
                    <div class="flex justify-between items-start mb-1">
                        <h3 class="font-mono font-bold text-xs text-slate-500 uppercase tracking-wider">${order.orderId}</h3>
                        <div class="flex gap-1">${vipBadge}${splitBadge}</div>
                    </div>
                    <h4 class="text-base font-extrabold text-slate-900 group-hover:text-blue-600 transition leading-snug mb-2">${order.shopName}</h4>
                    ${commentBadge}
                    <div class="flex gap-1.5 items-center flex-wrap mb-3 mt-2">
                        <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${dateBadge.badgeClass}">
                            <span class="w-1.5 h-1.5 rounded-full ${dateBadge.dotColor}"></span>
                            ${dateBadge.label}
                        </span>
                        <span class="bg-slate-100 text-[10px] px-2 py-0.5 rounded text-slate-600 font-mono tracking-wider border border-slate-200">${exactDateStr}</span>
                        <span class="bg-slate-100 ${activeStageFilter === 'completed' ? 'text-emerald-700' : timeData.color} text-[10px] px-2 py-0.5 rounded font-bold tracking-wider border border-slate-200">
                            ${activeStageFilter === 'completed' ? '✓ COMPLETED' : '🕒 ' + timeData.text}
                        </span>
                        ${tatBadge}${slaBadge}
                    </div>
                    <div class="mt-2 flex flex-wrap gap-2 items-center">
                        <span class="text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider border ${isCod ? 'bg-orange-50 text-orange-700 border-orange-200' : (order.paymentMode && order.paymentMode.toUpperCase().includes('UPI')) ? 'bg-purple-50 text-purple-800 border-purple-200 font-black' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}">${order.paymentMode || 'N/A'}</span>
                        <span class="text-sm font-black text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">₹${order.totalValue || '0'}</span>
                        <span class="text-xs font-bold text-slate-600 bg-slate-50 px-2 py-1 rounded border border-slate-200">Qty: ${orderItemsCount}</span>
                        ${(order.paymentMode && order.paymentMode.toUpperCase().includes('UPI')) ? `<button type="button" onclick="event.stopPropagation(); window.showUpiScreenshotModal('${order.orderId}')" class="text-[10px] font-black text-purple-700 bg-purple-100/70 hover:bg-purple-200 border border-purple-300 px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-2xs transition-all active:scale-95"><span>📸</span> UPI Slip</button>` : ''}
                    </div>
                </div>
                <div>
                    <div class="bg-slate-50 p-2.5 rounded-xl mb-3 border border-slate-200/80 flex justify-between items-center group-hover:border-blue-200 transition-colors">
                    ${logInfo}
                        <span class="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Next Action:</span>
                        <span class="text-xs font-extrabold ${activeStageFilter === 'completed' ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-blue-700 bg-blue-50 border-blue-200'} px-2.5 py-1 rounded-lg truncate max-w-[60%] border">${nextStepName}</span>
                    </div>
                    <div class="flex justify-between text-[10px] text-slate-500 mb-1.5 font-bold uppercase tracking-wider">
                        <span>Pipeline Progress</span><span class="${activeStageFilter === 'completed' ? 'text-emerald-600' : 'text-blue-600'} font-extrabold">${Math.min(order.completedStages, STAGE_NAMES.length)}/${STAGE_NAMES.length}</span>
                    </div>
                    <div class="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                        <div class="${activeStageFilter === 'completed' ? 'bg-emerald-500' : 'bg-blue-600'} h-2 rounded-full relative" style="width: ${progress}%"></div>
                    </div>
                    <div class="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span class="font-bold text-blue-600 flex items-center gap-1">⚡ Tap to open</span>
                        <span class="py-1 px-2.5 bg-blue-600 group-hover:bg-blue-700 text-white font-bold rounded-lg shadow-2xs transition">Action Required ➔</span>
                    </div>
                </div>
            </div>
        `;

        if (existingCard) { existingCard.outerHTML = fullCardHtml; }
        else { grid.insertAdjacentHTML('beforeend', fullCardHtml); }
    });

    Array.from(grid.children).forEach(child => {
        if (child.id && child.id.startsWith('order-card-') && !currentIds.has(child.id)) {
            child.remove();
        }
    });
}

function openModal(orderId) {
    const order = window.appData.orders[orderId];
    if (!order) return;
    
    currentActiveOrder = order; 
    queuedFiles = []; 
    
    document.getElementById('modalOrderId').innerText = order.orderId;
    document.getElementById('modalShopName').innerText = order.shopName;
    
    if (order.isVIP) {
        document.getElementById('modalVipBadge').classList.remove('hidden'); 
    } else {
        document.getElementById('modalVipBadge').classList.add('hidden');
    }
    
    let orderDateObj = parseCustomDate(order.date); 
    let exactDateStr = formatExactDate(order.date); 
    let timeData = getTimeAgoUI(order.date);
    
    let dateBadge = getOrderRelativeDateBadge(order.date);
    document.getElementById('modalReceiptDate').innerText = (dateBadge ? dateBadge.label.toUpperCase() + ' - ' : '') + exactDateStr;
    document.getElementById('modalTimeElapsed').innerText = '🕒 ' + timeData.text;
    document.getElementById('modalTimeElapsed').className = `text-[10px] bg-slate-100 px-2 py-1 rounded ${timeData.color} font-black tracking-widest border border-slate-200`;

    let tatBadgeEl = document.getElementById('modalTatTimer'); 
    let isBefore6PM = orderDateObj._hasTime !== false && orderDateObj.getHours() < 18;
    
    if (isBefore6PM && order.completedStages < 5) { 
        let targetTime = orderDateObj.getTime() + (60 * 60 * 1000); 
        tatBadgeEl.setAttribute('data-target', targetTime); 
        tatBadgeEl.className = "tat-timer text-[10px] bg-amber-50 text-amber-800 px-2 py-1 rounded font-black tracking-widest border border-amber-200 animate-pulse inline-block"; 
        tatBadgeEl.innerText = "⏳ TAT: Calc...";
    } else {
        tatBadgeEl.className = "hidden";
    }

    let isCod = order.paymentMode && order.paymentMode.toUpperCase().includes('COD'); 
    let isUpi = order.paymentMode && order.paymentMode.toUpperCase().includes('UPI'); 
    let payBadge = document.getElementById('modalPaymentMode'); 
    payBadge.innerText = order.paymentMode || 'N/A';
    payBadge.className = isCod ? `text-[10px] px-2 py-1 rounded font-black tracking-widest uppercase border bg-orange-50 text-orange-700 border-orange-200` : isUpi ? `text-[10px] px-2 py-1 rounded font-black tracking-widest uppercase border bg-purple-50 text-purple-800 border-purple-300` : `text-[10px] px-2 py-1 rounded font-black tracking-widest uppercase border bg-emerald-50 text-emerald-700 border-emerald-200`;
    
    document.getElementById('modalTotalValue').innerText = `Amount: ₹${order.totalValue || '0'}`;
    
        const container = document.getElementById('stagesContainer'); 
    container.innerHTML = '';

    // Extract Dealer Comment and separate Discounts/Schemes from physical products
    let dealerComment = getOrderDealerComment(order);
    let discounts = [];
    let physicalProducts = [];

    (order.items || []).forEach(item => {
        let name = (item.name || "").trim();
        if (name.match(/(?:DEALER NOTE|DEALER COMMENT|REMARK|NOTE)/i)) {
            // Handled via getOrderDealerComment
        } else if (name.match(/(?:Discount|APPLIED:|Rewards Unlocked|FREE ITEM|SCHEME OFFER|SCHEME PRODUCTS|NO EXTRA DISCOUNT|0% Extra Disc)/i)) {
            let pMode = String(order.paymentMode || "").toUpperCase();
            if (pMode.includes("DAILY") && name.match(/UPI Discount/i)) {
                name = name.replace(/UPI Discount/i, "Daily Collection Discount");
                item.name = name;
            } else if (pMode.includes("COD") && name.match(/UPI Discount/i)) {
                name = name.replace(/UPI Discount/i, "COD Cash Discount");
                item.name = name;
            }
            discounts.push(item);
        } else {
            physicalProducts.push(item);
        }
    });

    let extraSectionsHtml = "";

    // 1. Dealer Comment Callout Box (Clean White Theme)
    extraSectionsHtml += `
        <div id="modalDealerCommentBox" class="mb-5 bg-amber-50/90 border-2 border-amber-300 rounded-2xl p-4 shadow-xs ${dealerComment ? '' : 'hidden'}">
            <div class="text-[11px] text-amber-800 uppercase font-black tracking-wider mb-2 flex items-center justify-between">
                <span class="flex items-center gap-2"><span class="text-lg">💬</span> DEALER COMMENT / ORDER REMARK:</span>
                <span class="bg-amber-500 text-amber-950 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">IMPORTANT</span>
            </div>
            <div id="modalDealerCommentText" class="text-sm font-bold text-amber-900 leading-relaxed bg-white p-3.5 rounded-xl border border-amber-200 shadow-2xs whitespace-pre-line">
                ${dealerComment ? `"${dealerComment}"` : ''}
            </div>
        </div>
    `;

    // 2. Discounts & Schemes Applied Section (Clean White Theme)
    if (discounts.length > 0) {
        extraSectionsHtml += `
            <div class="mb-5 bg-indigo-50/70 border border-indigo-200 rounded-2xl p-4 shadow-2xs">
                <span class="text-[11px] text-indigo-900 uppercase font-black tracking-wider block mb-2.5 flex items-center gap-1.5">
                    <span>🏷️</span> Discounts, Schemes & Rewards Applied:
                </span>
                <div class="flex flex-wrap gap-2">
                    ${discounts.map(d => `<span class="text-xs font-bold bg-white border border-indigo-200 text-indigo-800 px-3 py-1.5 rounded-xl shadow-2xs">${d.name}</span>`).join('')}
                </div>
            </div>
        `;
    }

    // 3. UPI Payment Verification Box (Clean White Theme)
    if (isUpi) {
        extraSectionsHtml += `
            <div id="modalUpiSection" class="mb-5 bg-gradient-to-r from-purple-50/90 via-indigo-50/70 to-purple-50/90 border-2 border-purple-300 rounded-2xl p-4 shadow-xs">
                <div class="flex items-center justify-between mb-3">
                    <div class="flex items-center gap-2">
                        <span class="text-xl">💳</span>
                        <div>
                            <h4 class="text-xs font-black text-purple-950 uppercase tracking-wider">UPI Payment Verification</h4>
                            <p class="text-[10px] text-purple-700 font-bold">Dealer ne UPI payment mode choose kiya hai. Bank account me payment verify karein:</p>
                        </div>
                    </div>
                    <span class="bg-purple-600 text-white text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider shadow-2xs">UPI ORDER</span>
                </div>
                <div id="modalUpiScreenshotContainer" class="bg-white p-3.5 rounded-xl border border-purple-200 shadow-2xs">
                    <div class="flex items-center justify-center py-4 text-purple-700 font-bold text-xs gap-2">
                        <div class="inline-block animate-spin w-4 h-4 border-2 border-purple-600 border-t-transparent rounded-full"></div>
                        <span>Payment screenshot verify ho raha hai...</span>
                    </div>
                </div>
            </div>
        `;
    }

    container.innerHTML = extraSectionsHtml;

    // Load UPI screenshot asynchronously into modal
    if (isUpi && typeof window.loadUpiScreenshotIntoModal === 'function') {
        window.loadUpiScreenshotIntoModal(order);
    }

    // Asynchronously fetch missing dealer comment if not yet in cache
    if (!dealerComment && typeof fetchMissingDealerComment === 'function' && order.phone) {
        fetchMissingDealerComment(order).then(comment => {
            if (comment && currentActiveOrder && currentActiveOrder.orderId === order.orderId) {
                currentActiveOrder.dealerComment = comment;
                const cBox = document.getElementById('modalDealerCommentBox');
                const cTxt = document.getElementById('modalDealerCommentText');
                if (cBox && cTxt) {
                    cTxt.innerText = `"${comment}"`;
                    cBox.classList.remove('hidden');
                }
            }
        }).catch(() => {});
    }

    // 4. Logistics, Runner & Quick Contact Card (Synced with Delivered & Pay view)
    let logTransport = order.transport || order.courier || "Pending Allocation";
    let logRunner = order.runner || "Pending Runner";
    if (order.stageUrls && order.stageUrls[5]) {
        const cell6 = String(order.stageUrls[5]);
        const rMatch = cell6.match(/Runner:\s*([^|]+)/i);
        if (rMatch) logRunner = rMatch[1].trim();
        const tMatch = cell6.match(/Transport:\s*([^||\n]+)/i);
        if (tMatch) logTransport = tMatch[1].trim();
    }
    if (order.stageUrls && order.stageUrls[7]) {
        const cell8 = String(order.stageUrls[7]);
        const sMatch8 = cell8.match(/Dealer Self-Pickup:\s*([^||\n]+)/i);
        if (sMatch8 && logRunner === "Pending Runner") logRunner = "Dealer Self-Pickup: " + sMatch8[1].trim();
    }
    let cleanModalPhone = order.phone ? String(order.phone).replace(/\D/g, '') : '';
    let waModalPhone = cleanModalPhone.length === 10 ? '91' + cleanModalPhone : cleanModalPhone;

    let logisticsCardHtml = `
        <div class="mb-5 p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2.5 text-xs">
            <div class="grid grid-cols-2 gap-2.5">
                <div class="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                    <span class="text-[9px] uppercase tracking-wider text-slate-400 font-black block">Courier / Transport:</span>
                    <span class="font-extrabold text-blue-700 truncate block mt-0.5">🚚 ${logTransport}</span>
                </div>
                <div class="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                    <span class="text-[9px] uppercase tracking-wider text-slate-400 font-black block">Staff / Runner:</span>
                    <span class="font-extrabold text-purple-700 truncate block mt-0.5">👤 ${logRunner}</span>
                </div>
            </div>
            <div class="flex items-center justify-between pt-1.5 border-t border-slate-100 text-[11px]">
                <span class="font-mono font-bold text-slate-700">${order.phone ? '📞 ' + order.phone : 'No phone recorded'}</span>
                ${order.phone ? `
                    <div class="flex gap-2">
                        <a href="tel:${order.phone}" class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center gap-1 border border-slate-200 shadow-2xs transition">
                            <span>📞</span> Call
                        </a>
                        <a href="https://api.whatsapp.com/send?phone=${waModalPhone}" target="_blank" class="px-3 py-1.5 rounded-lg bg-[#25D366]/10 hover:bg-[#25D366]/20 text-[#128C7E] font-bold flex items-center gap-1 border border-[#25D366]/30 shadow-2xs transition">
                            <span>💬</span> WhatsApp
                        </a>
                    </div>
                ` : ''}
            </div>
        </div>
    `;
    container.innerHTML += logisticsCardHtml;

    let itemsHtml = `
        <div class="mb-6 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <h3 class="text-xs font-black text-slate-800 uppercase tracking-wider mb-3 flex items-center gap-2">
                <span class="text-blue-600 text-lg">📦</span> Order Manifest
            </h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pr-2 hide-scrollbar">
    `;
    
    let displayList = physicalProducts.length > 0 ? physicalProducts : order.items;
    if (displayList && displayList.length > 0) {
        displayList.forEach(item => {
            const enriched = (typeof resolveProductDetails === 'function') ? resolveProductDetails(item) : item;
            const resolvedImg = item.image || enriched.image || '';
            const safeBadge = String((enriched.brand && enriched.brand !== 'Unknown' ? enriched.brand : enriched.name || 'YM')).replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'YM';
            let imgTag = resolvedImg ? `<img src="${resolvedImg}" onerror="this.onerror=null;this.src='https://ui-avatars.com/api/?name=${safeBadge.slice(0,2)}&background=eff6ff&color=1e3a8a&bold=true';" class="w-12 h-12 object-contain rounded bg-white p-1 shrink-0 shadow-sm">` : `<div class="w-12 h-12 bg-blue-50 text-blue-900 rounded flex items-center justify-center text-[10px] font-black shrink-0 border border-blue-200">${safeBadge}</div>`;
            let itemRate = parseFloat(item.unitPrice || enriched.unitPrice || 0);
            let itemTotal = parseFloat(item.totalValue && item.totalValue > 0 ? item.totalValue : (enriched.totalValue || (itemRate * parseInt(item.qty || 1))));

            itemsHtml += `
                <div class="flex items-start gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200 hover:border-slate-300 transition-all">
                    ${imgTag}
                    <div class="flex-1 min-w-0">
                        <p class="text-xs text-slate-800 font-bold leading-snug text-wrap-custom">${item.name}</p>
                        <div class="mt-2.5 flex flex-wrap items-center gap-2">
                            <!-- Qty -->
                            <div class="flex items-center gap-1.5 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-lg">
                                <span class="text-[9px] font-bold text-blue-700 uppercase tracking-wider">Qty:</span>
                                <span class="text-xs font-black text-blue-800">${item.qty}</span>
                            </div>
                            
                            <!-- Per Item Rate -->
                            <div class="flex items-center gap-1.5 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg">
                                <span class="text-[9px] font-bold text-amber-800 uppercase tracking-wider">Rate:</span>
                                <span class="text-xs font-black text-amber-900">\u20B9${itemRate.toLocaleString('en-IN')}</span>
                            </div>

                            <!-- Total Value -->
                            <div class="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg">
                                <span class="text-[9px] font-bold text-emerald-700 uppercase tracking-wider">Total:</span>
                                <span class="text-xs font-black text-emerald-800">\u20B9${itemTotal.toLocaleString('en-IN')}</span>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });
    } else {
        itemsHtml += `<p class="text-sm text-slate-600 italic px-2">No SKU data found for this order.</p>`; 
    }
    itemsHtml += `</div></div>`; 
    container.innerHTML += itemsHtml;

    let stagesListHtml = '<div class="space-y-4">';
    let needsShare = false;
    let lastCompletedStage = order.completedStages;
    const stagesRequiringShare = [1, 3, 4, 5, 8]; 
    
    // Check if the previous stage actually produced shareable files/proof links
    let lastCompletedUrlData = "";
    if (lastCompletedStage > 0 && order.stageUrls && order.stageUrls[lastCompletedStage - 1]) {
        let rawLastData = String(order.stageUrls[lastCompletedStage - 1]);
        if (rawLastData.includes("http")) {
            let temp = rawLastData.replace(/\|\|\s*STAFF:\s*.+/, '').replace(/\|\|\s*TIME:\s*\d+/, '').trim();
            if (temp.includes("||")) {
                let parts = temp.split("||");
                if (parts[0].includes("http")) lastCompletedUrlData = parts[0].trim();
                else if (parts.length > 1 && parts[1].includes("http")) lastCompletedUrlData = parts[1].trim();
            } else {
                if (temp.includes("http")) lastCompletedUrlData = temp.trim();
            }
        }
    }
    let lastStageHasFiles = Boolean(lastCompletedUrlData && lastCompletedUrlData.includes("http"));

    // Always allow staff to proceed: active stage is never locked by share requirement
    needsShare = false;
    
    let stage10PaidData = null;
    try {
        const rawPaid = localStorage.getItem('ym_stage10_paid_' + order.orderId);
        if (rawPaid) stage10PaidData = JSON.parse(rawPaid);
    } catch(e) {}
    const effectiveCompletedStages = (Number(order.completedStages) >= 9 && stage10PaidData) ? 10 : Number(order.completedStages || 0);

    for (let i = 0; i < STAGE_NAMES.length; i++) { 
        const stageNum = i + 1; 
        const isCompleted = i < effectiveCompletedStages; 
        const isActive = i === effectiveCompletedStages; 
        const isLocked = i > effectiveCompletedStages;
        let displayStageName = STAGE_NAMES[i]; 
        
        if (stageNum === 7) displayStageName = isCod ? "Call 2 (Out-for-delivery)" : "WhatsApp 2 (Out-for-delivery)";
        
        let uiHtml = '';
        
        if (isCompleted && stageNum === 10 && stage10PaidData) {
            const pTime = stage10PaidData.timestamp ? new Date(stage10PaidData.timestamp).toLocaleString('en-IN') : 'Recorded';
            uiHtml = `
                <div class="bg-white border border-emerald-200 rounded-2xl p-4 hover:border-emerald-300 transition shadow-xs">
                    <div class="flex justify-between items-start">
                        <div>
                            <span class="text-emerald-700 text-sm font-black block mb-1.5">10. ${displayStageName}</span>
                            <div class="flex items-center gap-2 flex-wrap">
                                <span class="text-[10px] bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded font-bold border border-emerald-200">📅 ${pTime}</span>
                                <span class="text-[10px] bg-blue-50 text-blue-800 px-2 py-0.5 rounded font-bold border border-blue-200">👤 By: ${stage10PaidData.staff || 'Staff'}</span>
                            </div>
                        </div>
                        <span class="bg-emerald-100 text-emerald-800 font-black text-[10px] px-2.5 py-1 rounded-full uppercase tracking-wider shrink-0 ml-2">✔ PAID</span>
                    </div>
                    <div class="mt-3 p-3 rounded-xl bg-emerald-50/60 border border-emerald-200 text-xs space-y-1">
                        <div class="flex justify-between font-bold text-slate-800">
                            <span>Payment Mode: <span class="text-blue-700">${stage10PaidData.mode || 'Cash'}</span></span>
                            <span class="text-emerald-700 font-black">₹${Number(stage10PaidData.amount || 0).toLocaleString('en-IN')}</span>
                        </div>
                        ${stage10PaidData.ref ? `<p class="text-[11px] text-slate-600 font-medium">Ref / UTR: ${stage10PaidData.ref}</p>` : ''}
                    </div>
                </div>
            `;
            stagesListHtml += uiHtml;
            continue;
        }
        if (isCompleted) {
            let cellData = order.stageUrls ? order.stageUrls[i] : ""; 
            let timestampDisplay = "", timeTakenDisplay = "", thisEpoch = null; 
            let previousEpoch = parseCustomDate(order.date).getTime(); 
            let staffName = "System";
            let staffMatch = cellData ? cellData.match(/STAFF:\s*(.+)/) : null;
            if (staffMatch) {
                staffName = staffMatch[1].trim();
                cellData = cellData.replace(/\|\|\s*STAFF:\s*.+/, '').trim();
            }

            if (i > 0 && order.stageUrls[i-1]) { 
                let prevMatch = order.stageUrls[i-1].match(/TIME:\s*(\d+)/); 
                if (prevMatch) previousEpoch = parseInt(prevMatch[1]); 
            }
            
            if (cellData && cellData.includes("TIME:")) {
                let match = cellData.match(/TIME:\s*(\d+)/);
                if (match) {
                    thisEpoch = parseInt(match[1]); 
                    let d = new Date(thisEpoch); 
                    let day = String(d.getDate()).padStart(2, '0');
                    let month = String(d.getMonth() + 1).padStart(2, '0');
                    let year = String(d.getFullYear()).slice(-2);
                    let timeStr = d.toLocaleTimeString('en-US', {hour: '2-digit', minute:'2-digit'});
                    
                    timestampDisplay = `<span class="text-[9px] text-emerald-300 font-mono bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800/50 shadow-sm">📅 ${day}/${month}/${year} ${timeStr}</span>`;
                    
                    let diffMins = Math.max(0, Math.round((thisEpoch - previousEpoch) / 60000));
                    let timeFormatted = diffMins < 60 ? `${diffMins} Mins` : `${Math.floor(diffMins / 60)} Hour ${diffMins % 60} Mins`;
                    
                    timeTakenDisplay = `<span class="text-[10px] text-orange-300 font-bold bg-orange-950/50 px-2 py-0.5 rounded border border-orange-800/50 ml-2 shadow-sm">⏱️ Took: ${timeFormatted}</span>`;
                    timeTakenDisplay += `<span class="text-[10px] text-blue-200 font-black bg-blue-900/60 px-2 py-0.5 rounded border border-blue-400/50 ml-2 shadow-sm">👤 By: ${staffName}</span>`;
                    cellData = cellData.replace(/\|\|\s*TIME:\s*\d+/, '').trim();
                }
            }

            let actionStr = "", urlData = "";
            if (cellData && cellData.includes("||")) {
                let parts = cellData.split("||");
                if (parts[0].includes("http")) { urlData = parts[0].trim(); }
                else {
                    actionStr = parts[0].trim().replace(/^\[|\]$/g, '');
                    if (parts.length > 1 && parts[1].includes("http")) urlData = parts[1].trim();
                }
            } else {
                if (cellData && !cellData.includes("http")) actionStr = cellData.trim().replace(/^\[|\]$/g, '');
                else urlData = cellData ? cellData.trim() : "";
            }

            let fileUrls = urlData ? urlData.split(',') : []; 
            let hasFiles = false; 
            let previewHtml = `<div class="flex flex-col gap-2 mt-3">`;
            
            if (actionStr && actionStr !== "Completed") {
                previewHtml += `<div class="bg-blue-50 border border-blue-200 p-2.5 rounded-xl mb-2 text-blue-800 text-xs font-bold leading-relaxed whitespace-pre-wrap">📋 ${actionStr}</div>`;
            }
            
            fileUrls.forEach((url, index) => {
                url = url.trim();
                if (url.includes("http")) {
                    hasFiles = true;
                    if (stageNum === 9 || stageNum === 7 || url.toLowerCase().includes("audio")) {
                        let streamUrl = url;
                        let driveMatch = url.match(/\/d\/(.*?)\//);
                        if (driveMatch && driveMatch[1]) { 
                            streamUrl = `https://drive.google.com/uc?export=download&id=${driveMatch[1]}`; 
                        }
                        previewHtml += `
                            <div class="mt-2 bg-slate-50 rounded-xl border border-slate-200 p-3 shadow-2xs">
                                <p class="text-[10px] font-bold text-blue-700 mb-2">🎤 Call Recording</p>
                                <audio controls src="${streamUrl}" class="h-10 w-full outline-none bg-white rounded border border-slate-200"></audio>
                                <a href="${url}" target="_blank" class="block mt-2 text-[9px] text-center font-bold text-slate-500 hover:text-slate-800 underline uppercase tracking-widest transition-colors">
                                    Click to Open in Google Drive ↗
                                </a>
                            </div>`; 
                    } else { 
                        let imgThumbnailUrl = url;
                        let driveMatch = url.match(/\/d\/(.*?)\//);
                        if (driveMatch && driveMatch[1]) { imgThumbnailUrl = `https://drive.google.com/thumbnail?id=${driveMatch[1]}&sz=w800`; }
                        previewHtml += `<div class="mt-2 bg-slate-50 rounded-xl border border-slate-200 overflow-hidden relative group shadow-2xs"><p class="text-[10px] font-bold text-blue-700 p-2 border-b border-slate-200 bg-white">🖼️ Uploaded Proof ${index + 1}</p><a href="${url}" target="_blank" class="block relative"><img src="${imgThumbnailUrl}" class="w-full h-auto max-h-48 object-contain bg-white"><div class="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"><span class="text-white text-xs font-black bg-indigo-600 px-3 py-1.5 rounded-full shadow-lg">🔍 Click to Enlarge</span></div></a></div>`; 
                    }
                }
            });

            if (hasFiles && stagesRequiringShare.includes(stageNum)) {
                let isShared = localStorage.getItem('shared_' + order.orderId + '_' + stageNum) === 'true';
                let btnClass = isShared ? "bg-[#128C7E]/40 text-white border-[#128C7E]/50" : "bg-[#25D366] hover:bg-[#128C7E] text-white border-[#25D366] shadow-sm";
                let btnText = isShared ? "✓ Shared to WhatsApp" : "📤 Share Update to Group";
                previewHtml += `<button id="shareBtn_${order.orderId}_${stageNum}" onclick="shareToGroup(${stageNum}, '${urlData}')" class="mt-2 w-full ${btnClass} text-[10px] font-black py-2.5 rounded-lg shadow-2xs transition-colors flex items-center justify-center gap-2 uppercase tracking-widest border"><span>${isShared ? '✓' : '📤'}</span> ${btnText}</button>`;
            }
            previewHtml += `</div>`;
            
            uiHtml = `<div class="bg-white border border-emerald-200 rounded-2xl p-4 hover:border-emerald-300 transition shadow-xs"><div class="flex justify-between items-start"><div><span class="text-emerald-700 text-sm font-black block mb-1.5">${stageNum}. ${displayStageName}</span><div class="flex items-center gap-2 flex-wrap">${timestampDisplay}${timeTakenDisplay}</div></div><span class="bg-emerald-100 text-emerald-800 font-black text-[10px] px-2.5 py-1 rounded-full uppercase tracking-wider shrink-0 ml-2">✔ DONE</span></div>${previewHtml}</div>`;
        } else if (isLocked) {
            uiHtml = `<div class="bg-slate-100/60 border border-slate-200 rounded-xl p-4 flex justify-between items-center opacity-60"><span class="text-slate-500 text-sm font-bold">${stageNum}. ${displayStageName}</span><span class="text-slate-500 text-[10px] font-mono font-bold tracking-wider bg-slate-200 px-2 py-1 rounded">🔒 LOCKED</span></div>`;
        } else if (isActive) {
            let inputHtml = '';
            if (stageNum === 1) { 
                inputHtml = `<button onclick="generateTallyCSV('${order.orderId}')" class="w-full mt-4 mb-2 bg-amber-400 hover:bg-amber-500 text-amber-950 font-black py-3.5 rounded-xl shadow-xs transition-all active:scale-95 text-sm flex items-center justify-center gap-2 border border-amber-500"><span>📊</span> Export Sales Order for Tally (CSV)</button><p class="text-[10px] font-black text-slate-400 mt-4 mb-1.5 uppercase tracking-widest flex items-center gap-2"><span class="text-indigo-400">⚡</span> Upload Balance Check Proof (Required)</p><p class="text-[9px] text-orange-400 mb-3 italic tracking-widest">Tip: Use "Multi Gallery" if app freezes on Live Camera.</p><div class="flex gap-2 w-full"><label class="flex-1 bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-blue-500 text-slate-800 text-center py-3.5 rounded-xl cursor-pointer text-xs font-bold transition shadow-xs flex items-center justify-center gap-1.5">📸 Live Camera<input type="file" accept="image/*" capture="environment" class="hidden" onchange="handleFileSelection(this, ${stageNum})"></label><label class="flex-1 bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-blue-500 text-slate-800 text-center py-3.5 rounded-xl cursor-pointer text-xs font-bold transition shadow-xs flex items-center justify-center gap-1.5">🖼️ Multi Gallery<input type="file" accept="image/*" multiple class="hidden" onchange="handleFileSelection(this, ${stageNum})"></label></div><div id="previewBox_${stageNum}" class="flex flex-wrap gap-2 mt-3 hidden bg-slate-50 p-2 rounded-xl border border-slate-200"></div><div class="flex items-center justify-between mt-2 bg-emerald-50 rounded-xl px-3 py-1.5 border border-emerald-200 hidden" id="fileStatusContainer_${stageNum}"><p id="fileStatusText_${stageNum}" class="text-[10px] font-black text-emerald-800 py-2 hidden"></p><button id="clearFilesBtn_${stageNum}" onclick="clearQueuedFiles(${stageNum})" class="text-[10px] font-bold text-rose-600 hidden px-2.5 py-1 bg-rose-50 rounded-lg border border-rose-200 hover:bg-rose-100">Clear Files</button></div><button id="submitBtn_${stageNum}" onclick="submitStage(${stageNum})" class="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-xl shadow-md transition-all active:scale-95 text-base">Confirm Check & Execute</button>`;
            } else if (stageNum === 6) { 
                inputHtml += `
                    <div class="bg-slate-50 border border-slate-200 p-4 rounded-xl mt-4 mb-4">
                        <div class="flex items-center justify-between mb-3">
                            <p class="text-xs text-slate-700 uppercase font-black tracking-wider flex items-center gap-2"><span class="text-blue-600 text-base">🚚</span> Logistics Tracking Engine</p>
                            <button type="button" onclick="window.activateStage6DealerPickup && window.activateStage6DealerPickup()" class="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black px-2.5 py-1.5 rounded-lg shadow-2xs transition active:scale-95 flex items-center gap-1">
                                <span>🏢</span> Dealer Khud Aaya?
                            </button>
                        </div>
                        <label class="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">1. Who took the order?</label>
                        <select id="runnerSelect" class="w-full bg-white border border-slate-300 rounded-xl p-3 text-slate-900 outline-none mb-3 font-bold text-sm focus:border-blue-500 shadow-2xs" onchange="if(this.value.includes('Dealer')){document.getElementById('dealerPickupBox').classList.remove('hidden'); let t=document.getElementById('transportSelect'); if(t) t.value='Hand Delivery (Counter Handover)';}else{document.getElementById('dealerPickupBox').classList.add('hidden');} if(this.value==='Others'){document.getElementById('runnerOther').classList.remove('hidden')}else{document.getElementById('runnerOther').classList.add('hidden')}">
                            <option value="" disabled selected>Select Delivery Person...</option>
                            <option value="Dealer Khud Aaya (Self Pickup)">🏢 Dealer Khud Aaya (Self Pickup)</option>
                            <option value="Dealer Staff / Driver">👤 Dealer Staff / Driver / Relative</option>
                            <option value="Vishal Gunjal">Vishal Gunjal</option>
                            <option value="Preetam Bogawat">Preetam Bogawat</option>
                            <option value="Raghav Korekar">Raghav Korekar</option>
                            <option value="Yash Barlota">Yash Barlota</option>
                            <option value="Rickshaw wala">Rickshaw wala</option>
                            <option value="Others">Others (Type Below)</option>
                        </select>
                        <input type="text" id="runnerOther" placeholder="Enter person's name..." class="hidden w-full bg-white border border-slate-300 rounded-xl p-3 text-slate-900 outline-none mb-4 font-bold text-sm shadow-2xs">
                        
                        <div id="dealerPickupBox" class="hidden bg-emerald-50 border-2 border-emerald-300 p-3.5 rounded-xl mb-3 space-y-2.5 shadow-2xs">
                            <p class="text-xs font-black text-emerald-950 flex items-center gap-1.5"><span>📸</span> Dealer Handover Photo Proof (Dealer Khud Aaya Hai)</p>
                            <p class="text-[10px] text-emerald-800 font-semibold">Dealer ya unke staff ka stock lete hue photo upload karein taki pakka proof rahe ki kisne order liya.</p>
                            <input type="text" id="dealerPersonName" placeholder="Kaun lene aaya hai? (e.g. Rahul Patil - Owner / Bhai)" class="w-full bg-white border border-emerald-300 rounded-lg p-2.5 text-xs font-bold text-slate-900 outline-none focus:border-emerald-600 shadow-2xs">
                            <div class="flex gap-2">
                                <label class="flex-1 bg-white hover:bg-emerald-100 border-2 border-emerald-400 text-emerald-900 text-center py-3 rounded-xl cursor-pointer text-xs font-black transition flex items-center justify-center gap-1.5 shadow-2xs">📸 Take Dealer Photo<input type="file" accept="image/*" capture="environment" class="hidden" onchange="handleFileSelection(this, 6)"></label>
                                <label class="flex-1 bg-white hover:bg-slate-50 border-2 border-slate-300 text-slate-800 text-center py-3 rounded-xl cursor-pointer text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-2xs">🖼️ Multi Gallery<input type="file" accept="image/*" multiple class="hidden" onchange="handleFileSelection(this, 6)"></label>
                            </div>
                            <div id="previewBox_6" class="flex flex-wrap gap-2 mt-2 hidden bg-white p-2 rounded-xl border border-emerald-200"></div>
                            <div class="flex items-center justify-between mt-1 bg-white rounded-xl px-3 py-1.5 border border-emerald-200 hidden" id="fileStatusContainer_6">
                                <p id="fileStatusText_6" class="text-[10px] font-black text-emerald-800 py-1.5 hidden"></p>
                                <button id="clearFilesBtn_6" onclick="clearQueuedFiles(6)" class="text-[10px] font-bold text-rose-600 hidden px-2.5 py-1 bg-rose-50 rounded-lg border border-rose-200 hover:bg-rose-100">Clear Files</button>
                            </div>
                        </div>

                        <label class="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">2. Which Transport?</label>
                        <select id="transportSelect" class="w-full bg-white border border-slate-300 rounded-xl p-3 text-slate-900 outline-none mb-3 font-bold text-sm focus:border-blue-500 shadow-2xs" onchange="if(this.value==='Others'){document.getElementById('transportOther').classList.remove('hidden')}else{document.getElementById('transportOther').classList.add('hidden')}">
                            <option value="" disabled selected>Select Transport Partner...</option>
                            <option value="Hand Delivery (Counter Handover)">🏢 Hand Delivery (Counter Handover)</option>
                            <option value="Aadhunik Courier">Aadhunik Courier</option>
                            <option value="Ambika Courier">Ambika Courier</option>
                            <option value="Local">Local</option>
                            <option value="Delhivery">Delhivery</option>
                            <option value="ACPL Courier">ACPL Courier</option>
                            <option value="Blue Dart">Blue Dart</option>
                            <option value="Tej Couriers">Tej Couriers</option>
                            <option value="SV Logistics">SV Logistics</option>
                            <option value="Shree Anjani">Shree Anjani</option>
                            <option value="Others">Others (Type Below)</option>
                        </select>
                        <input type="text" id="transportOther" placeholder="Enter transport name..." class="hidden w-full bg-white border border-slate-300 rounded-xl p-3 text-slate-900 outline-none mb-4 font-bold text-sm shadow-2xs">
                        <button onclick="submitStage(${stageNum})" id="submitBtn_${stageNum}" class="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-xl shadow-md transition-all active:scale-95 text-base">Allocate Logistics & Proceed</button>
                    </div>`;
            } else if (stageNum === 2 || stageNum === 7) { 
                let msgTemplate = (stageNum === 2 ? (window.appSettings && window.appSettings.waMsgStage3) : (isCod ? (window.appSettings && window.appSettings.waMsgStage7COD) : (window.appSettings && window.appSettings.waMsgStage7Prepaid))) || "Dear {{shop}}, update for order {{orderId}} ({{paymentMode}} - Rs. {{amount}}).";
                let finalMsg = msgTemplate.replace(/{{shop}}/g, order.shopName).replace(/{{orderId}}/g, order.orderId).replace(/{{paymentMode}}/g, order.paymentMode).replace(/{{amount}}/g, order.totalValue);
                
                if (stageNum === 7 && order.stageUrls) {
                    let finalMsgAdditions = "";
                    const photoLabels = {
                        2: "*📦 Aapka stock ka photo dekhne ke liye niche click kare:*",
                        3: "*📄 Aapka bill (invoice) dekhne ke liye niche click kare:*",
                        4: "*📦 Aapke pack kiye hue box ka photo dekhne ke liye niche click kare:*"
                    };

                    [2, 3, 4].forEach(idx => {
                        let cellData = order.stageUrls[idx] || "";
                        let urlData = "";
                        
                        if (cellData.includes("||")) {
                            let parts = cellData.split("||");
                            if (parts[0].includes("http")) urlData = parts[0].trim();
                            else if (parts.length > 1 && parts[1].includes("http")) urlData = parts[1].trim();
                        } else if (cellData.includes("http")) {
                            urlData = cellData.trim();
                        }
                        
                        if (urlData) {
                            let links = urlData.split(',').map(l => l.trim()).filter(l => l.includes("http"));
                            if (links.length > 0) {
                                finalMsgAdditions += `\n\n${photoLabels[idx]}\n${links.join('\n')}`;
                            }
                        }
                    });

                    if (finalMsgAdditions !== "") {
                        finalMsg += finalMsgAdditions;
                    }
                }
                
                let cleanPhone = "";
                if (order.phone && order.phone.toString().trim() !== "") {
                    cleanPhone = order.phone.toString().replace(/\D/g, ''); 
                    if (cleanPhone.length === 10) {
                        cleanPhone = '91' + cleanPhone; 
                    }
                } else {
                    console.warn(`WARNING: Order ${order.orderId} is missing phone number data.`);
                }
                
                let waUrl = cleanPhone 
                    ? `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(finalMsg)}` 
                    : `https://api.whatsapp.com/send?text=${encodeURIComponent(finalMsg)}`;

                inputHtml += `<div class="mt-4 mb-4"><p class="text-[10px] text-slate-400 mb-2 uppercase tracking-widest">Step 1: Communication</p><a href="${waUrl}" target="_blank" class="w-full bg-[#25D366] hover:bg-[#128C7E] text-white font-black py-3 rounded-xl flex justify-center items-center gap-2 shadow-lg transition-all active:scale-95 mb-3">Send WhatsApp Message</a><label class="flex items-center gap-3 cursor-pointer bg-pink-500/10 border border-pink-500/30 p-3 rounded-xl hover:bg-pink-500/20 transition-colors"><input type="checkbox" id="noResponse_${stageNum}" class="w-5 h-5 rounded border-slate-600 bg-slate-800 text-pink-500 cursor-pointer shrink-0"><span class="text-[11px] text-pink-400 font-black uppercase tracking-widest text-wrap-custom">Dealer Didn't Respond / Ignore</span></label></div>`;
                
                if (stageNum === 7 && isCod) { 
                    inputHtml += `<div class="bg-indigo-900/20 p-3 rounded-xl border border-indigo-500/30 mb-4"><p class="text-[10px] font-black text-indigo-400 uppercase tracking-widest flex items-center gap-2 mb-2"><span class="text-indigo-400">🎤</span> Upload Call Recording (Mandatory for COD)</p><input type="file" accept="audio/*" class="w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:font-black file:bg-indigo-600 file:text-white bg-[#0B1121] p-1.5 rounded-xl border border-slate-700 cursor-pointer" onchange="handleFileSelection(this, ${stageNum})"><div id="previewBox_${stageNum}" class="flex flex-wrap gap-2 mt-3 hidden bg-slate-50 p-2 rounded-xl border border-slate-200"></div><div class="flex items-center justify-between mt-2 bg-emerald-50 rounded-xl px-3 py-1.5 border border-emerald-200 hidden" id="fileStatusContainer_${stageNum}"><p id="fileStatusText_${stageNum}" class="text-[10px] font-black text-emerald-800 py-2 hidden"></p><button id="clearFilesBtn_${stageNum}" onclick="clearQueuedFiles(${stageNum})" class="text-[10px] font-bold text-rose-600 hidden px-2.5 py-1 bg-rose-50 rounded-lg border border-rose-200 hover:bg-rose-100">Clear</button></div></div>`;
                }
                
                inputHtml += `<p class="text-[10px] text-slate-400 mb-2 uppercase tracking-widest">Step 2: Submit</p><button id="submitBtn_${stageNum}" onclick="submitStage(${stageNum})" class="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-xl shadow-md transition-all active:scale-95 text-base">Mark as Completed</button>`;
            } else {
                if (stageNum === 3) { 
                    inputHtml += `<div class="bg-slate-50 border border-slate-200 p-4 rounded-xl mt-4 mb-4"><p class="text-xs text-slate-700 mb-3 uppercase font-black tracking-wider flex items-center gap-2"><span class="text-blue-600 text-lg">☑</span> Confirm Available Stock</p><div class="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto hide-scrollbar p-2">`;
 let stockItems = (order.items || []).filter(item => {
                        let n = (item.name || '').trim();
                        return !n.match(/(?:DEALER NOTE|DEALER COMMENT|REMARK|NOTE|Discount|APPLIED:|Rewards Unlocked|FREE ITEM|SCHEME OFFER|SCHEME PRODUCTS|NO EXTRA DISCOUNT|0% Extra Disc)/i);
                    });
                    if (stockItems.length === 0) stockItems = order.items || [];
                    stockItems.forEach((item, idx) => {
                        const enriched = (typeof resolveProductDetails === 'function') ? resolveProductDetails(item) : item;
                        const resolvedImg = item.image || enriched.image || '';
                        let imgTag = resolvedImg ? `<img src="${resolvedImg}" onerror="this.onerror=null;this.src='https://ui-avatars.com/api/?name=YM&background=eff6ff&color=1e3a8a&bold=true';" class="w-16 h-16 object-contain rounded-lg bg-white p-1 shrink-0 shadow-sm border border-slate-200">` : `<div class="w-16 h-16 bg-blue-50 text-blue-900 rounded-lg flex items-center justify-center text-xs font-black shrink-0 border border-blue-200">YM</div>`;
                        inputHtml += `<div class="flex flex-col bg-white p-4 rounded-xl border-2 border-slate-200 hover:border-blue-500 transition-all shadow-xs"><div class="flex items-start gap-4"><input type="checkbox" id="chk_item_${idx}" checked class="w-6 h-6 rounded border-slate-300 text-blue-600 focus:ring-blue-500 mt-1 cursor-pointer shrink-0">${imgTag}<div class="flex-1 min-w-0"><h4 class="text-sm font-black text-slate-900 leading-snug break-words">${item.name}</h4><div class="mt-3 flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-200"><span class="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Process Qty:</span><input type="number" id="qty_item_${idx}" value="${item.qty}" max="${item.qty}" min="0" class="w-20 bg-white text-blue-700 text-base font-black p-1.5 rounded-lg border border-slate-300 text-center outline-none focus:border-blue-500"></div></div></div></div>`;
                    });
                    inputHtml += `</div><p class="text-[10px] text-orange-400 mt-4 font-bold leading-tight bg-orange-900/10 p-3 rounded-lg border border-orange-500/20 text-center uppercase tracking-widest">* Unchecked items or reduced quantities automatically create a new SPLIT-ORDER.</p></div>`;
                }

                if (stageNum === 9) { 
                    inputHtml += `<p class="text-[10px] font-black text-slate-500 mt-4 mb-2 uppercase tracking-widest flex items-center gap-2"><span class="text-blue-600">🎤</span> Record Audio / Call (Optional)</p><input type="file" accept="audio/*" class="w-full text-xs text-slate-700 file:mr-3 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:font-black file:bg-blue-600 file:text-white bg-slate-50 p-2 rounded-xl border border-slate-200 cursor-pointer" onchange="handleFileSelection(this, ${stageNum})">`;
                } else {
                    if (stageNum === 8) {
                        inputHtml += `
                        <div class="bg-slate-50 border border-slate-200 p-3 rounded-xl mt-3 mb-3">
                            <label class="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-1.5">Delivery Handover Mode:</label>
                            <div class="grid grid-cols-2 gap-2 mb-2">
                                <button type="button" id="stage8BtnStaff" onclick="window.selectStage8Handover && window.selectStage8Handover('staff')" class="py-2.5 px-3 rounded-xl border-2 border-blue-600 bg-blue-50 text-blue-700 font-black text-xs flex items-center justify-center gap-1 shadow-2xs">🚚 Staff / Courier</button>
                                <button type="button" id="stage8BtnDealer" onclick="window.selectStage8Handover && window.selectStage8Handover('dealer')" class="py-2.5 px-3 rounded-xl border-2 border-slate-200 bg-white text-slate-700 font-bold text-xs flex items-center justify-center gap-1">🏢 Dealer Khud Aaya</button>
                            </div>
                            <div id="stage8DealerBox" class="hidden bg-amber-50 border border-amber-300 p-2.5 rounded-lg space-y-1.5">
                                <label class="text-[10px] font-black text-amber-800 uppercase tracking-wider block">Kaun aaya hai stock lene? (Dealer/Person Name):</label>
                                <input type="text" id="stage8CollectorName" placeholder="e.g. Rahul Patil - Owner / Driver" class="w-full bg-white border border-amber-300 rounded-lg p-2 text-xs font-bold text-slate-900 outline-none">
                                <p class="text-[9px] text-amber-700 font-bold flex items-center gap-1"><span>📸</span> Niche "Live Camera" se Dealer ka photo lein taki pakka proof rahe kisne stock receive kiya.</p>
                            </div>
                        </div>`;
                    }
                    inputHtml += `<p class="text-[10px] font-black text-slate-400 mt-4 mb-1.5 uppercase tracking-widest flex items-center gap-2"><span class="text-indigo-400">⚡</span> Upload Proof (Required)</p><p class="text-[9px] text-orange-400 mb-3 italic tracking-widest">Tip: Use "Multi Gallery" if app freezes on Live Camera.</p><div class="flex gap-2 w-full"><label class="flex-1 bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-blue-500 text-slate-800 text-center py-3.5 rounded-xl cursor-pointer text-xs font-bold transition shadow-xs flex items-center justify-center gap-1.5">📸 Live Camera<input type="file" accept="image/*" capture="environment" class="hidden" onchange="handleFileSelection(this, ${stageNum})"></label><label class="flex-1 bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-blue-500 text-slate-800 text-center py-3.5 rounded-xl cursor-pointer text-xs font-bold transition shadow-xs flex items-center justify-center gap-1.5">🖼️ Multi Gallery<input type="file" accept="image/*" multiple class="hidden" onchange="handleFileSelection(this, ${stageNum})"></label></div>`;
                    
                    // ==========================================
                    // NEW: AI VERIFY INVOICE BUTTON (Stage 4 Invoiced Only)
                    // ==========================================
                    if (stageNum === 4) {
                        inputHtml += `<button onclick="openAiScanner('${order.orderId}')" class="w-full mt-3 bg-blue-50 hover:bg-blue-100 text-blue-700 border-2 border-blue-200 border-dashed font-black py-3 rounded-xl transition-all text-sm flex items-center justify-center gap-2">🤖 Verify Bill via AI (Auto Scan)</button>`;
                    }
                }
                
                inputHtml += `<div id="previewBox_${stageNum}" class="flex flex-wrap gap-2 mt-3 hidden bg-slate-50 p-2 rounded-xl border border-slate-200"></div><div class="flex items-center justify-between mt-2 bg-emerald-50 rounded-xl px-3 py-1.5 border border-emerald-200 hidden" id="fileStatusContainer_${stageNum}"><p id="fileStatusText_${stageNum}" class="text-[10px] font-black text-emerald-800 py-2 hidden"></p><button id="clearFilesBtn_${stageNum}" onclick="clearQueuedFiles(${stageNum})" class="text-[10px] font-bold text-rose-600 hidden px-2.5 py-1 bg-rose-50 rounded-lg border border-rose-200 hover:bg-rose-100">Clear Files</button></div>`;

                if (stageNum === 9) { 
                    inputHtml += `<div class="mt-4"><label class="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Customer Rating</label><input type="number" id="ratingInput" min="1" max="5" placeholder="Enter Score (1-5)" class="w-full bg-slate-50 border border-slate-300 focus:border-blue-500 rounded-xl p-3 text-slate-900 outline-none font-black text-xl text-center shadow-inner"></div>`;
                }

                if (stageNum === 10) {
                    inputHtml = `
                        <div class="bg-slate-50 border border-slate-200 p-4 rounded-xl mt-3 space-y-4">
                            <div class="flex items-center justify-between border-b border-slate-200 pb-2.5">
                                <div>
                                    <h4 class="text-sm font-black text-slate-900 flex items-center gap-1.5"><span>💳</span> Record Dealer Payment</h4>
                                    <p class="text-[10px] text-slate-500 font-medium">Capture Cash / Online Payment with Photo Proof</p>
                                </div>
                                <span class="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">Payment Voucher</span>
                            </div>

                            <div>
                                <label class="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">1. Payment Mode *</label>
                                <div class="grid grid-cols-2 gap-2.5">
                                    <label class="flex items-center gap-2.5 p-3 rounded-xl border-2 cursor-pointer bg-white border-slate-200 has-[:checked]:border-amber-500 has-[:checked]:bg-amber-50/60 shadow-2xs">
                                        <input type="radio" name="stage10PayMode" value="Cash" checked onchange="window.onStage10PayModeChange && window.onStage10PayModeChange()" class="accent-amber-600 w-4 h-4">
                                        <div>
                                            <div class="text-xs font-black text-slate-900">💵 CASH</div>
                                            <div class="text-[9px] text-slate-500">Physical Handover</div>
                                        </div>
                                    </label>
                                    <label class="flex items-center gap-2.5 p-3 rounded-xl border-2 cursor-pointer bg-white border-slate-200 has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50/60 shadow-2xs">
                                        <input type="radio" name="stage10PayMode" value="Online" onchange="window.onStage10PayModeChange && window.onStage10PayModeChange()" class="accent-blue-600 w-4 h-4">
                                        <div>
                                            <div class="text-xs font-black text-slate-900">📱 ONLINE (UPI)</div>
                                            <div class="text-[9px] text-slate-500">GPay, PhonePe, Bank</div>
                                        </div>
                                    </label>
                                </div>
                            </div>

                            <div id="stage10OnlineProviders" class="hidden p-2.5 rounded-xl bg-white border border-slate-200 space-y-1.5">
                                <span class="text-[10px] font-black text-slate-500 uppercase tracking-wider block">Select UPI / Bank:</span>
                                <div class="flex flex-wrap gap-1.5">
                                    <button type="button" onclick="window.setStage10Provider('PhonePe')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-50 border border-slate-300 text-slate-700 hover:border-blue-500">PhonePe</button>
                                    <button type="button" onclick="window.setStage10Provider('Google Pay')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-50 border border-slate-300 text-slate-700 hover:border-blue-500">Google Pay</button>
                                    <button type="button" onclick="window.setStage10Provider('Paytm')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-50 border border-slate-300 text-slate-700 hover:border-blue-500">Paytm</button>
                                    <button type="button" onclick="window.setStage10Provider('Bank Transfer')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-50 border border-slate-300 text-slate-700 hover:border-blue-500">Bank / NEFT</button>
                                </div>
                            </div>

                            <div>
                                <label class="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">2. Amount Received (₹) *</label>
                                <input type="number" id="stage10Amount" value="${order.totalValue || ''}" min="1" step="any" placeholder="Enter collected amount..." class="w-full bg-white border border-slate-300 rounded-xl p-3 text-sm font-black text-slate-900 outline-none focus:border-blue-600 shadow-2xs">
                            </div>

                            <div>
                                <label class="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">3. UTR / Transaction No / Remarks</label>
                                <input type="text" id="stage10Ref" placeholder="e.g. UTR 428919293 or Cash Handed by Ramesh" class="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs font-medium text-slate-900 outline-none focus:border-blue-600">
                            </div>

                            <div>
                                <label class="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">4. Upload Payment Proof Photo *</label>
                                <div class="flex gap-2 w-full">
                                    <label class="flex-1 bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-blue-500 text-slate-800 text-center py-3 rounded-xl cursor-pointer text-xs font-bold transition shadow-xs flex items-center justify-center gap-1.5">📸 Live Camera<input type="file" accept="image/*" capture="environment" class="hidden" onchange="handleFileSelection(this, 10)"></label>
                                    <label class="flex-1 bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-blue-500 text-slate-800 text-center py-3 rounded-xl cursor-pointer text-xs font-bold transition shadow-xs flex items-center justify-center gap-1.5">🖼️ Multi Gallery<input type="file" accept="image/*" multiple class="hidden" onchange="handleFileSelection(this, 10)"></label>
                                </div>
                                <div id="previewBox_10" class="flex flex-wrap gap-2 mt-3 hidden bg-white p-2 rounded-xl border border-slate-200"></div>
                                <div class="flex items-center justify-between mt-2 bg-emerald-50 rounded-xl px-3 py-1.5 border border-emerald-200 hidden" id="fileStatusContainer_10">
                                    <p id="fileStatusText_10" class="text-[10px] font-black text-emerald-800 py-2 hidden"></p>
                                    <button id="clearFilesBtn_10" onclick="clearQueuedFiles(10)" class="text-[10px] font-bold text-rose-600 hidden px-2.5 py-1 bg-rose-50 rounded-lg border border-rose-200 hover:bg-rose-100">Clear Files</button>
                                </div>
                            </div>

                            <button id="submitBtn_10" onclick="submitStage10Payment('${order.orderId}')" class="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-xl shadow-md transition-all active:scale-95 text-sm flex items-center justify-center gap-2">
                                <span>☁️</span> Submit Payment & Complete Step 10
                            </button>
                        </div>
                    `;
                } else {
                    inputHtml += `<button id="submitBtn_${stageNum}" onclick="submitStage(${stageNum})" class="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-xl shadow-md transition-all active:scale-95 text-base">Execute & Proceed</button>`;
                }
            }
            
            // Active stage is ALWAYS interactive and never blocked
            uiHtml = `<div class="bg-white border-2 border-blue-600 rounded-2xl p-5 shadow-lg relative overflow-hidden"><div class="absolute top-0 left-0 w-1.5 h-full bg-blue-600"></div><div class="flex justify-between items-center mb-3"><span class="text-slate-900 font-black text-lg">${stageNum}. ${displayStageName}</span><span class="bg-blue-600 text-white text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">ACTION REQUIRED</span></div><div id="actionArea_${stageNum}">${inputHtml}</div><p id="status_${stageNum}" class="text-xs font-bold mt-3 hidden text-center"></p></div>`;
        }
        stagesListHtml += uiHtml;
    }
    if (effectiveCompletedStages >= STAGE_NAMES.length) {
        stagesListHtml += `
            <div class="mt-4 p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-300 text-center shadow-xs">
                <div class="w-10 h-10 mx-auto rounded-full bg-emerald-600 text-white flex items-center justify-center text-lg mb-2 shadow-xs">✓</div>
                <h4 class="text-sm font-black text-emerald-950">All 10 Stages Complete (10/10)</h4>
                <p class="text-xs text-emerald-800 mt-1 font-semibold">Order is fully processed, invoiced, dispatched, delivered, rated, and payment collected!</p>
            </div>
        `;
    }
    stagesListHtml += '</div>'; 
    container.innerHTML += stagesListHtml;
    document.getElementById('orderModal').classList.remove('hidden');
}

function closeModal() { 
    document.getElementById('orderModal').classList.add('hidden'); 
    fetchOrders(true); 
}

async function handleFileSelection(inputElement, stageNum) {
    const rawFiles = Array.from(inputElement.files || []);
    if (rawFiles.length === 0) return;

    const statusLabel = document.getElementById(`fileStatusText_${stageNum}`);
    const clearBtn = document.getElementById(`clearFilesBtn_${stageNum}`);
    const container = document.getElementById(`fileStatusContainer_${stageNum}`);
    const previewBox = document.getElementById(`previewBox_${stageNum}`);

    if (statusLabel) {
        statusLabel.innerText = "⏳ Processing photo...";
        statusLabel.className = "text-[10px] font-black text-amber-800 py-2 animate-pulse";
        statusLabel.classList.remove('hidden');
    }
    if (container) container.classList.remove('hidden');

    const MAX_ALLOWED_SIZE = 25 * 1024 * 1024; // 25 MB allow high-res modern mobile photos
    for (let f of rawFiles) {
        if (!f || f.size === 0) {
            alert(`File "${f ? f.name : 'Photo'}" is empty. Please capture again.`);
            continue;
        }
        if (f.size > MAX_ALLOWED_SIZE) {
            alert(`File "${f.name}" is too large (${(f.size/1024/1024).toFixed(1)}MB). Please keep files under 25MB.`);
            continue;
        }

        try {
            if (f.type && f.type.startsWith('audio/')) {
                const b64 = await getBase64(f);
                queuedFiles.push({
                    name: f.name,
                    mimeType: f.type || 'audio/mp3',
                    base64: b64.base64,
                    isAudio: true
                });
            } else {
                // Compress photo immediately while file handle is fresh in RAM
                const comp = await compressImage(f);
                if (comp && comp.base64 && comp.base64.length > 50) {
                    queuedFiles.push(comp);
                }
            }
        } catch(err) {
            console.warn("Direct compression fallback for", f.name, err);
            try {
                const b64 = await getBase64(f);
                if (b64 && b64.base64 && b64.base64.length > 50) {
                    queuedFiles.push(b64);
                }
            } catch(e2) {
                alert(`Could not process "${f.name}": ` + (err.message || "Please take photo again."));
            }
        }
    }

    inputElement.value = '';

    if (queuedFiles.length > 0) {
        if (statusLabel) {
            statusLabel.innerText = `✓ ${queuedFiles.length} File(s) Ready`;
            statusLabel.className = "text-[10px] font-black text-emerald-800 py-2";
            statusLabel.classList.remove('hidden');
        }
        if (clearBtn) clearBtn.classList.remove('hidden');
        if (container) container.classList.remove('hidden');

        if (previewBox) {
            previewBox.innerHTML = '';
            previewBox.classList.remove('hidden');
            queuedFiles.forEach((item, idx) => {
                if (item.isAudio || (item.mimeType && item.mimeType.startsWith('audio/'))) {
                    previewBox.innerHTML += `<div class="w-12 h-12 bg-indigo-900/50 flex flex-col items-center justify-center rounded border border-indigo-500 text-[8px] text-indigo-300 font-bold p-1 overflow-hidden shadow-inner">🎤<br/>Audio</div>`;
                } else {
                    const src = item.previewUrl || `data:${item.mimeType || 'image/jpeg'};base64,${item.base64}`;
                    previewBox.innerHTML += `<img src="${src}" class="w-12 h-12 object-cover rounded border border-slate-600 shadow-sm" alt="Proof ${idx+1}">`;
                }
            });
        }
    } else {
        if (statusLabel) statusLabel.classList.add('hidden');
        if (clearBtn) clearBtn.classList.add('hidden');
        if (container) container.classList.add('hidden');
        if (previewBox) previewBox.classList.add('hidden');
    }
}

function clearQueuedFiles(stageNum) {
    queuedFiles = [];
    
    if (document.getElementById(`fileStatusText_${stageNum}`)) document.getElementById(`fileStatusText_${stageNum}`).classList.add('hidden'); 
    if (document.getElementById(`clearFilesBtn_${stageNum}`)) document.getElementById(`clearFilesBtn_${stageNum}`).classList.add('hidden'); 
    if (document.getElementById(`fileStatusContainer_${stageNum}`)) document.getElementById(`fileStatusContainer_${stageNum}`).classList.add('hidden');
    if (document.getElementById(`previewBox_${stageNum}`)) { 
        document.getElementById(`previewBox_${stageNum}`).innerHTML = ''; 
        document.getElementById(`previewBox_${stageNum}`).classList.add('hidden'); 
    }
}

window.unlockStageShare = function(orderId, stageNum) {
    try {
        localStorage.setItem('shared_' + orderId + '_' + stageNum, 'true');
    } catch(e) {
        console.warn("Storage warning:", e);
    }
    if (typeof openModal === 'function') {
        openModal(orderId);
    }
};

window.shareToGroup = function(stageNum, fileUrlsString) {
    if (!currentActiveOrder) return;
    const orderId = currentActiveOrder.orderId; 
    const shop = currentActiveOrder.shopName; 
    const stageName = (typeof STAGE_NAMES !== 'undefined' && STAGE_NAMES[stageNum - 1]) ? STAGE_NAMES[stageNum - 1] : ('Stage ' + stageNum); 
    
    let links = (fileUrlsString || "").split(',').map(u => (typeof makeDirectDriveLink === 'function') ? makeDirectDriveLink(u.trim()) : u.trim()).join('\n');
    let msg = `*Order Update Alert*\n\n*Order ID:* ${orderId}\n*Dealer:* ${shop}\n*Stage Update:* ${stageName}\n\n*Attached Files/Proof:*\n${links}`;
    
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
    
    try {
        localStorage.setItem('shared_' + orderId + '_' + stageNum, 'true');
    } catch(e) {}
    
    // In-place button update without modal reload/flash
    const shareBtn = document.getElementById('shareBtn_' + orderId + '_' + stageNum);
    if (shareBtn) {
        shareBtn.className = "mt-2 w-full bg-[#128C7E]/40 text-white border-[#128C7E]/50 text-[10px] font-black py-2.5 rounded-lg shadow-2xs transition-colors flex items-center justify-center gap-2 uppercase tracking-widest border";
        shareBtn.innerHTML = "<span>✓</span> ✓ Shared to WhatsApp";
    }
}

function generateEODReport() {
    if (!window.appData || !window.appData.rawArray || window.appData.rawArray.length === 0) {
        alert("No data available to generate report.");
        return;
    }
    
    let today = new Date();
    today.setHours(0,0,0,0);
    
    let todayOrders = window.appData.rawArray.filter(o => {
        let d = parseCustomDate(o.date);
        d.setHours(0,0,0,0);
        return d.getTime() === today.getTime();
    });
    
    let totalReceived = todayOrders.length;
    let totalValue = todayOrders.reduce((sum, o) => sum + (o.totalValue || 0), 0);
    let totalCompleted = todayOrders.filter(o => o.isFullyCompleted).length;
    let totalDispatched = todayOrders.filter(o => o.completedStages >= 5 && !o.isFullyCompleted).length; 
    let pending = totalReceived - totalCompleted - totalDispatched;
    
    let reportDate = new Date().toLocaleDateString('en-GB');
    let staffName = currentUserName ? currentUserName.toUpperCase() : 'ADMIN';
    
    let msg = `*📊 DAILY EOD REPORT - YASH MARKETING*\n\n*📅 Date:* ${reportDate}\n*🧑‍💼 Staff:* ${staffName}\n\n`;
    msg += `*📦 Orders Received Today:* ${totalReceived}\n`;
    msg += `*💰 Total Value:* ₹${totalValue.toLocaleString()}\n`;
    msg += `*✅ Orders Delivered/Final:* ${totalCompleted}\n`;
    msg += `*🚚 Orders Dispatched:* ${totalDispatched}\n`;
    msg += `*⏳ Pending Orders:* ${pending}\n\n`;
    msg += `_System Generated via MDO OS_`;
    
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
}

function generateTallyCSV(orderId) {
    const order = window.appData.orders[orderId];
    if (!order) return;
    
    let csvContent = "\uFEFFDate,Voucher Type,Voucher Number,Party Name,Item Name,Quantity,Rate,Amount\n";
    let formattedDate = parseCustomDate(order.date).toLocaleDateString('en-GB'); 
    
    order.items.forEach(item => { 
        csvContent += `${formattedDate},Sales Order,${order.orderId},"${order.shopName}","${item.name}",${item.qty},0,0\n`; 
    });
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    
    link.href = URL.createObjectURL(blob);
    link.download = `Tally_SO_${order.orderId}.csv`;
    link.style.display = 'none';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showNotification("Tally SO Exported", `Ensure file is CLOSED before importing in Tally.`);
}

// ==========================================
// NEW: AI INVOICE SCANNER LOGIC (PLUG & PLAY)
// ==========================================
let currentAiOrderId = null;

function openAiScanner(orderId) {
    currentAiOrderId = orderId;
    
    document.getElementById('aiScannerOrderId').innerHTML = `Order: <span class="font-bold text-white">${orderId}</span>`;
    document.getElementById('invoiceImageInput').value = '';
    
    document.getElementById('btnTriggerCamera').classList.remove('hidden');
    document.getElementById('aiScanningLoader').classList.add('hidden');
    document.getElementById('aiScanResult').classList.add('hidden');
    document.getElementById('btnAiContinue').classList.add('hidden');
    
    document.getElementById('aiScannerModal').classList.remove('hidden');
}

function closeAiScanner() {
    document.getElementById('aiScannerModal').classList.add('hidden');
    currentAiOrderId = null;
}

async function previewAndScanInvoice(event) {
    const file = event.target.files[0];
    if (!file) return;

    // 1. Show Loading State
    document.getElementById('btnTriggerCamera').classList.add('hidden');
    document.getElementById('aiScanningLoader').classList.remove('hidden');

    try {
        // 2. Convert to Base64
        const reader = new FileReader();
        reader.readAsDataURL(file);
        
        reader.onload = async function () {
            // Remove 'data:image/jpeg;base64,' prefix for Gemini API payload
            const base64Data = reader.result.split(',')[1];
            
            try {
                // 3. Call backend API (ensure verifyInvoiceWithAI is present in api.js)
                const response = await verifyInvoiceWithAI(currentAiOrderId, base64Data);
                
                // 4. Handle Response
                document.getElementById('aiScanningLoader').classList.add('hidden');
                const resultDiv = document.getElementById('aiScanResult');
                resultDiv.classList.remove('hidden');
                document.getElementById('btnAiContinue').classList.remove('hidden');
                document.getElementById('btnAiContinue').innerText = 'Acknowledge & Close';

                if (response.status === 'success' && response.verification) {
                    const status = response.verification.status;
                    const msg = response.verification.message;

                    document.getElementById('aiResultTitle').innerText = status;
                    document.getElementById('aiResultMessage').innerText = msg;

                    if (status.toLowerCase() === 'match') {
                        document.getElementById('aiResultIcon').innerText = '✅';
                        resultDiv.className = 'text-left mt-4 p-4 rounded-xl border border-emerald-500 bg-emerald-900/20';
                        document.getElementById('aiResultTitle').className = 'text-lg font-black text-emerald-400';
                    } else {
                        document.getElementById('aiResultIcon').innerText = '⚠️';
                        resultDiv.className = 'text-left mt-4 p-4 rounded-xl border border-orange-500 bg-orange-900/20';
                        document.getElementById('aiResultTitle').className = 'text-lg font-black text-orange-400';
                    }
                } else {
                    throw new Error(response.message || "Invalid AI Response from Server");
                }
            } catch (apiErr) {
                // Error Fallback
                document.getElementById('aiScanningLoader').classList.add('hidden');
                const resultDiv = document.getElementById('aiScanResult');
                resultDiv.classList.remove('hidden');
                resultDiv.className = 'text-left mt-4 p-4 rounded-xl border border-pink-500 bg-pink-900/20';
                
                document.getElementById('aiResultIcon').innerText = '❌';
                document.getElementById('aiResultTitle').innerText = 'Verification Failed';
                document.getElementById('aiResultTitle').className = 'text-lg font-black text-pink-400';
                document.getElementById('aiResultMessage').innerText = apiErr.message;
                
                document.getElementById('btnAiContinue').innerText = 'Close & Try Again';
                document.getElementById('btnAiContinue').classList.remove('hidden');
            }
        };
        
        reader.onerror = function (error) {
            console.error('File Error: ', error);
            alert("Error reading file! Please try uploading again.");
            closeAiScanner();
        };

    } catch (err) {
        alert("System error during scan initiation.");
        closeAiScanner();
    }
}


// ==========================================
// McDONALD'S / DOMINO'S KDS TV DISPLAY ENGINE
// Dedicated for Office TV - Focuses strictly on New / Active Orders (McDonald's / Domino's KDS)
// ==========================================
let activeTvTimelineFilter = 'all';

function setTvTimelineFilter(filter, btnElement) {
    activeTvTimelineFilter = filter;
    if (btnElement) {
        document.querySelectorAll('.tv-filter-btn').forEach(b => {
            b.className = "tv-filter-btn px-3 py-1 rounded-lg text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 transition-all";
        });
        btnElement.className = "tv-filter-btn px-3 py-1 rounded-lg text-xs font-black bg-indigo-600 text-white transition-all shadow-[0_0_10px_rgba(79,70,229,0.3)]";
    }
    renderTvKdsBoard();
}

function renderTvKdsBoard() {
    const urlParams = new URLSearchParams(window.location.search);
    const isTv = window.isTvMode || currentUserRole === 'TV' || urlParams.get('tv') === '1' || urlParams.get('mode') === 'tv';

    const tvScreen = document.getElementById('tvDisplayScreen');
    const staffArea = document.getElementById('staffDashboardArea');

    if (!isTv) {
        if (tvScreen) tvScreen.classList.add('hidden');
        if (staffArea) staffArea.classList.remove('hidden');
        return false;
    }

    if (staffArea) staffArea.classList.add('hidden');
    if (tvScreen) tvScreen.classList.remove('hidden');

    const allOrders = window.appData.rawArray || [];

    // Calculate the 5 specific metrics requested by user:
    // 1. Kitne Order Aaye (Total Orders)
    const totalOrdersCount = allOrders.length;
    // 2. Kitne Pending Hai (New and early pending stages 0-1)
    const pendingOrdersCount = allOrders.filter(o => !o.isFullyCompleted && (Number(o.completedStages) || 0) < 2).length;
    // 3. Kitne Process Hue (Stock / Invoicing stages 2 to 4)
    const processedCount = allOrders.filter(o => !o.isFullyCompleted && (Number(o.completedStages) || 0) >= 2 && (Number(o.completedStages) || 0) < 5).length;
    // 4. Kitne Dispatch Hue (Dispatched / Logistics stages 5 to 7)
    const dispatchedCount = allOrders.filter(o => !o.isFullyCompleted && (Number(o.completedStages) || 0) >= 5 && (Number(o.completedStages) || 0) < 8).length;
    // 5. Kitne Completed Hai (Delivered / Final rating / isFullyCompleted)
    const completedCount = allOrders.filter(o => o.isFullyCompleted || (Number(o.completedStages) || 0) >= 8).length;

    // Update KPI Counter Cards
    const elTotal = document.getElementById('tvMetricTotal');
    const elPending = document.getElementById('tvMetricPending');
    const elProcessed = document.getElementById('tvMetricProcessed') || document.getElementById('tvMetricBalance');
    const elDispatched = document.getElementById('tvMetricDispatched');
    const elCompleted = document.getElementById('tvMetricCompleted');

    if (elTotal) elTotal.innerText = totalOrdersCount;
    if (elPending) elPending.innerText = pendingOrdersCount;
    if (elProcessed) elProcessed.innerText = processedCount;
    if (elDispatched) elDispatched.innerText = dispatchedCount;
    if (elCompleted) elCompleted.innerText = completedCount;

    // Calculate Today's specific metrics requested by user:
    // "order completed parsent today and avrage order time"
    const todayOrders = allOrders.filter(o => {
        const b = (typeof getOrderRelativeDateBadge === 'function') ? getOrderRelativeDateBadge(o.date) : { isToday: false };
        return b.isToday;
    });

    const todayTotalCount = todayOrders.length;
    const todayPendingCount = todayOrders.filter(o => !o.isFullyCompleted && (Number(o.completedStages) || 0) < 2).length;
    const todayProcessedCount = todayOrders.filter(o => o.isFullyCompleted || (Number(o.completedStages) || 0) >= 2).length;
    const todayCompletedCount = todayOrders.filter(o => o.isFullyCompleted || (Number(o.completedStages) || 0) >= 8).length;
    const todayCompletionPercent = todayTotalCount > 0 ? Math.round((todayCompletedCount / todayTotalCount) * 100) : 0;

    let totalMinsElapsed = 0;
    let validTimeOrdersCount = 0;
    const nowTimeObj = new Date();

    todayOrders.forEach(o => {
        const d = (typeof parseCustomDate === 'function') ? parseCustomDate(o.date) : new Date(o.date);
        if (d && !isNaN(d.getTime()) && d._hasTime !== false) {
            const diffMs = Math.max(0, nowTimeObj.getTime() - d.getTime());
            const mins = Math.floor(diffMs / (1000 * 60));
            totalMinsElapsed += mins;
            validTimeOrdersCount++;
        }
    });

    const avgMins = validTimeOrdersCount > 0 ? Math.round(totalMinsElapsed / validTimeOrdersCount) : 0;
    const avgTimeFormatted = avgMins >= 60 ? (Math.floor(avgMins / 60) + 'h ' + (avgMins % 60) + 'm') : (avgMins + ' mins');

    // Update Today's Summary Strip & Badges
    const elTodaySummary = document.getElementById('tvTodaySummaryText');
    const elTodayTotal = document.getElementById('tvTodayBadgeTotal');
    const elTodayProcessed = document.getElementById('tvTodayBadgeProcessed');
    const elTodayPending = document.getElementById('tvTodayBadgePending');
    const elTodayPercent = document.getElementById('tvTodayBadgePercent');
    const elTodayAvgTime = document.getElementById('tvTodayBadgeAvgTime');

    if (elTodaySummary) {
        elTodaySummary.innerText = "Aaj " + todayTotalCount + " Order Aaye  |  " + todayProcessedCount + " Process Hue  |  " + todayPendingCount + " Abhi Pending  |  Completed: " + todayCompletionPercent + "%  |  Avg Time: " + avgTimeFormatted;
    }
    if (elTodayTotal) elTodayTotal.innerText = todayTotalCount;
    if (elTodayProcessed) elTodayProcessed.innerText = todayProcessedCount;
    if (elTodayPending) elTodayPending.innerText = todayPendingCount;
    if (elTodayPercent) elTodayPercent.innerText = todayCompletionPercent + "%";
    if (elTodayAvgTime) elTodayAvgTime.innerText = avgTimeFormatted;

    const elMTodayTotal = document.getElementById('tvMetricTodayTotal');
    const elMTodayPending = document.getElementById('tvMetricTodayPending');
    const elMTodayProcessed = document.getElementById('tvMetricTodayProcessed');
    if (elMTodayTotal) elMTodayTotal.innerText = "Aaj Aaye: " + todayTotalCount;
    if (elMTodayPending) elMTodayPending.innerText = "Aaj Pending: " + todayPendingCount;
    if (elMTodayProcessed) elMTodayProcessed.innerText = "Aaj Process: " + todayProcessedCount;

    const activeOrders = allOrders.filter(o => !o.isFullyCompleted && (Number(o.completedStages) || 0) < 8);
    
    // Apply quick timeline filter (Today, Yesterday, All)
    let filteredForTv = activeOrders;
    if (activeTvTimelineFilter === 'today') {
        filteredForTv = activeOrders.filter(o => {
            const b = getOrderRelativeDateBadge(o.date);
            return b.isToday;
        });
    } else if (activeTvTimelineFilter === 'yesterday') {
        filteredForTv = activeOrders.filter(o => {
            const b = getOrderRelativeDateBadge(o.date);
            return b.isYesterday;
        });
    }

        if (typeof isAudioEngineUnlocked !== 'undefined' && !isAudioEngineUnlocked) {
        if (typeof showTvAudioUnlockBanner === 'function') showTvAudioUnlockBanner();
    }
    window.currentTvFilteredOrders = filteredForTv;
    renderTvOrderCards(filteredForTv);

    if (typeof checkTvPendingOrdersSlaAlert === 'function') {
        checkTvPendingOrdersSlaAlert(allOrders);
    }

    if (!window._tvSlaTickInterval) {
        window._tvSlaTickInterval = setInterval(() => {
            const urlParams = new URLSearchParams(window.location.search);
            const isTv = window.isTvMode || (typeof currentUserRole !== 'undefined' && currentUserRole === 'TV') || urlParams.get('tv') === '1' || urlParams.get('mode') === 'tv';
            if (isTv) {
                if (typeof checkTvPendingOrdersSlaAlert === 'function') {
                    checkTvPendingOrdersSlaAlert(window.appData && window.appData.rawArray ? window.appData.rawArray : []);
                }
                if (window.currentTvFilteredOrders && typeof renderTvOrderCards === 'function') {
                    renderTvOrderCards(window.currentTvFilteredOrders);
                }
            }
        }, 15000);
    }
    return true;
}

function formatTvItemsHtml(order) {
    const rawItems = order.items || [];
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
        return '<div class="text-[11px] text-slate-400 italic py-1">Order details in mainframe...</div>';
    }

    // Filter out dealer comment and scheme notes from physical product lines
    const physicalItems = rawItems.filter(it => {
        const n = (it.name || it.productName || '').trim();
        return !n.match(/(?:DEALER NOTE|DEALER COMMENT|REMARK|NOTE|Discount|APPLIED:|Rewards Unlocked|FREE ITEM|SCHEME OFFER|SCHEME PRODUCTS|NO EXTRA DISCOUNT|0% Extra Disc)/i);
    });

    const displayItems = physicalItems.length > 0 ? physicalItems : rawItems;

    return displayItems.map((it, idx) => {
        const enriched = (typeof resolveProductDetails === 'function') ? resolveProductDetails(it) : it;
        const qty = Number(enriched.qty || it.qty || 1);
        const rate = Number(enriched.unitPrice || it.unitPrice || it.rate || it.price || 0);
        const total = Number(enriched.totalValue || (rate * qty) || it.totalValue || 0);
        const rateLabel = rate > 0 ? ('Rate: ₹' + rate.toLocaleString('en-IN')) : 'Rate: N/A';
        const totalLabel = total > 0 ? ('<span class="text-emerald-400 font-black text-xs bg-emerald-950/40 border border-emerald-500/30 px-2.5 py-1 rounded-lg">= ₹' + total.toLocaleString('en-IN') + '</span>') : '';

        return `
            <div class="flex justify-between items-center text-xs py-2 border-b border-slate-800/80 last:border-b-0 gap-2">
                <span class="inline-flex items-center gap-1.5 bg-indigo-950/80 text-indigo-200 px-2.5 py-1 rounded-lg font-black text-xs border border-indigo-500/30 shrink-0">
                    <span class="text-indigo-400 font-mono">#${idx + 1}</span>
                    <span class="text-white font-extrabold text-sm">Qty: ${qty}</span>
                </span>
                <span class="font-mono text-slate-300 text-right whitespace-nowrap text-xs shrink-0 flex items-center gap-2">
                    <span class="text-amber-400 font-bold bg-amber-950/40 border border-amber-500/30 px-2.5 py-1 rounded-lg text-xs">
                        ${rateLabel}
                    </span>
                    ${totalLabel}
                </span>
            </div>
        `;
    }).join('');
}

function getOrderDealerComment(order) {
    if (!order) return "";
    if (order.dealerComment && String(order.dealerComment).trim()) return String(order.dealerComment).trim();
    if (window._dealerCommentsCache && window._dealerCommentsCache[order.orderId]) {
        return window._dealerCommentsCache[order.orderId];
    }
    if (order.comment && String(order.comment).trim()) return String(order.comment).trim();
    if (order.notes && String(order.notes).trim()) return String(order.notes).trim();
    if (order.remarks && String(order.remarks).trim()) return String(order.remarks).trim();
    
    let comment = "";
    (order.items || []).forEach(it => {
        let name = (it.name || it.productName || "").trim();
        let m = name.match(/(?:DEALER NOTE|DEALER COMMENT|REMARK|NOTE):\s*([\s\S]*)/i);
        if (m) {
            comment = m[1] ? m[1].split(/\s*\|\s*(?:🎁|ℹ️|🎯|🔥|Bulk|UPI|Daily|COD|Cash)/)[0].trim() : name;
        }
    });
    if (comment && window._dealerCommentsCache) {
        window._dealerCommentsCache[order.orderId] = comment;
    }
    return comment;
}

function renderTvOrderCards(pendingOrders) {
    const grid = document.getElementById('tvOrderGrid');
    if (!grid) return;

    if (!pendingOrders || pendingOrders.length === 0) {
        grid.innerHTML = `
            <div class="col-span-full py-16 text-center">
                <div class="w-20 h-20 mx-auto rounded-3xl bg-emerald-950/60 border border-emerald-500/40 flex items-center justify-center text-4xl mb-4 shadow-[0_0_30px_rgba(16,185,129,0.3)]">
                    âœ“
                </div>
                <h3 class="text-2xl font-black text-white">All Orders Cleared & Ready!</h3>
                <p class="text-slate-400 text-sm mt-2 font-mono">Abhi koi pending order nahi hai. Naya order aate hi yahan live highlight hoga aur alarm bajega.</p>
                <div class="inline-flex items-center gap-2 mt-4 px-4 py-1.5 rounded-full bg-[#0B1121] border border-slate-700 text-xs text-indigo-300 font-bold">
                    <span class="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                    Standing By for Live Incoming Orders...
                </div>
            </div>
        `;
        return;
    }

    const sorted = [...pendingOrders].sort((a, b) => {
        // 1. Brand new incoming orders ALWAYS come first (Card #1)
        const isANew = (window.recentNewOrderIds && window.recentNewOrderIds.has(String(a.orderId))) ? 1 : 0;
        const isBNew = (window.recentNewOrderIds && window.recentNewOrderIds.has(String(b.orderId))) ? 1 : 0;
        if (isANew !== isBNew) return isBNew - isANew;

        // 2. Today's orders come before older backlog orders
        const badgeA = (typeof getOrderRelativeDateBadge === 'function') ? getOrderRelativeDateBadge(a.date) : { isToday: false, isYesterday: false };
        const badgeB = (typeof getOrderRelativeDateBadge === 'function') ? getOrderRelativeDateBadge(b.date) : { isToday: false, isYesterday: false };
        const aToday = badgeA.isToday ? 1 : 0;
        const bToday = badgeB.isToday ? 1 : 0;
        if (aToday !== bToday) return bToday - aToday;

        const aYest = badgeA.isYesterday ? 1 : 0;
        const bYest = badgeB.isYesterday ? 1 : 0;
        if (aYest !== bYest) return bYest - aYest;

        // 3. Stage 0 (fresh unstarted) orders come before in-progress
        const aFresh = (Number(a.completedStages || 0) === 0) ? 1 : 0;
        const bFresh = (Number(b.completedStages || 0) === 0) ? 1 : 0;
        if (aFresh !== bFresh) return bFresh - aFresh;

        // 4. Strict chronological descending (Newest timestamp first)
        const dateA = (typeof parseCustomDate === 'function') ? parseCustomDate(a.date) : new Date(a.date || 0);
        const dateB = (typeof parseCustomDate === 'function') ? parseCustomDate(b.date) : new Date(b.date || 0);
        const timeDiff = dateB.getTime() - dateA.getTime();
        if (timeDiff !== 0) return timeDiff;

        // 5. Fallback to order ID numeric sequence descending
        return String(b.orderId || '').localeCompare(String(a.orderId || ''));
    });

    grid.innerHTML = sorted.map(o => {
        const isBrandNew = (window.recentNewOrderIds && window.recentNewOrderIds.has(String(o.orderId))) || (o.completedStages === 0);
        const stageNum = Number(o.completedStages || 0);
        const stageNamesList = (typeof STAGE_NAMES !== 'undefined' && Array.isArray(STAGE_NAMES)) ? STAGE_NAMES : [];
        const stageLabel = (stageNum >= 0 && stageNum < stageNamesList.length) ? stageNamesList[stageNum] : ('Stage ' + stageNum);
        const totalVal = Number(o.totalAmount || o.orderTotal || o.totalValue || 0);
        const isVip = Boolean(o.isVIP);
        const dealerComment = getOrderDealerComment(o);
        const dateBadge = getOrderRelativeDateBadge(o.date);

        const rawItems = o.items || [];
        const totalOrderQty = rawItems.reduce((acc, it) => {
            const q = parseInt(it.qty || it.quantity || 1, 10);
            return acc + (isNaN(q) || q <= 0 ? 1 : q);
        }, 0) || Number(o.itemsCount || 1);

        const orderDateObj = (typeof parseCustomDate === 'function') ? parseCustomDate(o.date) : new Date(o.date || Date.now());
        let formattedTime = "N/A";
        if (orderDateObj && !isNaN(orderDateObj.getTime()) && orderDateObj._hasTime !== false) {
            let hours = orderDateObj.getHours();
            let ampm = hours >= 12 ? 'PM' : 'AM';
            hours = hours % 12;
            hours = hours ? hours : 12;
            let mins = String(orderDateObj.getMinutes()).padStart(2, '0');
            formattedTime = hours + '.' + mins + ' ' + ampm;
        }

        const nowTime = new Date();
        const diffInMs = Math.max(0, nowTime.getTime() - orderDateObj.getTime());
        const elapsedHours = Math.floor(diffInMs / (1000 * 60 * 60));
        const elapsedMins = Math.floor((diffInMs % (1000 * 60 * 60)) / (1000 * 60));
        let timeAgoText = elapsedHours > 0 ? (elapsedHours + 'h ' + elapsedMins + 'm pehle') : (elapsedMins + ' min pehle');

        const slaInfo = (typeof getOrderTvSlaInfo === 'function') ? getOrderTvSlaInfo(o) : {
            isPending: false, label: '1 Hr Target', timeText: '1 Hr Target', progressPct: 0,
            sideBadgeClass: 'bg-cyan-950/90 text-cyan-300 border-cyan-500/50',
            containerBorderClass: 'border-slate-800',
            timeTextColor: 'text-cyan-300', progressColor: 'bg-cyan-400', dotClass: 'bg-cyan-400',
            isWarning: false, isBreached: false
        };

        const cardBorderClass = slaInfo.isBreached
            ? "border-4 border-red-500 shadow-[0_0_40px_rgba(239,68,68,0.9)] bg-gradient-to-br from-[#2c0808] via-[#131C31] to-[#0B1121] scale-[1.02] animate-pulse"
            : (slaInfo.isWarning
                ? "border-2 border-amber-400 shadow-[0_0_25px_rgba(245,158,11,0.7)] bg-[#1e1507] hover:border-amber-300"
                : (isBrandNew
                    ? "border-4 border-amber-400 shadow-[0_0_50px_rgba(245,158,11,0.9)] bg-gradient-to-br from-[#2c1c08] via-[#131C31] to-[#0B1121] scale-[1.02] animate-pulse"
                    : (stageNum >= 5 
                        ? "border border-sky-500/50 bg-[#131C31] shadow-xl hover:border-sky-400" 
                        : (stageNum >= 2 
                            ? "border border-purple-500/50 bg-[#131C31] shadow-xl hover:border-purple-400" 
                            : "border border-amber-500/40 bg-[#131C31] shadow-xl hover:border-amber-400"))));

        const highlightBadge = isBrandNew
            ? `<div class="bg-gradient-to-r from-red-600 via-amber-500 to-yellow-400 text-white text-xs px-3 py-1 rounded-full font-black uppercase tracking-wider animate-bounce shadow-[0_0_20px_#f59e0b] flex items-center gap-1.5 shrink-0">
                 <span>ðŸš¨</span> NAYAA ORDER
               </div>`
            : (stageNum >= 5 
                ? `<div class="bg-sky-950/80 text-sky-300 border border-sky-500/50 text-[10px] px-2.5 py-1 rounded-full font-black uppercase tracking-wider shrink-0 flex items-center gap-1">
                     <span>ðŸ“¦</span> DISPATCHED
                   </div>`
                : (stageNum >= 2 
                    ? `<div class="bg-purple-950/80 text-purple-300 border border-purple-500/50 text-[10px] px-2.5 py-1 rounded-full font-black uppercase tracking-wider shrink-0 flex items-center gap-1">
                         <span>âš™ï¸</span> PROCESS ME
                       </div>`
                    : `<div class="bg-amber-950/80 text-amber-300 border border-amber-500/50 text-[10px] px-2.5 py-1 rounded-full font-black uppercase tracking-wider shrink-0 flex items-center gap-1">
                         <span>â³</span> PENDING
                       </div>`));

        return `
            <div onclick="openModal('${o.orderId}')" class="${cardBorderClass} rounded-2xl p-5 flex flex-col justify-between transition-all cursor-pointer relative overflow-hidden group">
                ${isBrandNew ? `<div class="absolute -top-10 -right-10 w-28 h-28 bg-amber-500/25 blur-2xl rounded-full pointer-events-none"></div>` : ''}
                
                <div>
                    <div class="flex items-start justify-between gap-2 pb-3 border-b border-slate-800">
                        <div>
                            <div class="flex items-center gap-2">
                                <span class="text-lg md:text-xl font-black text-white font-mono tracking-tight break-all" title="${o.orderId}">${o.orderId}</span>
                                ${isVip ? `<span class="bg-red-500 text-white text-[9px] px-1.5 py-0.5 rounded font-black animate-pulse">VIP</span>` : ''}
                            </div>
                            <div class="mt-1.5 flex items-center gap-1.5 flex-wrap">
                                <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black border ${dateBadge.badgeClass}">
                                    <span class="w-1.5 h-1.5 rounded-full ${dateBadge.dotColor} ${dateBadge.isToday ? 'animate-ping' : ''}"></span>
                                    ${dateBadge.subText}
                                </span>
                            </div>
                        </div>
                        <div class="flex flex-col items-end gap-1.5 shrink-0">
                            ${highlightBadge}
                            <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black border ${slaInfo.sideBadgeClass}">
                                <span class="w-1.5 h-1.5 rounded-full ${slaInfo.dotClass}"></span>
                                <span>${slaInfo.label}</span>
                            </span>
                        </div>
                    </div>

                    <div class="mt-3">
                        <div class="text-lg md:text-xl font-black text-indigo-300 leading-snug line-clamp-1" title="${o.shopName}">
                            ${o.shopName || 'Dealer Shop'}
                        </div>
                        <div class="text-xs text-slate-400 font-medium flex items-center justify-between mt-1">
                            <span>ðŸ“ž ${o.phone || 'No Phone'}</span>
                            <span class="text-xs font-black uppercase text-purple-400">${o.paymentMode || 'COD'}</span>
                        </div>
                    </div>

                    ${dealerComment ? `
                    <div class="mt-2.5 p-2.5 bg-amber-950/40 border border-amber-500/40 rounded-xl text-amber-300 text-xs font-semibold flex items-start gap-2 shadow-sm">
                        <span class="text-base leading-none shrink-0">ðŸ’¬</span>
                        <div class="overflow-hidden">
                            <span class="text-amber-400 uppercase text-[9px] font-black tracking-wider block">Dealer Comment:</span>
                            <span class="text-amber-100 font-medium break-words leading-tight whitespace-pre-line">${dealerComment}</span>
                        </div>
                    </div>
                    ` : ''}

                    <!-- CURRENT PENDING TASK BANNER (VISIBLE UNTIL COMPLETED) -->
                    <div class="mt-3 p-3 rounded-2xl bg-[#0B1121]/95 border border-slate-800 flex flex-col gap-2.5 shadow-inner">
                        <div class="flex items-center justify-between text-xs flex-wrap gap-2 pb-2 border-b border-slate-800/80">
                            <div class="flex items-center gap-1.5">
                                <span class="text-indigo-400 font-bold text-xs flex items-center gap-1">
                                    <span>ðŸ•’</span> Order Time:
                                </span>
                                <span class="text-white font-mono font-black text-xs bg-indigo-950/90 border border-indigo-500/40 px-2.5 py-0.5 rounded-lg shadow-sm">
                                    ${formattedTime}
                                </span>
                            </div>
                            <div class="flex items-center gap-1.5">
                                <span class="text-amber-400 font-bold text-xs flex items-center gap-1">
                                    <span>â±ï¸</span> Kitna Time Hua:
                                </span>
                                <span class="text-amber-300 font-mono font-black text-xs bg-amber-950/90 border border-amber-500/40 px-2.5 py-0.5 rounded-lg shadow-sm">
                                    ${timeAgoText}
                                </span>
                            </div>
                        </div>

                        <!-- HIGHLIGHTED PENDING TASK -->
                        <div class="p-2.5 rounded-xl bg-gradient-to-r from-[#0d1424] to-[#131C31] border border-indigo-500/40 flex items-center justify-between text-xs">
                            <div class="flex items-center gap-1.5 font-bold">
                                <span class="text-amber-400 font-black flex items-center gap-1">
                                    <span class="w-2 h-2 rounded-full ${stageNum >= 5 ? 'bg-sky-400' : (stageNum >= 2 ? 'bg-purple-400' : 'bg-amber-400 animate-ping')}"></span>
                                    PENDING TASK:
                                </span>
                                <span class="text-white font-extrabold uppercase bg-indigo-950/90 px-2 py-0.5 rounded-lg border border-indigo-400/30">
                                    ${stageLabel} (Step ${stageNum + 1}/${STAGE_NAMES.length})
                                </span>
                            </div>
                            <span class="text-indigo-300 font-mono text-[11px] font-bold">
                                Total: <strong class="text-white">${totalOrderQty} Qty</strong>
                            </span>
                        </div>

                        <!-- CLEAN 1-HOUR SLA COUNTDOWN PROGRESS BAR -->
                        <div class="p-2.5 rounded-xl bg-[#070c18] border ${slaInfo.containerBorderClass} transition-all">
                            <div class="flex items-center justify-between text-[11px] font-bold">
                                <span class="flex items-center gap-1.5 text-slate-300">
                                    <span class="w-2 h-2 rounded-full ${slaInfo.dotClass}"></span>
                                    <span class="font-extrabold text-white text-[11px]">1-Hour SLA Target</span>
                                </span>
                                <span class="${slaInfo.timeTextColor} font-mono font-black text-xs">
                                    ${slaInfo.timeText}
                                </span>
                            </div>
                            <div class="w-full bg-slate-800/80 h-1.5 rounded-full overflow-hidden mt-1.5 flex">
                                <div class="${slaInfo.progressColor} h-full transition-all duration-500" style="width: ${slaInfo.progressPct}%"></div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="mt-4 pt-3 border-t border-slate-800">
                    <div class="flex items-center justify-between text-xs mb-2">
                        <span class="text-slate-400 font-bold flex items-center gap-1.5 truncate max-w-[55%]">
                            <span class="w-2 h-2 rounded-full shrink-0 ${stageNum >= 5 ? 'bg-sky-400' : (stageNum >= 2 ? 'bg-purple-400' : 'bg-amber-400')}"></span>
                            <span class="truncate">${stageLabel}</span>
                        </span>
                        <div class="text-right">
                            <div class="text-[10px] font-mono text-slate-400 font-bold">Total Qty: <span class="text-indigo-300 font-black">${totalOrderQty} Pcs</span></div>
                            <span class="text-lg md:text-xl font-black text-emerald-400 font-mono">
                                â‚¹${totalVal.toLocaleString('en-IN')}
                            </span>
                        </div>
                    </div>

                    <div class="w-full bg-slate-800 h-2 rounded-full overflow-hidden flex">
                        <div class="bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-400 h-full transition-all duration-500" style="width: ${Math.max(10, ((stageNum + 1) / STAGE_NAMES.length) * 100)}%;"></div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}




// Alias for backwards compatibility
window.renderTvDisplayScreen = renderTvKdsBoard;
// ==========================================
// UPI PAYMENT SCREENSHOT VIEWER & LIGHTBOX
// ==========================================
window.loadUpiScreenshotIntoModal = async function(order) {
    const box = document.getElementById('modalUpiScreenshotContainer');
    if (!box) return;

    let sUrl = (typeof window.fetchOrderScreenshot === 'function') 
        ? await window.fetchOrderScreenshot(order.orderId) 
        : (order.screenshotUrl || '');

    if (!currentActiveOrder || currentActiveOrder.orderId !== order.orderId) return;

    if (sUrl && sUrl.includes('http')) {
        let driveMatch = sUrl.match(/\/d\/(.*?)\//) || sUrl.match(/id=([a-zA-Z0-9_-]+)/);
        let driveId = driveMatch ? driveMatch[1] : '';
        let thumbUrl = driveId ? `https://drive.google.com/thumbnail?id=${driveId}&sz=w1000` : sUrl;

        box.innerHTML = `
            <div class="space-y-3">
                <div class="flex items-center justify-between bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg text-emerald-800 text-xs font-black">
                    <span class="flex items-center gap-1.5"><span>✅</span> Screenshot Uploaded by Dealer</span>
                    <span>Total: ₹${order.totalValue || '0'}</span>
                </div>
                <div class="relative group rounded-xl overflow-hidden border border-slate-200 bg-slate-900 cursor-pointer shadow-xs max-h-72 flex items-center justify-center" onclick="window.showUpiScreenshotModal('${order.orderId}')">
                    <img src="${thumbUrl}" alt="UPI Payment Screenshot" class="w-full max-h-72 object-contain bg-white">
                    <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <span class="bg-purple-600 text-white font-black text-xs px-3.5 py-2 rounded-xl shadow-lg flex items-center gap-1.5">
                            <span>🔍</span> Click for Fullscreen Zoom
                        </span>
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-2">
                    <button type="button" onclick="window.showUpiScreenshotModal('${order.orderId}')" class="bg-purple-600 hover:bg-purple-700 text-white font-black py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-xs transition-all active:scale-95">
                        <span>🔍</span> Full Screen View
                    </button>
                    <a href="${sUrl}" target="_blank" class="bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-2xs transition-all text-center">
                        <span>↗</span> Open in Drive
                    </a>
                </div>
                <div class="p-2.5 bg-purple-50 rounded-lg border border-purple-100 text-[10px] text-purple-900 font-bold">
                    💡 <b>Verification Checklist:</b> Step 1 (Balance Check) confirm karne se pehle screenshot ka <b>UTR / Ref No.</b> apne Bank Statement me verify karein.
                </div>
            </div>
        `;
    } else {
        let cleanPhone = (order.phone || "").toString().replace(/\D/g, '');
        if (cleanPhone.length === 10) cleanPhone = '91' + cleanPhone;
        let waText = encodeURIComponent(`Namaste ${order.shopName},\n\nAapka order ${order.orderId} (Rakam: ₹${order.totalValue}) prapt hua hai. Kripya iska UPI Payment Screenshot yahan WhatsApp par share karein taki hum dispatch process aage bada sakein.\n\n- Yash Marketing`);
        let waUrl = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${waText}`;

        box.innerHTML = `
            <div class="p-3.5 bg-amber-50 border border-amber-200 rounded-xl space-y-2.5">
                <div class="flex items-start gap-2">
                    <span class="text-base text-amber-600">⚠️</span>
                    <div class="text-xs font-bold text-amber-900">
                        <p class="font-extrabold text-amber-950">Payment Screenshot Upload Nahi Mila</p>
                        <p class="text-[10px] text-amber-800 font-medium mt-0.5">Dealer ne screenshot upload nahi kiya tha ya network drop hua tha. Dealer se direct WhatsApp par screenshot mangwayein:</p>
                    </div>
                </div>
                <div class="pt-1">
                    <a href="${waUrl}" target="_blank" class="w-full bg-[#25D366] hover:bg-[#128C7E] text-white font-black py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-xs transition-all active:scale-95 text-center">
                        <span>📲</span> WhatsApp pe Dealer se Screenshot Mangein
                    </a>
                </div>
            </div>
        `;
    }
};

window.showUpiScreenshotModal = async function(orderId) {
    let order = (window.appData && window.appData.orders) ? window.appData.orders[orderId] : (window.currentActiveOrder && window.currentActiveOrder.orderId === orderId ? window.currentActiveOrder : null);
    if (!order) return;

    let sUrl = (typeof window.fetchOrderScreenshot === 'function') 
        ? await window.fetchOrderScreenshot(orderId) 
        : (order.screenshotUrl || '');

    if (!sUrl || !sUrl.includes('http')) {
        let cleanPhone = (order.phone || "").toString().replace(/\D/g, '');
        if (cleanPhone.length === 10) cleanPhone = '91' + cleanPhone;
        let waText = encodeURIComponent(`Namaste ${order.shopName},\n\nAapka order ${order.orderId} (Rakam: ₹${order.totalValue}) ka UPI Payment Screenshot bhejiye.\n\n- Yash Marketing`);
        window.open(`https://api.whatsapp.com/send?phone=${cleanPhone}&text=${waText}`, '_blank');
        return;
    }

    let driveMatch = sUrl.match(/\/d\/(.*?)\//) || sUrl.match(/id=([a-zA-Z0-9_-]+)/);
    let driveId = driveMatch ? driveMatch[1] : '';
    let fullImgUrl = driveId ? `https://drive.google.com/thumbnail?id=${driveId}&sz=w1600` : sUrl;

    let modal = document.getElementById('upiScreenshotLightbox');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'upiScreenshotLightbox';
        document.body.appendChild(modal);
    }

    modal.className = 'fixed inset-0 z-[99999] bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-3 animate-fade-in';
    modal.innerHTML = `
        <div class="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
            <!-- Header -->
            <div class="p-3.5 bg-slate-900 text-white flex items-center justify-between shrink-0">
                <div class="flex items-center gap-2">
                    <span class="text-lg">💳</span>
                    <div>
                        <h3 class="text-xs font-black uppercase tracking-wider">${order.shopName}</h3>
                        <p class="text-[10px] text-purple-300 font-mono">${order.orderId} | ₹${order.totalValue || '0'}</p>
                    </div>
                </div>
                <button onclick="window.closeUpiScreenshotModal()" class="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold flex items-center justify-center text-sm transition-colors">✕</button>
            </div>
            <!-- Image Area -->
            <div class="flex-1 overflow-auto p-3 bg-slate-100 flex items-center justify-center min-h-[300px]">
                <img src="${fullImgUrl}" alt="UPI Slip" class="max-w-full max-h-[65vh] object-contain rounded-lg shadow border border-slate-300 bg-white">
            </div>
            <!-- Footer Controls -->
            <div class="p-3 bg-white border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
                <a href="${sUrl}" target="_blank" class="text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-2 rounded-xl border border-slate-300 flex items-center gap-1.5 transition-all">
                    <span>↗</span> Open in Google Drive
                </a>
                <button onclick="window.closeUpiScreenshotModal()" class="bg-purple-600 hover:bg-purple-700 text-white font-black text-xs px-5 py-2 rounded-xl shadow-xs transition-all active:scale-95">
                    Close Preview
                </button>
            </div>
        </div>
    `;
    modal.onclick = function(e) {
        if (e.target === modal) window.closeUpiScreenshotModal();
    };
};

window.closeUpiScreenshotModal = function() {
    let modal = document.getElementById('upiScreenshotLightbox');
    if (modal) modal.remove();
};

window.selectStage8Handover = function(mode) {
    const btnStaff = document.getElementById('stage8BtnStaff');
    const btnDealer = document.getElementById('stage8BtnDealer');
    const dealerBox = document.getElementById('stage8DealerBox');
    if (!btnStaff || !btnDealer) return;

    if (mode === 'dealer') {
        btnDealer.className = "py-2.5 px-3 rounded-xl border-2 border-emerald-600 bg-emerald-50 text-emerald-800 font-black text-xs flex items-center justify-center gap-1 shadow-2xs";
        btnStaff.className = "py-2.5 px-3 rounded-xl border-2 border-slate-200 bg-white text-slate-700 font-bold text-xs flex items-center justify-center gap-1";
        if (dealerBox) dealerBox.classList.remove('hidden');
    } else {
        btnStaff.className = "py-2.5 px-3 rounded-xl border-2 border-blue-600 bg-blue-50 text-blue-700 font-black text-xs flex items-center justify-center gap-1 shadow-2xs";
        btnDealer.className = "py-2.5 px-3 rounded-xl border-2 border-slate-200 bg-white text-slate-700 font-bold text-xs flex items-center justify-center gap-1";
        if (dealerBox) dealerBox.classList.add('hidden');
    }
};

// ==========================================
// STEP 10: PAYMENT COLLECTION HANDLERS
// ==========================================
window.onStage10PayModeChange = function() {
    const modeEl = document.querySelector('input[name="stage10PayMode"]:checked');
    const providersRow = document.getElementById('stage10OnlineProviders');
    if (providersRow) {
        if (modeEl && modeEl.value === 'Online') {
            providersRow.classList.remove('hidden');
        } else {
            providersRow.classList.add('hidden');
        }
    }
};

window.setStage10Provider = function(provider) {
    const refInput = document.getElementById('stage10Ref');
    if (refInput) {
        const cur = refInput.value.trim();
        refInput.value = cur ? provider + ' - ' + cur : provider + ' ';
        refInput.focus();
    }
};

window.submitStage10Payment = async function(orderId) {
    const order = (window.appData && window.appData.orders && window.appData.orders[orderId]) || currentActiveOrder;
    if (!order) {
        alert("Order data not found.");
        return;
    }

    const modeEl = document.querySelector('input[name="stage10PayMode"]:checked');
    const mode = modeEl ? modeEl.value : 'Cash';
    const amount = Number(document.getElementById('stage10Amount')?.value || 0);
    const ref = (document.getElementById('stage10Ref')?.value || '').trim();
    const btn = document.getElementById('submitBtn_10');
    const statusLabel = document.getElementById('status_10');

    if (!amount || amount <= 0) {
        alert("Kripya sahi Amount (₹) darj karein!");
        return;
    }

    if (!queuedFiles || queuedFiles.length === 0) {
        alert("Payment Proof Photo (Screenshot ya Cash bundle photo) upload karna zaroori hai!");
        return;
    }

    if (btn && btn.disabled) return;

    try {
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '⏳ Uploading Proof & Recording Payment...';
            btn.classList.add('opacity-70', 'cursor-not-allowed');
        }
        if (statusLabel) {
            statusLabel.innerText = "⏳ Processing Payment Proof...";
            statusLabel.className = "text-[10px] font-black tracking-widest mt-3 text-blue-600 block animate-pulse text-center uppercase";
            statusLabel.classList.remove('hidden');
        }

        const convertFile = async (f) => {
            if (f && f.base64 && f.base64.length > 50) {
                return { name: f.name || "payment_proof.jpg", mimeType: f.mimeType || "image/jpeg", base64: f.base64 };
            }
            if (f.type && (f.type.startsWith('image/') || f.name.match(/\.(jpe?g|png|webp|heic)$/i)) && typeof compressImage === 'function') {
                return await compressImage(f);
            }
            return typeof getBase64 === 'function' ? await getBase64(f) : { name: f.name || "payment_proof.jpg", mimeType: f.type || 'image/jpeg', base64: '' };
        };

        const converted = await Promise.all(queuedFiles.map(convertFile));
        const validFiles = converted.filter(f => f && f.base64 && f.base64.length > 50);
        if (validFiles.length === 0) {
            throw new Error("Payment proof image empty thi. Kripya dubara photo select karein.");
        }

        const payload = {
            action: 'recordPayment',
            orderId: order.orderId,
            shopName: order.shopName || 'Dealer',
            amount: amount,
            mode: mode,
            ref: ref,
            staffName: currentUserName || 'Staff',
            files: validFiles
        };

        await gasRequest(payload);

        const paymentRecord = {
            id: 'PAY-' + Date.now(),
            orderId: order.orderId,
            shopName: order.shopName || 'Dealer',
            phone: order.phone || '',
            mode: mode,
            amount: amount,
            ref: ref,
            staff: currentUserName || 'Staff',
            timestamp: new Date().toISOString()
        };

        try {
            localStorage.setItem('ym_stage10_paid_' + order.orderId, JSON.stringify(paymentRecord));
            const existingList = JSON.parse(localStorage.getItem('ym_collected_payments') || '[]');
            existingList.unshift(paymentRecord);
            localStorage.setItem('ym_collected_payments', JSON.stringify(existingList.slice(0, 100)));
        } catch(storageErr) {}

        queuedFiles = [];
        if (typeof showNotification === 'function') {
            showNotification("STEP 10 COMPLETE", `Payment ₹${amount} recorded for ${order.orderId}!`);
        }

        if (typeof openModal === 'function') {
            openModal(order.orderId);
        }

        setTimeout(() => {
            if (confirm("Payment Recorded! Kya aap Dealer ko WhatsApp payment receipt bhejna chahte hain?")) {
                const cleanPhone = String(order.phone || '').replace(/[^0-9]/g, '');
                const num = cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone;
                const msg = '*PAYMENT RECEIPT - YASH MARKETING*\n\n*Dealer:* ' + (order.shopName || 'Dealer') + '\n*Order ID:* ' + order.orderId + '\n*Amount Received:* ₹' + amount + '\n*Payment Mode:* ' + mode + (ref ? '\n*Ref / UTR:* ' + ref : '') + '\n*Collected By:* ' + (currentUserName || 'Staff') + '\n*Date & Time:* ' + new Date().toLocaleString() + '\n\n_Dhanyawad! Payment successfully recorded in Yash Marketing OS._';
                const targetUrl = num ? 'https://api.whatsapp.com/send?phone=' + num + '&text=' + encodeURIComponent(msg) : 'https://api.whatsapp.com/send?text=' + encodeURIComponent(msg);
                window.open(targetUrl, '_blank');
            }
        }, 300);

    } catch (err) {
        console.error("Step 10 Payment Error:", err);
        alert("Payment Submit Notice: " + (err.message || "Network error. Please retry."));
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<span>☁️</span> Submit Payment & Complete Step 10';
            btn.classList.remove('opacity-70', 'cursor-not-allowed');
        }
        if (statusLabel) statusLabel.classList.add('hidden');
    }
};

window.activateStage6DealerPickup = function() {
    const rSel = document.getElementById('runnerSelect');
    const tSel = document.getElementById('transportSelect');
    const box = document.getElementById('dealerPickupBox');
    const nameInput = document.getElementById('dealerPersonName');
    if (rSel) rSel.value = 'Dealer Khud Aaya (Self Pickup)';
    if (tSel) tSel.value = 'Hand Delivery (Counter Handover)';
    if (box) box.classList.remove('hidden');
    if (nameInput) nameInput.focus();
};

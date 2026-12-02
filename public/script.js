document.addEventListener("DOMContentLoaded", () => {
    // ==========================================
    // 1. STATE & TOAST HELPER
    // ==========================================
    let cart = JSON.parse(localStorage.getItem("bliss_cart")) || [];
    let wishlist = JSON.parse(localStorage.getItem("bliss_wishlist")) || [];

    const cartCountEl = document.getElementById("cart-count");
    const wishlistCountEl = document.getElementById("wishlist-count");
    const cartDrawer = document.getElementById("cart-drawer");
    const cartOverlay = document.getElementById("cart-overlay");
    const cartItemsContainer = document.getElementById("cart-items");
    const cartTotalPriceEl = document.getElementById("cart-total-price");
    const toastEl = document.getElementById("toast");

    // Close mobile hamburger menu when a navigation link is tapped
    const menuToggler = document.getElementById("toggler");
    document.querySelectorAll("header .navbar a").forEach(link => {
        link.addEventListener("click", () => {
            if (menuToggler) menuToggler.checked = false;
        });
    });

    // ==========================================
    // WISHLIST DRAWER LOGIC
    // ==========================================
    const wishlistDrawer = document.getElementById("wishlist-drawer");
    const wishlistItemsContainer = document.getElementById("wishlist-items");

    function renderWishlist() {
        wishlistCountEl.textContent = wishlist.length;
        if (wishlist.length === 0) {
            wishlistItemsContainer.innerHTML = `<p class="empty-msg">Your wishlist is currently empty.</p>`;
            return;
        }

        wishlistItemsContainer.innerHTML = wishlist.map((name, index) => {
            const productCard = Array.from(document.querySelectorAll(".products .box"))
                .find(box => box.dataset.name === name);
            const price = productCard ? parseFloat(productCard.dataset.price) : 799;
            const img = productCard ? productCard.dataset.img : "img/28db72a3bb31b33c26781d1c0a70e70b.jpg";

            return `
                <div class="cart-item">
                    <img src="${img}" alt="${name}">
                    <div class="cart-item-info">
                        <h4>${name}</h4>
                        <p>₹${price.toLocaleString("en-IN")}</p>
                        <button class="note-chip" onclick="moveWishToCart('${name}', '${price}', '${img}')">+ Add to Cart</button>
                    </div>
                    <i class='bx bx-trash remove-item' onclick="removeFromWishlist(${index})"></i>
                </div>
            `;
        }).join("");
    }

    window.removeFromWishlist = (index) => {
        const removedName = wishlist[index];
        wishlist.splice(index, 1);
        localStorage.setItem("bliss_wishlist", JSON.stringify(wishlist));
        document.querySelectorAll(".products .box").forEach(box => {
            if (box.dataset.name === removedName) {
                box.querySelector(".wishlist-action").classList.remove("liked");
            }
        });
        renderWishlist();
    };

    window.moveWishToCart = (name, price, img) => {
        addToCart(name, price, img);
        wishlistDrawer.classList.remove("active");
        cartOverlay.classList.remove("active");
    };

    document.getElementById("wishlist-btn").addEventListener("click", () => {
        renderWishlist();
        wishlistDrawer.classList.add("active");
        cartOverlay.classList.add("active");
    });

    function closeWishlistDrawer() {
        wishlistDrawer.classList.remove("active");
        cartOverlay.classList.remove("active");
    }

    document.getElementById("close-wishlist").addEventListener("click", closeWishlistDrawer);
    cartOverlay.addEventListener("click", closeWishlistDrawer);

    document.getElementById("move-all-to-cart-btn").addEventListener("click", () => {
        if (wishlist.length === 0) {
            showToast("Your wishlist is empty!");
            return;
        }
        wishlist.forEach(name => {
            const productCard = Array.from(document.querySelectorAll(".products .box"))
                .find(box => box.dataset.name === name);
            if (productCard) {
                addToCart(name, productCard.dataset.price, productCard.dataset.img);
            }
        });
        closeWishlistDrawer();
    });

    renderWishlist();

    function showToast(message) {
        toastEl.textContent = message;
        toastEl.classList.add("show");
        setTimeout(() => toastEl.classList.remove("show"), 2600);
    }

    // ==========================================
    // 2. SHOPPING CART & WISHLIST
    // ==========================================
    function renderCart() {
        localStorage.setItem("bliss_cart", JSON.stringify(cart));
        const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
        const totalPrice = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

        cartCountEl.textContent = totalQty;
        cartTotalPriceEl.textContent = "₹" + totalPrice.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        document.getElementById("checkout-final-total").textContent = "₹" + totalPrice.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

        if (cart.length === 0) {
            cartItemsContainer.innerHTML = `<p class="empty-msg">Your cart is currently empty.</p>`;
            return;
        }

        cartItemsContainer.innerHTML = cart.map((item, index) => `
            <div class="cart-item">
                <img src="${item.img}" alt="${item.name}">
                <div class="cart-item-info">
                    <h4>${item.name}</h4>
                    ${item.note ? `<small>💌 "${item.note}"</small>` : ""}
                    <p>₹${item.price.toLocaleString("en-IN")}</p>
                    <div class="qty-controls">
                        <button onclick="updateQty(${index}, -1)">-</button>
                        <span>${item.qty}</span>
                        <button onclick="updateQty(${index}, 1)">+</button>
                    </div>
                </div>
                <i class='bx bx-trash remove-item' onclick="removeFromCart(${index})"></i>
            </div>
        `).join("");
    }

    window.updateQty = (index, change) => {
        cart[index].qty += change;
        if (cart[index].qty <= 0) cart.splice(index, 1);
        renderCart();
    };

    window.removeFromCart = (index) => {
        cart.splice(index, 1);
        renderCart();
    };

    function addToCart(name, price, img, note = "") {
        const existing = cart.find(item => item.name === name && item.note === note);
        if (existing) {
            existing.qty += 1;
        } else {
            cart.push({ name, price: parseFloat(price), img, qty: 1, note });
        }
        renderCart();
        showToast(`${name} added to your cart!`);
    }

    // Bind Product Cards
    document.querySelectorAll(".products .box").forEach(box => {
        const name = box.dataset.name;
        const price = parseFloat(box.dataset.price);
        const img = box.dataset.img;
        const wishBtn = box.querySelector(".wishlist-action");

        if (wishlist.includes(name)) wishBtn.classList.add("liked");

        box.querySelector(".add-to-cart").addEventListener("click", () => {
            addToCart(name, price, img);
        });

        wishBtn.addEventListener("click", () => {
            if (wishlist.includes(name)) {
                wishlist = wishlist.filter(item => item !== name);
                wishBtn.classList.remove("liked");
                showToast(`Removed ${name} from wishlist`);
            } else {
                wishlist.push(name);
                wishBtn.classList.add("liked");
                showToast(`Saved ${name} to wishlist!`);
            }
            localStorage.setItem("bliss_wishlist", JSON.stringify(wishlist));
            wishlistCountEl.textContent = wishlist.length;
        });

        box.querySelector(".quick-view").addEventListener("click", () => {
            const modalBody = document.getElementById("product-modal-body");
            modalBody.innerHTML = `
                <img src="${img}" alt="${name}">
                <div class="modal-details">
                    <h2>${name}</h2>
                    <div class="modal-price">₹${price.toLocaleString("en-IN")}</div>
                    <p><strong>Flowers Included:</strong> ${box.dataset.flowers}</p>
                    <p><strong>Bouquet Size:</strong> ${box.dataset.size}</p>
                    <p><strong>Care Tip:</strong> ${box.dataset.care}</p>
                    <button class="btn" id="modal-add-btn">Add to Cart</button>
                </div>
            `;
            document.getElementById("product-modal").classList.add("active");
            document.getElementById("modal-add-btn").addEventListener("click", () => {
                addToCart(name, price, img);
                document.getElementById("product-modal").classList.remove("active");
            });
        });
    });

    // Cart Drawer Controls
    document.getElementById("cart-btn").addEventListener("click", () => {
        cartDrawer.classList.add("active");
        cartOverlay.classList.add("active");
    });

    function closeCartDrawer() {
        cartDrawer.classList.remove("active");
        cartOverlay.classList.remove("active");
    }

    document.getElementById("close-cart").addEventListener("click", closeCartDrawer);
    cartOverlay.addEventListener("click", closeCartDrawer);

    // Search & Category Filtering
    const searchInput = document.getElementById("search-input");
    const filterBtns = document.querySelectorAll(".filter-btn");
    let activeCategory = "all";

    function filterProducts() {
        const query = searchInput.value.toLowerCase();
        document.querySelectorAll(".products .box").forEach(box => {
            const name = box.dataset.name.toLowerCase();
            const flowers = box.dataset.flowers.toLowerCase();
            const category = box.dataset.category;
            const matchesSearch = name.includes(query) || flowers.includes(query);
            const matchesCategory = activeCategory === "all" || category === activeCategory;
            box.style.display = matchesSearch && matchesCategory ? "block" : "none";
        });
    }

    searchInput.addEventListener("input", filterProducts);
    filterBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            filterBtns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            activeCategory = btn.dataset.filter;
            filterProducts();
        });
    });

    // ==========================================
    // 3. SAME-DAY DELIVERY COUNTDOWN & PINCODE CHECKER
    // ==========================================
    const timerEl = document.getElementById("delivery-timer");
    let remainingSeconds = (2 * 3600) + (45 * 60);

    setInterval(() => {
        if (remainingSeconds <= 0) remainingSeconds = 3 * 3600;
        remainingSeconds--;
        const hrs = String(Math.floor(remainingSeconds / 3600)).padStart(2, "0");
        const mins = String(Math.floor((remainingSeconds % 3600) / 60)).padStart(2, "0");
        const secs = String(remainingSeconds % 60).padStart(2, "0");
        timerEl.textContent = `${hrs}h ${mins}m ${secs}s`;
    }, 1000);

    document.getElementById("check-pincode-btn").addEventListener("click", () => {
        const pin = document.getElementById("pincode-input").value.trim();
        const resultEl = document.getElementById("pincode-result");
        if (!/^\d{6}$/.test(pin)) {
            resultEl.style.color = "#cc0000";
            resultEl.textContent = "Enter a valid 6-digit pincode.";
            return;
        }
        if (pin.startsWith("400")) {
            resultEl.style.color = "#1e8e3e";
            resultEl.textContent = `✅ Express 3-Hour Mumbai Delivery available for ${pin}!`;
        } else {
            resultEl.style.color = "#e84393";
            resultEl.textContent = `📦 Next-Day Fresh Courier available for ${pin}.`;
        }
    });

    // ==========================================
    // 4. CUSTOM BOUQUET BUILDER & GIFT CARD GENERATOR
    // ==========================================
    const stemInputs = {
        roses: { el: document.getElementById("stem-roses"), icon: "🌹" },
        tulips: { el: document.getElementById("stem-tulips"), icon: "🌷" },
        lilies: { el: document.getElementById("stem-lilies"), icon: "🤍" },
        sunflowers: { el: document.getElementById("stem-sunflowers"), icon: "🌻" }
    };
    const wrapSelect = document.getElementById("wrap-style");
    const cardThemeSelect = document.getElementById("card-theme");
    const giftCardBox = document.getElementById("gift-card-box");
    const giftNoteInput = document.getElementById("gift-note-input");
    const cardPreviewText = document.getElementById("card-preview-text");

    function updateBouquetBuilder() {
        let totalStems = 0;
        let visualString = "";

        Object.values(stemInputs).forEach(item => {
            const count = Math.max(0, parseInt(item.el.value) || 0);
            totalStems += count;
            visualString += item.icon.repeat(Math.min(count, 6));
        });

        const selectedOption = wrapSelect.options[wrapSelect.selectedIndex];
        const wrapPrice = parseFloat(selectedOption.dataset.price);
        const totalCost = (totalStems * 150) + wrapPrice;

        document.getElementById("bouquet-visual").textContent = visualString || "🌿";
        document.getElementById("summary-stems").textContent = `${totalStems} Stems Selected`;
        document.getElementById("summary-wrap").textContent = `Wrapped in ${wrapSelect.value}`;
        document.getElementById("builder-total").textContent = "₹" + totalCost.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return { totalStems, totalCost, wrap: wrapSelect.value };
    }

    Object.values(stemInputs).forEach(item => item.el.addEventListener("input", updateBouquetBuilder));
    wrapSelect.addEventListener("change", updateBouquetBuilder);

    cardThemeSelect.addEventListener("change", () => {
        giftCardBox.className = `gift-card-preview ${cardThemeSelect.value}`;
    });

    giftNoteInput.addEventListener("input", () => {
        cardPreviewText.textContent = giftNoteInput.value.trim()
            ? `"${giftNoteInput.value.trim()}"`
            : `"Your personal message will appear here..."`;
    });

    document.querySelectorAll(".note-chip").forEach(chip => {
        chip.addEventListener("click", () => {
            giftNoteInput.value = chip.dataset.msg;
            cardPreviewText.textContent = `"${chip.dataset.msg}"`;
        });
    });

    document.getElementById("add-custom-bouquet").addEventListener("click", () => {
        const { totalStems, totalCost, wrap } = updateBouquetBuilder();
        if (totalStems === 0) {
            showToast("Please select at least 1 flower stem!");
            return;
        }
        const customName = `Custom Bouquet (${totalStems} Stems, ${wrap})`;
        const noteText = giftNoteInput.value.trim();
        addToCart(customName, totalCost, "img/28db72a3bb31b33c26781d1c0a70e70b.jpg", noteText);
    });

    updateBouquetBuilder();

    // ==========================================
    // 5. MOOD & OCCASION FLOWER RECOMMENDER QUIZ
    // ==========================================
    document.getElementById("find-match-btn").addEventListener("click", () => {
        const mood = document.getElementById("quiz-mood").value;
        const resultBox = document.getElementById("quiz-result");

        const recommendations = {
            passionate: {
                bouquet: "Petal Perfection",
                symbolism: "Red Roses paired with delicate Baby's Breath symbolize deep affection, romance, and timeless devotion.",
                price: 799,
                img: "img/28db72a3bb31b33c26781d1c0a70e70b.jpg"
            },
            cheerful: {
                bouquet: "Botanical Treasure",
                symbolism: "Sunflowers and Chrysanthemums radiate positivity, warmth, and pure joy—ideal for brightening someone's day.",
                price: 899,
                img: "img/a50ef696edc111974248f4a9320c786d.jpg"
            },
            elegant: {
                bouquet: "Nature’s Palette",
                symbolism: "Orchids and Hydrangeas represent grace, gratitude, and refined beauty for unforgettable milestones.",
                price: 999,
                img: "img/84339e3597c7d295f0077c0b80332f6b.jpg"
            }
        };

        const match = recommendations[mood];
        resultBox.style.display = "block";
        resultBox.innerHTML = `
            <h3>✨ Your Best Match: ${match.bouquet}</h3>
            <p>${match.symbolism}</p>
            <button class="btn" id="quiz-add-btn">Add ${match.bouquet} (₹${match.price.toLocaleString("en-IN")}) to Cart</button>
        `;

        document.querySelectorAll(".products .box").forEach(box => {
            box.classList.remove("highlight-match");
            if (box.dataset.name === match.bouquet) {
                box.classList.add("highlight-match");
            }
        });

        document.getElementById("quiz-add-btn").addEventListener("click", () => {
            addToCart(match.bouquet, match.price, match.img);
        });
    });

    // ==========================================
    // 6. AMBIENT FALLING PETALS ANIMATION
    // ==========================================
    const canvas = document.getElementById("petals-canvas");
    const ctx = canvas.getContext("2d");
    const petalToggleBtn = document.getElementById("petal-toggle");
    let petalsActive = true;

    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    window.addEventListener("resize", resizeCanvas);
    resizeCanvas();

    const petals = Array.from({ length: 24 }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 6 + 5,
        speedY: Math.random() * 1.1 + 0.5,
        speedX: Math.random() * 0.8 - 0.4,
        angle: Math.random() * Math.PI * 2,
        spin: Math.random() * 0.03 - 0.015
    }));

    function animatePetals() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (petalsActive) {
            petals.forEach(p => {
                p.y += p.speedY;
                p.x += p.speedX + Math.sin(p.angle) * 0.4;
                p.angle += p.spin;

                if (p.y > canvas.height) {
                    p.y = -10;
                    p.x = Math.random() * canvas.width;
                }

                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.angle);
                ctx.fillStyle = "rgba(232, 67, 147, 0.25)";
                ctx.beginPath();
                ctx.ellipse(0, 0, p.size, p.size / 2, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            });
        }
        requestAnimationFrame(animatePetals);
    }
    animatePetals();

    petalToggleBtn.addEventListener("click", () => {
        petalsActive = !petalsActive;
        petalToggleBtn.textContent = petalsActive ? "🌸 Petals: ON" : "🌸 Petals: OFF";
        petalToggleBtn.classList.toggle("active", petalsActive);
    });

    // ==========================================
    // 7. PROTECTED CHECKOUT, PAYMENT GATEWAY & RECEIPT
    // ==========================================
    let currentUser = JSON.parse(localStorage.getItem("bliss_user")) || null;

    document.getElementById("close-product-modal").addEventListener("click", () => {
        document.getElementById("product-modal").classList.remove("active");
    });

    document.getElementById("open-checkout-btn").addEventListener("click", () => {
        if (cart.length === 0) {
            showToast("Add at least one bouquet before checking out!");
            return;
        }
        if (!currentUser) {
            closeCartDrawer();
            showToast("🔒 Please login or register to book bouquets & pay!");
            openAccountModal();
            return;
        }
        closeCartDrawer();
        syncUserUI();
        document.getElementById("checkout-modal").classList.add("active");
    });

    document.getElementById("close-checkout-modal").addEventListener("click", () => {
        document.getElementById("checkout-modal").classList.remove("active");
    });

    // Dynamic Payment Box Switcher (UPI QR vs Card vs COD)
    const paymentBox = document.getElementById("payment-gateway-box");
    document.querySelectorAll('input[name="payment"]').forEach(radio => {
        radio.addEventListener("change", () => {
            const totalText = document.getElementById("checkout-final-total").textContent.replace(/[₹,]/g, "");
            if (radio.value === "UPI / Digital Wallet") {
                paymentBox.style.display = "block";
                paymentBox.innerHTML = `
                    <p style="font-size:13px; color:#2d3436; margin-bottom:6px;"><strong>Scan UPI QR via GPay / PhonePe / Paytm</strong></p>
                    <img src="https://api.qrserver.com/v1/create-qr-code/?size=130x130&data=${encodeURIComponent(`upi://pay?pa=blissflowers@upi&pn=Bliss%20Floral%20Studio&am=${totalText}&cu=INR`)}" alt="UPI QR" style="width:120px; height:120px; border-radius:6px; background:#fff; padding:4px;">
                    <p style="font-size:12px; color:#636e72; margin-top:4px;">UPI ID: <strong>blissflowers@upi</strong></p>
                `;
            } else if (radio.value === "Credit / Debit Card") {
                paymentBox.style.display = "block";
                paymentBox.innerHTML = `
                    <input type="text" maxlength="19" placeholder="Card Number (XXXX XXXX XXXX 4242)" class="box" style="margin-bottom:8px;">
                    <div style="display:flex; gap:8px;">
                        <input type="text" maxlength="5" placeholder="MM/YY" class="box">
                        <input type="password" maxlength="3" placeholder="CVV" class="box">
                    </div>
                `;
            } else {
                paymentBox.style.display = "block";
                paymentBox.innerHTML = `<p style="font-size:13px; color:#2e7d32; font-weight:600;">💵 Pay in cash or UPI upon doorstep bouquet delivery.</p>`;
            }
        });
    });

    // Receipt Modal Controls
    const receiptModal = document.getElementById("receipt-modal");
    document.getElementById("close-receipt-modal").addEventListener("click", () => receiptModal.classList.remove("active"));
    document.getElementById("done-receipt-btn").addEventListener("click", () => receiptModal.classList.remove("active"));
    document.getElementById("print-receipt-btn").addEventListener("click", () => window.print());

    // Submit Checkout Order to MySQL via Node.js (Requires Login)
    document.getElementById("checkout-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!currentUser) {
            document.getElementById("checkout-modal").classList.remove("active");
            showToast("🔒 Login required before placing an order!");
            openAccountModal();
            return;
        }

        const form = e.target;
        const inputs = form.querySelectorAll("input.box");
        const paymentMethod = form.querySelector('input[name="payment"]:checked').value;
        const totalAmount = cart.reduce((sum, item) => sum + item.price * item.qty, 0).toFixed(2);
        const generatedTxnId = paymentMethod === "Cash on Delivery"
            ? "COD-" + Math.floor(100000 + Math.random() * 900000)
            : "UPI-" + Math.floor(10000000 + Math.random() * 90000000);

        const orderedItemsCopy = [...cart];
        const orderPayload = {
            customer_name: inputs[0].value.trim(),
            delivery_address: inputs[1].value.trim(),
            phone: inputs[2].value.trim(),
            payment_method: paymentMethod,
            payment_txn_id: generatedTxnId,
            items: orderedItemsCopy,
            total_amount: totalAmount
        };

        try {
            const res = await fetch("/api/orders", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(orderPayload)
            });
            const data = await res.json();

            if (data.success) {
                const itemsHtml = orderedItemsCopy.map(i =>
                    `<li>${i.name} × ${i.qty} — ₹${(i.price * i.qty).toLocaleString("en-IN")}</li>`
                ).join("");

                document.getElementById("receipt-details").innerHTML = `
                    <p><strong>Order ID:</strong> #${data.orderId}</p>
                    <p><strong>Transaction Ref:</strong> <code>${data.txnId}</code></p>
                    <p><strong>Customer:</strong> ${orderPayload.customer_name} (${orderPayload.phone})</p>
                    <p><strong>Delivery Address:</strong> ${orderPayload.delivery_address}</p>
                    <p><strong>Payment Mode:</strong> ${orderPayload.payment_method}</p>
                    <hr style="margin:8px 0; border:0; border-top:1px solid #eee;">
                    <p><strong>Items Ordered:</strong></p>
                    <ul style="padding-left:18px; margin:4px 0 8px;">${itemsHtml}</ul>
                    <p style="font-size:16px; color:#e84393;"><strong>Total Paid: ₹${parseFloat(totalAmount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</strong></p>
                `;

                cart = [];
                localStorage.removeItem("bliss_cart");
                renderCart();
                document.getElementById("checkout-modal").classList.remove("active");
                receiptModal.classList.add("active");
                form.reset();
                syncUserUI();
            } else {
                showToast(`❌ ${data.message}`);
            }
        } catch (error) {
            console.error(error);
            showToast("⚠️ Server offline. Start Node server with 'node server.js'.");
        }
    });

    // Submit Contact Form to MySQL via Node.js
    document.getElementById("contact-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const form = e.target;
        const inputs = form.querySelectorAll(".box");

        const contactPayload = {
            name: inputs[0].value.trim(),
            email: inputs[1].value.trim(),
            phone: inputs[2].value.trim(),
            message: inputs[3].value.trim()
        };

        try {
            const res = await fetch("/api/contact", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(contactPayload)
            });
            const data = await res.json();

            if (data.success) {
                showToast("✅ Thank you! Your message has been saved.");
                form.reset();
            } else {
                showToast(`❌ ${data.message}`);
            }
        } catch (error) {
            console.error(error);
            showToast("⚠️ Server offline. Start Node server with 'node server.js'.");
        }
    });

    // ==========================================
    // 8. CUSTOMER TRACK MY ORDER MODAL
    // ==========================================
    const trackModal = document.getElementById("track-modal");
    const openTrackBtn = document.getElementById("open-track-modal");
    const closeTrackBtn = document.getElementById("close-track-modal");

    if (openTrackBtn && trackModal) {
        openTrackBtn.addEventListener("click", (e) => {
            e.preventDefault();
            if (menuToggler) menuToggler.checked = false;
            trackModal.classList.add("active");
        });

        closeTrackBtn.addEventListener("click", () => {
            trackModal.classList.remove("active");
        });

        document.getElementById("track-order-form").addEventListener("submit", async (e) => {
            e.preventDefault();
            const query = document.getElementById("track-query-input").value.trim();
            const resultsBox = document.getElementById("track-results");
            resultsBox.innerHTML = `<p style="color:#666;">Searching orders...</p>`;

            try {
                const res = await fetch(`/api/orders/track/${encodeURIComponent(query)}`);
                const data = await res.json();

                if (!data.success || data.orders.length === 0) {
                    resultsBox.innerHTML = `<p style="color:#d63031; font-weight:600;">No orders found for "${query}". Please check your Order ID or phone number.</p>`;
                    return;
                }

                resultsBox.innerHTML = data.orders.map(order => {
                    const items = typeof order.items_json === "string" ? JSON.parse(order.items_json) : order.items_json;
                    const itemsList = items.map(i => `${i.name} (×${i.qty})`).join(", ");
                    return `
                        <div style="border:1px solid #eee; border-left:4px solid #e84393; padding:12px; border-radius:8px; margin-bottom:10px; background:#fff;">
                            <div style="display:flex; justify-content:space-between; align-items:center;">
                                <strong>Order #${order.id}</strong>
                                <span style="background:#fdf2f8; color:#e84393; padding:3px 10px; border-radius:12px; font-weight:700; font-size:12px;">
                                    ${order.order_status}
                                </span>
                            </div>
                            <p style="font-size:13px; margin:6px 0 2px;"><strong>Bouquets:</strong> ${itemsList}</p>
                            <p style="font-size:13px; margin:2px 0;"><strong>Total:</strong> ₹${parseFloat(order.total_amount).toLocaleString("en-IN")}</p>
                            <p style="font-size:12px; color:#777; margin:2px 0;"><strong>Delivering to:</strong> ${order.delivery_address}</p>
                        </div>
                    `;
                }).join("");
            } catch (err) {
                resultsBox.innerHTML = `<p style="color:#d63031;">⚠️ Unable to connect to server.</p>`;
            }
        });
    }

    // ==========================================
    // 9. CUSTOMER AUTH, PROFILE & CHECKOUT REDIRECT
    // ==========================================
    const authModal = document.getElementById("auth-modal");
    const userBtn = document.getElementById("user-btn");
    const closeAuthModal = document.getElementById("close-auth-modal");
    const guestView = document.getElementById("auth-guest-view");
    const profileView = document.getElementById("auth-profile-view");
    const loginForm = document.getElementById("login-form");
    const registerForm = document.getElementById("register-form");
    const showLoginTab = document.getElementById("show-login-tab");
    const showRegisterTab = document.getElementById("show-register-tab");

    function syncUserUI() {
        if (currentUser) {
            userBtn.innerHTML = `<i class='bx bxs-user-check' style="color:#e84393;"></i>`;
            userBtn.title = `Logged in as ${currentUser.full_name}`;
            const checkoutInputs = document.querySelectorAll("#checkout-form input.box");
            if (checkoutInputs.length >= 3) {
                checkoutInputs[0].value = currentUser.full_name || "";
                checkoutInputs[1].value = currentUser.default_address || "";
                checkoutInputs[2].value = currentUser.phone || "";
            }
        } else {
            userBtn.innerHTML = `<i class='bx bx-user'></i>`;
            userBtn.title = "Account";
        }
    }

    async function loadUserOrders(phone) {
        const listEl = document.getElementById("profile-orders-list");
        listEl.innerHTML = `<p style="font-size:13px; color:#777;">Loading your orders...</p>`;
        try {
            const res = await fetch(`/api/users/${encodeURIComponent(phone)}/orders`);
            const data = await res.json();
            if (!data.success || data.orders.length === 0) {
                listEl.innerHTML = `<p style="font-size:13px; color:#777;">No orders placed with this phone number yet.</p>`;
                return;
            }
            listEl.innerHTML = data.orders.map(o => `
                <div style="border:1px solid #eee; border-left:3px solid #e84393; padding:8px 10px; border-radius:6px; margin-bottom:8px; font-size:13px;">
                    <div style="display:flex; justify-content:space-between;">
                        <strong>Order #${o.id}</strong>
                        <span style="color:#e84393; font-weight:700;">${o.order_status}</span>
                    </div>
                    <div>Total: ₹${parseFloat(o.total_amount).toLocaleString("en-IN")} • ${o.payment_method}</div>
                </div>
            `).join("");
        } catch (err) {
            listEl.innerHTML = `<p style="font-size:13px; color:#c62828;">Could not load orders.</p>`;
        }
    }

    function openAccountModal() {
        if (currentUser) {
            guestView.style.display = "none";
            profileView.style.display = "block";
            document.getElementById("profile-email-display").textContent = `Signed in as ${currentUser.email}`;
            document.getElementById("prof-name").value = currentUser.full_name;
            document.getElementById("prof-phone").value = currentUser.phone;
            document.getElementById("prof-address").value = currentUser.default_address || "";
            loadUserOrders(currentUser.phone);
        } else {
            registerForm.reset();
            guestView.style.display = "block";
            profileView.style.display = "none";
        }
        authModal.classList.add("active");
    }

    userBtn.addEventListener("click", openAccountModal);
    closeAuthModal.addEventListener("click", () => authModal.classList.remove("active"));

    showLoginTab.addEventListener("click", () => {
        loginForm.style.display = "block";
        registerForm.style.display = "none";
    });

    showRegisterTab.addEventListener("click", () => {
        registerForm.reset();
        loginForm.style.display = "none";
        registerForm.style.display = "block";
    });

    // Register Submit -> Auto-proceed to Checkout if cart has items
    registerForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const payload = {
            full_name: document.getElementById("reg-name").value.trim(),
            email: document.getElementById("reg-email").value.trim(),
            phone: document.getElementById("reg-phone").value.trim(),
            default_address: document.getElementById("reg-address").value.trim(),
            password: document.getElementById("reg-password").value
        };
        try {
            const res = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (data.success) {
                registerForm.reset();
                currentUser = data.user;
                localStorage.setItem("bliss_user", JSON.stringify(currentUser));
                syncUserUI();
                showToast(`🎉 ${data.message}`);
                if (cart.length > 0) {
                    authModal.classList.remove("active");
                    document.getElementById("checkout-modal").classList.add("active");
                } else {
                    openAccountModal();
                }
            } else {
                showToast(`❌ ${data.message}`);
            }
        } catch (err) {
            showToast("⚠️ Server offline.");
        }
    });

    // Login Submit -> Auto-proceed to Checkout if cart has items
    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const payload = {
            email: document.getElementById("login-email").value.trim(),
            password: document.getElementById("login-password").value
        };
        try {
            const res = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (data.success) {
                loginForm.reset();
                currentUser = data.user;
                localStorage.setItem("bliss_user", JSON.stringify(currentUser));
                syncUserUI();
                showToast(`🌸 ${data.message}`);
                if (cart.length > 0) {
                    authModal.classList.remove("active");
                    document.getElementById("checkout-modal").classList.add("active");
                } else {
                    openAccountModal();
                }
            } else {
                showToast(`❌ ${data.message}`);
            }
        } catch (err) {
            showToast("⚠️ Server offline.");
        }
    });

    // Profile Update Submit
    document.getElementById("profile-update-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!currentUser) return;
        const updated = {
            full_name: document.getElementById("prof-name").value.trim(),
            phone: document.getElementById("prof-phone").value.trim(),
            default_address: document.getElementById("prof-address").value.trim()
        };
        const res = await fetch(`/api/auth/profile/${currentUser.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(updated)
        });
        const data = await res.json();
        if (data.success) {
            currentUser = { ...currentUser, ...updated };
            localStorage.setItem("bliss_user", JSON.stringify(currentUser));
            syncUserUI();
            showToast("✅ Profile saved!");
        }
    });

    // Logout
    document.getElementById("logout-btn").addEventListener("click", () => {
        currentUser = null;
        localStorage.removeItem("bliss_user");
        registerForm.reset();
        loginForm.reset();
        syncUserUI();
        authModal.classList.remove("active");
        showToast("Logged out successfully.");
    });

    syncUserUI();

    // Initial render
    wishlistCountEl.textContent = wishlist.length;
    renderCart();
});
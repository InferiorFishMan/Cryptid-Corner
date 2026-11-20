/* =====================================================================
   STORE (store.html)
   Draws a tile for every product in js/shop-data.js, plus any products
   an admin added (saved in this browser by js/local-db.js), minus any
   the admin removed. Clicking a tile opens the product popup.
   The "Sort by" menu re-orders the tiles.
   ===================================================================== */

(function () {
    const grid = document.getElementById("product-grid");
    const count = document.getElementById("item-count");
    const sortSelect = document.getElementById("store-sort");
    const overlay = document.getElementById("product-modal");
    const PLACEHOLDER = "assets/cryptid-placeholder.svg";
    let lastOpener = null;   // the tile that opened the popup, to go back to it

    const hasDB = typeof LocalDB !== "undefined";
    const hidden = hasDB ? LocalDB.site().hiddenProducts : [];
    const products = [...PRODUCTS, ...(hasDB ? LocalDB.products() : [])].filter(p => !hidden.includes(p.id));

    function el(tag, text, className) {
        const node = document.createElement(tag);
        if (text !== undefined && text !== null) node.textContent = text;
        if (className) node.className = className;
        return node;
    }

    // 20.99 -> "$20" + small "99"
    function price(value, className) {
        const [dollars, cents] = Number(value).toFixed(2).split(".");
        const span = el("span", "$" + Number(dollars).toLocaleString("en-US"), className);
        span.append(el("span", cents, "cents"));
        return span;
    }
    const stars = rating => "★★★★★".slice(0, Math.round(rating)) + "☆☆☆☆☆".slice(0, 5 - Math.round(rating));

    function tile(product) {
        const card = el("button", undefined, "product-card");
        card.type = "button";
        const thumb = el("div", undefined, "thumb");
        const img = el("img");
        img.src = product.image || PLACEHOLDER;
        img.alt = product.alt || product.name;
        img.loading = "lazy";
        thumb.append(img);
        const rating = el("span", product.ratings ? stars(product.rating) + " " : "No ratings yet", "rating");
        if (product.ratings) rating.append(el("span", `(${product.ratings})`));
        card.append(thumb, el("span", product.name, "name"), rating, price(product.price, "price"));
        card.addEventListener("click", () => openProduct(product, card));
        return card;
    }

    // ---------- the popup ----------
    function openProduct(product, opener) {
        lastOpener = opener;
        overlay.querySelector("#modal-title").textContent = product.name;
        const body = overlay.querySelector(".window-body");
        const img = el("img", undefined, "modal-img");
        img.src = product.image || PLACEHOLDER;
        img.alt = product.alt || product.name;
        const rating = el("p", product.ratings ? stars(product.rating) : "", "modal-rating");
        rating.append(el("span", product.ratings
            ? `${Number(product.rating).toFixed(1)} out of 5 (${product.ratings} ${product.ratings === 1 ? "rating" : "ratings"})`
            : "No ratings yet"));
        const cost = el("p", undefined, "modal-price");
        cost.append(price(product.price));
        const buy = el("button", "Add to Cart", "modal-buy");
        buy.type = "button";
        const parts = [img, rating, cost, buy, el("p", product.description || "", "modal-desc"),
                       el("h3", "Reviews", "modal-reviews-title")];
        const reviews = el("div", undefined, "reviews");
        (product.reviews || []).forEach(review => {
            const box = el("div", undefined, "review");
            box.append(el("p", stars(review.stars), "stars"), el("p", review.text, "text"), el("p", "— " + review.author, "author"));
            reviews.append(box);
        });
        if (!reviews.childNodes.length) reviews.append(el("p", "No reviews yet.", "text"));
        body.replaceChildren(...parts, reviews);
        overlay.classList.add("open");
        overlay.querySelector(".modal-close").focus();   // keyboard users land inside the popup
    }
    function closeProduct() {
        if (!overlay.classList.contains("open")) return;
        overlay.classList.remove("open");
        if (lastOpener) lastOpener.focus();               // back to the tile that opened it
    }
    overlay.querySelector(".modal-close").addEventListener("click", closeProduct);
    overlay.addEventListener("click", event => { if (event.target === overlay) closeProduct(); });   // dark area
    document.addEventListener("keydown", event => { if (event.key === "Escape") closeProduct(); });

    // ---------- sorting ----------
    const SORTS = {
        featured: () => 0,
        "price-low": (a, b) => a.price - b.price,
        "price-high": (a, b) => b.price - a.price,
        rating: (a, b) => (b.ratings ? b.rating : -1) - (a.ratings ? a.rating : -1)
    };
    function draw() {
        const sorted = [...products].sort(SORTS[sortSelect.value] || SORTS.featured);
        grid.replaceChildren(...sorted.map(tile));
        count.textContent = products.length + (products.length === 1 ? " item" : " items");
    }
    sortSelect.addEventListener("change", draw);
    draw();
})();

/* =====================================================================
   STORE (store.html) - an inventory-style screen
   Draws a slot for every product in js/shop-data.js, plus any products
   an admin added in this browser (js/local-db.js), minus any the admin
   hid. Choosing a slot shows the item in the panel on the right.
   - the tabs re-order the slots (featured, price, top rated)
   - arrow keys move between slots, like a game menu
   ===================================================================== */

(function () {
    const grid = document.getElementById("product-grid");
    const detail = document.getElementById("product-detail");
    const count = document.getElementById("item-count");
    const tabs = [...document.querySelectorAll(".inventory-tabs button")];
    const PLACEHOLDER = "assets/cryptid-placeholder.svg";

    const hasDB = typeof LocalDB !== "undefined";
    const hidden = hasDB ? LocalDB.site().hiddenProducts : [];
    const products = [...PRODUCTS, ...(hasDB ? LocalDB.products() : [])].filter(p => !hidden.includes(p.id));

    let sortKey = "featured";
    let chosenId = products.length ? products[0].id : null;

    function el(tag, text, className) {
        const node = document.createElement(tag);
        if (text !== undefined && text !== null) node.textContent = text;
        if (className) node.className = className;
        return node;
    }
    const money = n => "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const stars = rating => "★★★★★".slice(0, Math.round(rating)) + "☆☆☆☆☆".slice(0, 5 - Math.round(rating));
    const topRated = product => product.ratings > 0 && product.rating >= 4;

    // ---------- the slots ----------
    function slot(product) {
        const button = el("button", undefined, "slot");
        button.type = "button";
        button.dataset.id = product.id;
        button.setAttribute("aria-label", `${product.name}, ${money(product.price)}`);
        const img = el("img");
        img.src = product.image || PLACEHOLDER;
        img.alt = "";
        img.loading = "lazy";
        button.append(img, el("span", money(product.price), "slot-price"));
        if (topRated(product)) {
            const mark = el("span", "★", "slot-mark");
            mark.title = "Top rated";
            button.append(mark);
        }
        button.addEventListener("click", () => choose(product.id, true));
        return button;
    }

    // ---------- the panel for the chosen item ----------
    function showDetail(product) {
        if (!product) {
            detail.replaceChildren(el("p", "Nothing in the store right now.", "detail-empty"));
            return;
        }
        const picture = el("div", undefined, "detail-picture");
        const img = el("img");
        img.src = product.image || PLACEHOLDER;
        img.alt = product.alt || product.name;
        picture.append(img);

        const chips = el("div", undefined, "detail-chips");
        chips.append(el("span", money(product.price), "chip chip--price"));
        const rating = el("span", undefined, "chip");
        if (product.ratings) {
            rating.append(el("span", stars(product.rating), "chip-stars"),
                ` ${Number(product.rating).toFixed(1)} (${product.ratings})`);
        } else {
            rating.textContent = "No ratings yet";
        }
        chips.append(rating);

        const buy = el("button", "Add to Cart", "detail-buy");
        buy.type = "button";

        const reviews = el("div", undefined, "detail-reviews");
        reviews.append(el("h3", "Reviews"));
        (product.reviews || []).forEach(review => {
            const box = el("div", undefined, "review");
            box.append(el("p", stars(review.stars), "review-stars"), el("p", review.text, "review-text"),
                el("p", "— " + review.author, "review-author"));
            reviews.append(box);
        });
        if (!(product.reviews || []).length) reviews.append(el("p", "No reviews yet.", "review-text"));

        detail.replaceChildren(picture, el("h2", product.name, "detail-name"), chips,
            el("p", product.description || "", "detail-desc"), buy, reviews);
    }

    function choose(id, fromClick) {
        chosenId = id;
        grid.querySelectorAll(".slot").forEach(s => {
            const on = s.dataset.id === id;
            s.classList.toggle("is-chosen", on);
            s.setAttribute("aria-pressed", String(on));
            s.tabIndex = on ? 0 : -1;      // one tab stop for the grid; arrows move inside it
        });
        showDetail(products.find(p => p.id === id));
        // on narrow screens the panel is under the grid: bring it into view after a tap
        if (fromClick && detail.getBoundingClientRect().top > grid.getBoundingClientRect().bottom) {
            detail.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    }

    // ---------- sorting tabs ----------
    const SORTS = {
        featured: () => 0,
        "price-low": (a, b) => a.price - b.price,
        "price-high": (a, b) => b.price - a.price,
        rating: (a, b) => (b.ratings ? b.rating : -1) - (a.ratings ? a.rating : -1)
    };
    function draw() {
        tabs.forEach(tab => tab.setAttribute("aria-pressed", String(tab.dataset.sort === sortKey)));
        const sorted = [...products].sort(SORTS[sortKey]);
        grid.replaceChildren(...sorted.map(slot));
        count.textContent = products.length + (products.length === 1 ? " item" : " items");
        choose(chosenId);
    }
    tabs.forEach(tab => tab.addEventListener("click", () => {
        sortKey = tab.dataset.sort;
        draw();
    }));

    // ---------- arrow keys move between slots ----------
    grid.addEventListener("keydown", event => {
        const slots = [...grid.querySelectorAll(".slot")];
        const index = slots.indexOf(document.activeElement);
        if (index < 0) return;
        const columns = slots.filter(s => s.offsetTop === slots[0].offsetTop).length || 1;
        const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns };
        let next = index;
        if (event.key in moves) next = index + moves[event.key];
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = slots.length - 1;
        else return;
        event.preventDefault();
        next = Math.max(0, Math.min(slots.length - 1, next));
        choose(slots[next].dataset.id);
        slots[next].focus();
    });

    draw();
})();

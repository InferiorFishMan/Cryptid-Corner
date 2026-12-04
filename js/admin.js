/* =====================================================================
   ADMIN PAGE (admin.html)
   Only works when logged in as an admin account (see js/local-db.js).
   Sections: reported posts, store products, boards, home page
   (announcement + cryptid of the day) and accounts in this browser.
   Everything is saved in this browser only, through js/local-db.js.
   ===================================================================== */

(function () {
    const $ = id => document.getElementById(id);
    const me = LocalDB.currentUser();

    if (!LocalDB.isAdmin(me)) {
        $("admin-locked").hidden = false;
        if (me) $("locked-text").textContent = `You're logged in as u/${me.username}, which isn't an admin account.`;
        return;
    }
    $("admin-panel").hidden = false;

    // ---------- small helpers ----------
    function el(tag, text, className) {
        const node = document.createElement(tag);
        if (text !== undefined && text !== null) node.textContent = text;
        if (className) node.className = className;
        return node;
    }
    function link(text, href) {
        const a = el("a", text);
        a.href = href;
        return a;
    }
    function button(text, className, onClick) {
        const b = el("button", text, className);
        b.type = "button";
        b.addEventListener("click", onClick);
        return b;
    }
    function say(form, text, good) {
        const message = form.querySelector(".form-message");
        message.textContent = text;
        message.hidden = !text;
        message.classList.toggle("is-good", Boolean(good));
    }
    const emptyItem = text => el("li", text, "admin-empty");
    const short = (text, n = 120) => (text.length > n ? text.slice(0, n - 1) + "…" : text);
    const money = n => "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    // runs an admin action, then redraws everything so every list stays right
    function act(result) {
        if (!result.ok) alert(result.error);
        drawAll();
    }

    const allThreads = () => [...THREADS, ...LocalDB.threads()];
    const allComments = () => [...COMMENTS, ...LocalDB.comments()];
    const allBoards = () => [...BOARDS.map(b => ({ ...b, builtIn: true })), ...LocalDB.boards()];

    // ---------- reported posts ----------
    function drawReports() {
        const box = $("reports-list");
        const ids = LocalDB.reports();
        if (!ids.length) return box.replaceChildren(el("p", "No reports right now.", "admin-empty"));
        const site = LocalDB.site();
        const list = el("ul", undefined, "admin-list");
        ids.forEach(id => {
            const thread = allThreads().find(t => t.id === id);
            const comment = thread ? null : allComments().find(c => c.id === id);
            const item = el("li", undefined, "admin-item");
            const text = el("div", undefined, "admin-item-text");
            const gone = (thread && site.hiddenThreads.includes(id)) ||
                         (comment && (comment.removed || site.removedComments.includes(id))) || (!thread && !comment);
            if (thread) {
                text.append(el("strong", "Thread: "), link(thread.title, "boards.html?thread=" + encodeURIComponent(thread.id)),
                    el("span", ` by u/${thread.author} in b/${thread.board}`, "admin-meta"));
            } else if (comment) {
                text.append(el("strong", "Comment: "), link(short(comment.body), `boards.html?thread=${encodeURIComponent(comment.thread)}#comment-${comment.id}`),
                    el("span", ` by u/${comment.author}`, "admin-meta"));
            } else {
                text.append(el("span", "A post that has already been deleted.", "admin-meta"));
            }
            if (gone && (thread || comment)) text.append(el("span", " (already removed)", "admin-meta"));
            const buttons = el("div", undefined, "admin-item-buttons");
            if (!gone) {
                buttons.append(button("Remove post", "btn btn--small btn--danger", () => {
                    if (!confirm("Remove this post?")) return;
                    const result = thread ? LocalDB.removeThread(id) : LocalDB.removeComment(id);
                    if (result.ok) LocalDB.dismissReport(id);
                    act(result);
                }));
            }
            buttons.append(button("Dismiss report", "btn btn--small", () => act(LocalDB.dismissReport(id))));
            item.append(text, buttons);
            list.append(item);
        });
        box.replaceChildren(list);
    }

    // ---------- store products ----------
    // "On the site" = js/shop-data.js (everyone sees it); "Only in this browser" = added here, not published yet.
    // After publishing, GitHub Pages needs about a minute before the change shows on github.io.
    const justPublished = [];          // published in this visit (not in PRODUCTS until the page reloads)
    const justRemoved = new Set();     // removed from the site in this visit
    const canPublish = () => Boolean(GitHubPublish.getToken());

    function productRow(product, buttons, tags) {
        const item = el("li", undefined, "admin-item");
        const img = el("img", undefined, "admin-thumb");
        img.src = product.image || "assets/cryptid-placeholder.svg";
        img.alt = "";
        const text = el("div", undefined, "admin-item-text");
        text.append(el("strong", product.name), el("span", " " + money(product.price), "admin-meta"), ...tags);
        const box = el("div", undefined, "admin-item-buttons");
        box.append(...buttons);
        item.append(img, text, box);
        return item;
    }

    // runs a GitHub action with the buttons switched off, and reports how it went
    async function publishing(button, work) {
        const buttons = document.querySelectorAll("#admin-store button");
        buttons.forEach(b => { b.disabled = true; });
        const label = button.textContent;
        button.textContent = "Working…";
        try {
            await work();
        } catch (error) {
            alert(error.message);
        } finally {
            buttons.forEach(b => { b.disabled = false; });
            button.textContent = label;
            drawProducts();
        }
    }

    function drawProducts() {
        const hidden = LocalDB.site().hiddenProducts;
        const onSite = [...PRODUCTS.filter(p => !justPublished.some(j => j.id === p.id)), ...justPublished]
            .filter(p => !justRemoved.has(p.id));
        $("product-list").replaceChildren(...(onSite.length ? onSite.map(product => {
            const fresh = justPublished.includes(product);
            const off = hidden.includes(product.id);
            const tags = [];
            if (fresh) tags.push(el("span", "Just published: live in about a minute", "tag tag--plain"));
            if (off) tags.push(el("span", "Hidden in this browser", "tag tag--locked"));
            const buttons = [off
                ? button("Show here again", "btn btn--small", () => act(LocalDB.restoreProduct(product.id)))
                : button("Hide in this browser", "btn btn--small", () => act(LocalDB.removeProduct(product.id)))];
            if (canPublish()) {
                const remove = button("Remove from site", "btn btn--small btn--danger", () => {
                    if (!confirm(`Remove "${product.name}" from the real site for everyone?`)) return;
                    publishing(remove, async () => {
                        await GitHubPublish.unpublishProduct(product);
                        justRemoved.add(product.id);
                        const i = justPublished.indexOf(product);
                        if (i >= 0) justPublished.splice(i, 1);
                        alert(`"${product.name}" was removed from the site. github.io updates in about a minute.`);
                    });
                });
                buttons.push(remove);
            }
            return productRow(product, buttons, tags);
        }) : [emptyItem("No products on the site.")]));

        const local = LocalDB.products();
        $("local-product-list").replaceChildren(...(local.length ? local.map(product => {
            const buttons = [];
            if (canPublish()) {
                const publish = button("Publish to github.io", "btn btn--small", () =>
                    publishing(publish, async () => {
                        justPublished.push(await GitHubPublish.publishProduct(product));
                        LocalDB.removeProduct(product.id);     // it's on the site now, so not here twice
                    }));
                buttons.push(publish);
            }
            buttons.push(button("Delete", "btn btn--small btn--danger", () => {
                if (!confirm(`Delete "${product.name}"? It was never published, so it's simply gone.`)) return;
                act(LocalDB.removeProduct(product.id));
            }));
            return productRow(product, buttons, [el("span", "Not published", "tag tag--plain")]);
        }) : [emptyItem(canPublish() ? "Nothing waiting to be published." : "None. Products added without publishing show up here.")]));
    }

    // ----- GitHub token -----
    const githubForm = $("github-form");
    if (canPublish()) say(githubForm, "A token is saved in this browser. Press the button to test it again.", true);
    githubForm.addEventListener("submit", async event => {
        event.preventDefault();
        const typed = githubForm.token.value.trim();
        if (typed && !GitHubPublish.saveToken(typed)) return say(githubForm, "This browser didn't let the page save the token.");
        if (!canPublish()) return say(githubForm, "Paste a token first.");
        githubForm.token.value = "";
        say(githubForm, "Testing…", true);
        try {
            say(githubForm, await GitHubPublish.testToken(), true);
        } catch (error) {
            say(githubForm, error.message);
        }
        drawProducts();
    });
    $("forget-token").addEventListener("click", () => {
        GitHubPublish.forgetToken();
        say(githubForm, "Token forgotten. This browser can't publish until you paste one again.", true);
        drawProducts();
    });

    // ----- add a product -----
    const productForm = $("product-form");
    let productPicture = "";
    productForm.picture.addEventListener("change", async () => {
        say(productForm, "");
        const file = productForm.picture.files[0];
        if (!file) return;
        try {
            productPicture = await LocalDB.shrinkImage(file, 800);
            $("product-preview").src = productPicture;
            $("product-preview").hidden = false;
        } catch (error) {
            productPicture = "";
            productForm.picture.value = "";
            $("product-preview").hidden = true;
            say(productForm, error.message);
        }
    });
    productForm.addEventListener("submit", async event => {
        event.preventDefault();
        const publish = !event.submitter || event.submitter.value === "publish";
        if (publish && !canPublish()) return say(productForm, "To publish, save a GitHub token above first (or add it in this browser only).");
        const result = LocalDB.addProduct({
            // elements.namedItem: "form.name" could mean the form's own name instead of the Name field
            name: productForm.elements.namedItem("name").value, price: productForm.price.value, rating: productForm.rating.value,
            description: productForm.description.value, image: productPicture, alt: productForm.alt.value
        });
        if (!result.ok) return say(productForm, result.error);
        productForm.reset();
        productPicture = "";
        $("product-preview").hidden = true;
        if (!publish) {
            say(productForm, `"${result.product.name}" is in the store in this browser only.`, true);
            return drawProducts();
        }
        say(productForm, `Publishing "${result.product.name}"…`, true);
        await publishing(event.submitter || productForm.querySelector("button"), async () => {
            justPublished.push(await GitHubPublish.publishProduct(result.product));
            LocalDB.removeProduct(result.product.id);
            say(productForm, `"${result.product.name}" is published. It shows on github.io in about a minute.`, true);
        });
        if (LocalDB.products().some(p => p.id === result.product.id)) {
            say(productForm, `Couldn't publish, so "${result.product.name}" is saved in this browser only. Try "Publish to github.io" below.`);
        }
    });

    // ---------- boards ----------
    function drawBoards() {
        const hidden = LocalDB.site().hiddenBoards;
        const perBoard = new Map();
        allThreads().forEach(t => perBoard.set(t.board, (perBoard.get(t.board) || 0) + 1));
        const items = allBoards().sort((a, b) => a.id.localeCompare(b.id)).map(board => {
            const item = el("li", undefined, "admin-item");
            const text = el("div", undefined, "admin-item-text");
            const off = hidden.includes(board.id);
            text.append(off ? el("strong", "b/" + board.id) : link("b/" + board.id, "boards.html?board=" + encodeURIComponent(board.id)));
            const n = perBoard.get(board.id) || 0;
            text.append(el("span", ` ${n} ${n === 1 ? "thread" : "threads"}` + (board.createdBy ? ` · made by u/${board.createdBy}` : ""), "admin-meta"));
            if (off) text.append(el("span", "Removed", "tag tag--locked"));
            const buttons = el("div", undefined, "admin-item-buttons");
            buttons.append(off
                ? button("Bring back", "btn btn--small", () => act(LocalDB.restoreBoard(board.id)))
                : button("Remove", "btn btn--small btn--danger", () => {
                    if (!confirm(`Remove b/${board.id}?` + (board.builtIn ? "" : " Its threads are deleted too, and it can't be undone."))) return;
                    act(LocalDB.removeBoard(board.id));
                }));
            item.append(text, buttons);
            return item;
        });
        $("board-list").replaceChildren(...items);

        const removed = LocalDB.site().hiddenThreads.map(id => THREADS.find(t => t.id === id)).filter(Boolean);
        $("removed-thread-list").replaceChildren(...(removed.length ? removed.map(thread => {
            const item = el("li", undefined, "admin-item");
            const text = el("div", undefined, "admin-item-text");
            text.append(el("strong", thread.title), el("span", ` in b/${thread.board}`, "admin-meta"));
            const buttons = el("div", undefined, "admin-item-buttons");
            buttons.append(button("Bring back", "btn btn--small", () => act(LocalDB.restoreThread(thread.id))));
            item.append(text, buttons);
            return item;
        }) : [emptyItem("No built-in threads have been removed.")]));
    }

    // ---------- home page ----------
    const announcement = $("announcement-form");
    announcement.text.value = LocalDB.site().announcement;
    announcement.addEventListener("submit", event => {
        event.preventDefault();
        const result = LocalDB.setAnnouncement(announcement.text.value);
        say(announcement, result.ok ? (announcement.text.value.trim() ? "Saved. It's on the home page now." : "Announcement removed.") : result.error, result.ok);
    });
    $("clear-announcement").addEventListener("click", () => {
        announcement.text.value = "";
        const result = LocalDB.setAnnouncement("");
        say(announcement, result.ok ? "Announcement removed." : result.error, result.ok);
    });

    // the same creatures js/cotd.js picks from: hand-written entries + Wikipedia cryptids with a picture and a real description
    const cotd = $("cotd-form");
    const handWritten = new Set(CRYPTIDS.flatMap(c => [c.name, ...c.aliases]).map(n => n.toLowerCase()));
    const choices = [
        ...CRYPTIDS.map(c => ({ id: c.id, name: c.name })),
        ...(typeof WORLD_CRYPTIDS !== "undefined" ? WORLD_CRYPTIDS : [])
            .filter(w => w.kind === "cryptid" && w.image && w.summary.length >= 250 && !handWritten.has(w.name.toLowerCase()))
            .map(w => ({ id: w.id, name: w.name }))
    ].sort((a, b) => a.name.localeCompare(b.name));
    choices.forEach(c => cotd.pick.append(new Option(c.name, c.id)));
    cotd.pick.value = LocalDB.site().cotdPin;
    cotd.addEventListener("submit", event => {
        event.preventDefault();
        const result = LocalDB.setCotdPin(cotd.pick.value);
        const chosen = choices.find(c => c.id === cotd.pick.value);
        say(cotd, result.ok ? (chosen ? `The home page now always shows ${chosen.name}.` : "Back to a new cryptid every day.") : result.error, result.ok);
    });

    // ---------- accounts in this browser ----------
    function drawUsers() {
        const threads = LocalDB.threads(), comments = LocalDB.comments();
        const users = LocalDB.allUsers().sort((a, b) => a.username.localeCompare(b.username));
        $("user-list").replaceChildren(...users.map(user => {
            const key = LocalDB.keyOf(user.username);
            const nThreads = threads.filter(t => LocalDB.keyOf(t.author) === key).length;
            const nComments = comments.filter(c => LocalDB.keyOf(c.author) === key).length;
            const item = el("li", undefined, "admin-item");
            const text = el("div", undefined, "admin-item-text");
            text.append(el("strong", "u/" + user.username));
            if (LocalDB.isAdmin(user)) text.append(el("span", "admin", "tag tag--admin"));
            text.append(el("span", ` joined ${LocalDB.timeAgo(user.joined)} · ${nThreads} threads · ${nComments} comments` +
                (user.email ? ` · ${user.email}` : ""), "admin-meta"));
            const buttons = el("div", undefined, "admin-item-buttons");
            if (!LocalDB.isAdmin(user)) {
                buttons.append(button("Remove account", "btn btn--small btn--danger", () => {
                    if (!confirm(`Remove u/${user.username}? Their posts stay, shown as [deleted].`)) return;
                    act(LocalDB.removeUser(user.username));
                }));
            }
            item.append(LocalDB.avatar(user.username, 32), text, buttons);
            return item;
        }));
    }

    function drawAll() {
        drawReports();
        drawProducts();
        drawBoards();
        drawUsers();
    }
    drawAll();
})();

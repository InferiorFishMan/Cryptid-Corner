/* =====================================================================
   COMMUNITY BOARDS (boards.html)
   One page, three views, picked from the address bar:
     boards.html                  all boards + popular threads
     boards.html?board=mothman    one board's threads (?sort=hot|new|top)
     boards.html?thread=nessie-eel  one thread with its replies
   Built-in content comes from js/board-data.js; anything people post is
   saved in their own browser by js/local-db.js and shown on top of it.
   Everything people type is shown with textContent, never as HTML.
   ===================================================================== */

(function () {
    const app = document.getElementById("board-app");
    const bar = document.getElementById("account-bar");
    const params = new URLSearchParams(location.search);
    const here = (location.pathname.split("/").pop() || "boards.html") + location.search;
    const me = LocalDB.currentUser();

    // ---------- small helpers ----------
    function el(tag, text, className) {
        const node = document.createElement(tag);
        if (text !== undefined && text !== null) node.textContent = text;
        if (className) node.className = className;
        return node;
    }
    function link(text, href, className) {
        const a = el("a", text, className);
        a.href = href;
        return a;
    }
    function button(text, className, onClick) {
        const b = el("button", text, className || "btn");
        b.type = "button";
        if (onClick) b.addEventListener("click", onClick);
        return b;
    }
    const enc = encodeURIComponent;
    const logInHref = (mode = "") => "account.html?" + (mode ? "mode=" + mode + "&" : "") + "next=" + enc(here);

    // short message at the bottom of the screen, e.g. "Please log in to vote"
    const toast = el("div", undefined, "toast");
    toast.setAttribute("role", "status");
    toast.hidden = true;
    document.body.append(toast);
    let toastTimer = null;
    function showToast(...parts) {
        toast.replaceChildren(...parts);
        toast.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { toast.hidden = true; }, 6000);
    }
    const askToLogIn = what => showToast("Please ", link("log in", logInHref()), " or ", link("sign up", logInHref("signup")), " " + what + ".");

    // ---------- data: built-in + saved in this browser ----------
    const admin = LocalDB.isAdmin(me);
    const site = LocalDB.site();   // what an admin removed, locked or unlocked (in this browser)
    const allBoards = () => [...BOARDS.map(b => ({ ...b, builtIn: true })), ...LocalDB.boards()]
        .filter(b => !site.hiddenBoards.includes(b.id));
    const findBoard = id => allBoards().find(b => b.id === id);
    const allThreads = () => [...THREADS, ...LocalDB.threads()]
        .filter(t => !site.hiddenThreads.includes(t.id) && findBoard(t.board));
    const allComments = () => [...COMMENTS.map(c => site.removedComments.includes(c.id)
        ? { ...c, body: "[removed by a moderator]", deleted: true, removed: true } : c), ...LocalDB.comments()];
    const isLocked = thread => LocalDB.isLocked(thread);
    const scoreOf = item => (item.score || 0) + LocalDB.voteTotal(item.id);
    const commentCount = threadId => allComments().filter(c => c.thread === threadId && !c.deleted).length;
    const isMine = item => Boolean(me) && LocalDB.keyOf(item.author) === LocalDB.keyOf(me.username);
    const ageInHours = item => (Date.now() - new Date(item.created).getTime()) / 3.6e6;
    const hotness = item => scoreOf(item) / Math.pow(Math.max(ageInHours(item), 0) + 2, 1.5);
    const SORTS = {
        hot: (a, b) => hotness(b) - hotness(a),
        new: (a, b) => new Date(b.created) - new Date(a.created),
        top: (a, b) => scoreOf(b) - scoreOf(a)
    };

    // ---------- pieces used by every view ----------
    function renderAccountBar() {
        if (me) {
            bar.append(LocalDB.avatar(me.username, 26), el("span", "u/" + me.username, "account-name"),
                ...(admin ? [link("Admin page", "admin.html")] : []),
                link("Settings", "account.html"),
                button("Log out", "btn btn--small", () => { LocalDB.logOut(); location.reload(); }));
        } else {
            bar.append(el("span", "Browsing as a guest.", "account-guest"),
                link("Log in", logInHref()), link("Sign up", logInHref("signup"), "btn btn--small"));
        }
    }

    function authorLabel(name) {
        const span = el("span", undefined, "author");
        span.append(name === "[deleted]" ? "[deleted]" : "u/" + name);
        if (MODERATORS.includes(name)) span.append(" ", el("span", "mod", "tag tag--mod"));
        if (LocalDB.isAdmin(LocalDB.findUser(name))) span.append(" ", el("span", "admin", "tag tag--admin"));
        if (me && LocalDB.keyOf(name) === LocalDB.keyOf(me.username)) span.append(" ", el("span", "you", "tag tag--you"));
        return span;
    }

    function boardIcon(board, size = 40) {
        if (board.icon) {
            const img = el("img", undefined, "board-icon");
            img.src = board.icon;
            img.alt = "";
            img.width = img.height = size;
            return img;
        }
        const letter = el("span", (board.title || board.id).charAt(0).toUpperCase(), "board-icon board-icon--letter");
        letter.setAttribute("aria-hidden", "true");
        letter.style.width = letter.style.height = size + "px";
        let hue = 20;
        for (const ch of board.id) hue = (hue * 31 + ch.charCodeAt(0)) % 360;
        letter.style.backgroundColor = `hsl(${hue}, 40%, 35%)`;
        return letter;
    }

    // ▲ score ▼ - clicking the same arrow again takes the vote back
    function voteBox(item, what, horizontal) {
        const box = el("div", undefined, "vote" + (horizontal ? " vote--row" : ""));
        const up = button("▲", "vote-btn vote-btn--up");
        const down = button("▼", "vote-btn vote-btn--down");
        const count = el("span", "", "vote-count");
        up.setAttribute("aria-label", "Upvote " + what);
        down.setAttribute("aria-label", "Downvote " + what);
        function refresh() {
            const mine = LocalDB.myVote(item.id);
            count.textContent = scoreOf(item);
            up.setAttribute("aria-pressed", String(mine === 1));
            down.setAttribute("aria-pressed", String(mine === -1));
        }
        function cast(value) {
            if (!me) return askToLogIn("to vote");
            const result = LocalDB.vote(item.id, value);
            if (!result.ok) return showToast(result.error);
            refresh();
        }
        up.addEventListener("click", () => cast(1));
        down.addEventListener("click", () => cast(-1));
        refresh();
        box.append(up, count, down);
        return box;
    }

    function reportButton(item) {
        const reported = LocalDB.isReported(item.id);
        const b = button(reported ? "Reported" : "Report", "link-btn");
        b.disabled = reported;
        b.addEventListener("click", () => {
            if (!confirm("Report this to the moderators?")) return;
            LocalDB.report(item.id);
            b.textContent = "Reported";
            b.disabled = true;
            showToast("Thanks for reporting it. A moderator will take a look.");
        });
        return b;
    }

    function breadcrumbs(...parts) {
        const nav = el("nav", undefined, "crumbs");
        nav.setAttribute("aria-label", "You are here");
        parts.forEach((part, i) => nav.append(i ? " › " : "", part));
        return nav;
    }

    function formMessage() {
        const p = el("p", "", "form-message");
        p.setAttribute("role", "alert");
        p.hidden = true;
        return p;
    }
    function say(messageEl, text) {
        messageEl.textContent = text;
        messageEl.hidden = !text;
    }

    // picture chooser with a preview; the shrunk picture is kept until the form is sent
    function pictureField(labelText, maxSize = 900) {
        const wrap = el("div", undefined, "form-row");
        const label = el("label", labelText);
        const input = el("input");
        input.type = "file";
        input.accept = "image/*";
        const preview = el("img", undefined, "form-preview");
        preview.alt = "";
        preview.hidden = true;
        const remove = button("Remove picture", "link-btn");
        remove.hidden = true;
        const message = formMessage();
        const field = { value: "", element: wrap, reset() { field.value = ""; input.value = ""; preview.hidden = remove.hidden = true; } };
        input.addEventListener("change", async () => {
            say(message, "");
            if (!input.files[0]) return;
            try {
                field.value = await LocalDB.shrinkImage(input.files[0], maxSize);
                preview.src = field.value;
                preview.hidden = remove.hidden = false;
            } catch (error) {
                field.reset();
                say(message, error.message);
            }
        });
        remove.addEventListener("click", () => field.reset());
        label.append(input);
        wrap.append(label, preview, remove, message);
        return field;
    }

    function textField(labelText, options = {}) {
        const label = el("label", labelText, "form-row");
        const input = el(options.multiline ? "textarea" : "input");
        if (!options.multiline) input.type = "text";
        if (options.rows) input.rows = options.rows;
        if (options.maxLength) input.maxLength = options.maxLength;
        if (options.placeholder) input.placeholder = options.placeholder;
        if (options.required) input.required = true;
        label.append(input);
        return { label, input };
    }

    function threadLink(thread) {
        return "boards.html?thread=" + enc(thread.id);
    }

    function threadRow(thread, showBoardName) {
        const row = el("article", undefined, "thread-row");
        row.append(voteBox(thread, "thread " + thread.title));
        if (thread.image) {
            const thumb = link("", threadLink(thread), "thread-thumb");
            thumb.setAttribute("tabindex", "-1");
            thumb.setAttribute("aria-hidden", "true");
            const img = el("img");
            img.src = thread.image;
            img.alt = "";
            img.loading = "lazy";
            thumb.append(img);
            row.append(thumb);
        }
        const main = el("div", undefined, "thread-main");
        const title = el("h3", undefined, "thread-title");
        title.append(link(thread.title, threadLink(thread)));
        if (isLocked(thread)) title.append(" ", el("span", "Locked", "tag tag--locked"));
        const meta = el("p", undefined, "thread-meta");
        if (showBoardName) meta.append(link("b/" + thread.board, "boards.html?board=" + enc(thread.board)), " · ");
        const comments = commentCount(thread.id);
        meta.append("posted by ", authorLabel(thread.author), " · " + LocalDB.timeAgo(thread.created) +
            " · " + comments + (comments === 1 ? " comment" : " comments"));
        main.append(title, meta);
        row.append(main);
        return row;
    }

    function notFound(title, text) {
        document.title = title + " – Cryptid Corner";
        app.append(breadcrumbs(link("All boards", "boards.html")), el("h1", title, "page-title"),
            el("p", text, "board-empty"), el("p", undefined, "board-empty"));
        app.lastChild.append(link("← Back to all boards", "boards.html"));
    }

    // ================= VIEW 1: all boards =================
    function showAllBoards() {
        document.title = "Community Boards – Cryptid Corner";
        app.append(el("h1", "Community Boards", "page-title"));

        // search + create a board
        const tools = el("div", undefined, "board-tools");
        const searchLabel = el("label", "Find a board", "board-search");
        const search = el("input");
        search.type = "search";
        search.placeholder = "e.g. mothman, nessie…";
        searchLabel.append(search);
        tools.append(searchLabel);

        const createForm = el("form", undefined, "board-form");
        createForm.hidden = true;
        if (me) {
            tools.append(button("Create a board", "btn", () => {
                createForm.hidden = !createForm.hidden;
                if (!createForm.hidden) createForm.querySelector("input").focus();
            }));
        } else {
            tools.append(link("Log in to create a board", logInHref(), "btn"));
        }

        const name = textField("Board name (after b/)", { maxLength: 21, placeholder: "e.g. lakemonsters", required: true });
        const about = textField("What is it about?", { multiline: true, rows: 2, maxLength: 200 });
        const icon = pictureField("Board picture (optional)", 300);
        const createMessage = formMessage();
        const createButton = el("button", "Create board", "btn");
        createButton.type = "submit";
        createForm.append(el("h2", "Create a board", "form-title"), name.label, about.label, icon.element, createMessage, createButton);
        createForm.addEventListener("submit", event => {
            event.preventDefault();
            const result = LocalDB.addBoard(name.input.value, about.input.value, icon.value);
            if (!result.ok) return say(createMessage, result.error);
            location.href = "boards.html?board=" + enc(result.board.id);
        });

        // the boards, busiest first
        const grid = el("div", undefined, "board-grid");
        const threadsPerBoard = new Map();
        allThreads().forEach(t => threadsPerBoard.set(t.board, (threadsPerBoard.get(t.board) || 0) + 1));
        const boards = allBoards().sort((a, b) =>
            (threadsPerBoard.get(b.id) || 0) - (threadsPerBoard.get(a.id) || 0) || a.id.localeCompare(b.id));
        const empty = el("p", "No boards match that search.", "board-empty");
        empty.hidden = true;

        function drawBoards() {
            const words = search.value.trim().toLowerCase();
            const shown = boards.filter(b => !words || [b.id, b.title, b.description].join(" ").toLowerCase().includes(words));
            grid.replaceChildren(...shown.map(board => {
                const card = link("", "boards.html?board=" + enc(board.id), "board-card");
                const text = el("div");
                const n = threadsPerBoard.get(board.id) || 0;
                text.append(el("span", "b/" + board.id, "board-card-name"),
                    el("span", board.description || board.title, "board-card-about"),
                    el("span", n + (n === 1 ? " thread" : " threads"), "board-card-count"));
                card.append(boardIcon(board), text);
                return card;
            }));
            empty.hidden = shown.length > 0;
        }
        search.addEventListener("input", drawBoards);
        drawBoards();

        // popular threads from every board
        const popular = el("section", undefined, "section window");
        const bar = el("div", undefined, "window-bar");
        bar.append(el("h2", "Popular threads"));
        const body = el("div", undefined, "window-body thread-list");
        allThreads().sort(SORTS.hot).slice(0, 8).forEach(t => body.append(threadRow(t, true)));
        popular.append(bar, body);

        const boardsSection = el("section", undefined, "section window");
        const boardsBar = el("div", undefined, "window-bar");
        boardsBar.append(el("h2", "All boards"));
        const boardsBody = el("div", undefined, "window-body");
        boardsBody.append(tools, createForm, grid, empty);
        boardsSection.append(boardsBar, boardsBody);

        app.append(boardsSection, popular);
    }

    // ================= VIEW 2: one board =================
    function showBoard(id) {
        const board = findBoard(id);
        if (!board) return notFound("Board not found", `There's no board called b/${id}. It may only exist in someone else's browser.`);
        document.title = `b/${board.id} – Cryptid Corner`;

        const header = el("header", undefined, "board-header");
        const text = el("div");
        text.append(el("h1", "b/" + board.id, "board-title"));
        if (board.title && board.title !== board.id) text.append(el("p", board.title, "board-subtitle"));
        if (board.description) text.append(el("p", board.description, "board-about"));
        const extra = el("p", undefined, "board-about-meta");
        if (board.builtIn && !["general", "skeptics"].includes(board.id)) {
            extra.append(link(`Read about the ${board.title} in the Bestiary →`, "bestiary.html?q=" + enc(board.title)));
        } else if (board.createdBy) {
            extra.append("Board created by ", authorLabel(board.createdBy), " · " + LocalDB.timeAgo(board.created));
        }
        if (extra.childNodes.length) text.append(extra);
        if (admin) {
            text.append(button("Remove board (admin)", "btn btn--small btn--danger", () => {
                if (!confirm(`Remove b/${board.id}?` + (board.builtIn ? " You can bring it back on the admin page." : " Its threads are deleted too."))) return;
                const result = LocalDB.removeBoard(board.id);
                if (result.ok) location.href = "boards.html"; else showToast(result.error);
            }));
        }
        header.append(boardIcon(board, 56), text);

        // new thread form
        const form = el("form", undefined, "board-form");
        form.hidden = true;
        const title = textField("Title", { maxLength: 140, required: true });
        const body = textField("Text (optional)", { multiline: true, rows: 5, maxLength: 5000 });
        const picture = pictureField("Picture (optional)");
        const alt = textField("Describe the picture (optional, helps people using screen readers)", { maxLength: 200 });
        const message = formMessage();
        const post = el("button", "Post thread", "btn");
        post.type = "submit";
        form.append(el("h2", "New thread in b/" + board.id, "form-title"), title.label, body.label, picture.element, alt.label, message, post);
        form.addEventListener("submit", event => {
            event.preventDefault();
            const result = LocalDB.addThread(board.id, title.input.value, body.input.value, picture.value, alt.input.value);
            if (!result.ok) return say(message, result.error);
            location.href = threadLink(result.thread);
        });

        // toolbar: new thread + sort
        const toolbar = el("div", undefined, "board-toolbar");
        if (me) {
            toolbar.append(button("New thread", "btn", () => {
                form.hidden = !form.hidden;
                if (!form.hidden) title.input.focus();
            }));
        } else {
            toolbar.append(link("Log in to post a thread", logInHref(), "btn"));
        }
        let sort = SORTS[params.get("sort")] ? params.get("sort") : "hot";
        const sortGroup = el("div", undefined, "sort-group");
        sortGroup.setAttribute("role", "group");
        sortGroup.setAttribute("aria-label", "Sort threads");
        const list = el("div", undefined, "thread-list");
        const sortButtons = Object.keys(SORTS).map(key => {
            const b = button(key[0].toUpperCase() + key.slice(1), "sort-btn", () => {
                sort = key;
                drawList();
                try {
                    const url = new URL(location.href);
                    url.searchParams.set("sort", key);
                    history.replaceState(null, "", url);
                } catch (error) { /* optional */ }
            });
            return [key, b];
        });
        sortButtons.forEach(([, b]) => sortGroup.append(b));
        toolbar.append(sortGroup);

        function drawList() {
            sortButtons.forEach(([key, b]) => b.setAttribute("aria-pressed", String(key === sort)));
            const threads = allThreads().filter(t => t.board === board.id).sort(SORTS[sort]);
            list.replaceChildren(...(threads.length
                ? threads.map(t => threadRow(t, false))
                : [el("p", "No threads yet. Start the first one!", "board-empty")]));
        }
        drawList();

        const section = el("section", undefined, "section window");
        const sectionBar = el("div", undefined, "window-bar");
        sectionBar.append(el("h2", "Threads"));
        const sectionBody = el("div", undefined, "window-body");
        sectionBody.append(toolbar, form, list);
        section.append(sectionBar, sectionBody);

        app.append(breadcrumbs(link("All boards", "boards.html"), "b/" + board.id), header, section);
    }

    // ================= VIEW 3: one thread =================
    function showThread(id) {
        const thread = allThreads().find(t => t.id === id);
        if (!thread) return notFound("Thread not found", "It may have been deleted, or it only exists in someone else's browser.");
        const board = findBoard(thread.board) || { id: thread.board, title: thread.board };
        document.title = `${thread.title} – b/${board.id} – Cryptid Corner`;

        // ----- the post -----
        const post = el("article", undefined, "post");
        post.append(voteBox(thread, "thread " + thread.title));
        const content = el("div", undefined, "post-content");
        const meta = el("p", undefined, "post-meta");
        meta.append(LocalDB.avatar(thread.author, 24), " ", authorLabel(thread.author), " · " + LocalDB.timeAgo(thread.created) + " in ",
            link("b/" + board.id, "boards.html?board=" + enc(board.id)));
        content.append(meta, el("h1", thread.title, "post-title"));
        if (isLocked(thread)) content.append(el("p", "This thread is locked by a moderator. New comments are turned off.", "locked-note"));
        if (thread.body) content.append(el("p", thread.body, "post-body"));
        if (thread.image) {
            const img = el("img", undefined, "post-image");
            img.src = thread.image;
            img.alt = thread.imageAlt || "Picture posted with this thread";
            content.append(img);
        }
        const actions = el("div", undefined, "post-actions");
        const count = commentCount(thread.id);
        actions.append(el("span", count + (count === 1 ? " comment" : " comments")), reportButton(thread));
        if (admin) {
            actions.append(button(isLocked(thread) ? "Unlock thread" : "Lock thread", "link-btn", () => {
                const result = LocalDB.setLocked(thread.id, !isLocked(thread));
                if (result.ok) location.reload(); else showToast(result.error);
            }));
            actions.append(button("Remove thread (admin)", "link-btn link-btn--danger", () => {
                if (!confirm("Remove this thread?")) return;
                const result = LocalDB.removeThread(thread.id);
                if (result.ok) location.href = "boards.html?board=" + enc(board.id); else showToast(result.error);
            }));
        }
        if (isMine(thread) && !admin) {
            actions.append(button("Delete thread", "link-btn link-btn--danger", () => {
                if (!confirm("Delete this thread and all its comments?")) return;
                const result = LocalDB.deleteThread(thread.id);
                if (result.ok) location.href = "boards.html?board=" + enc(board.id);
            }));
        }
        content.append(actions);
        post.append(content);

        // ----- new top-level comment -----
        const commentArea = el("div", undefined, "comment-area");
        if (isLocked(thread)) {
            // nothing: the note above explains why
        } else if (me) {
            commentArea.append(commentForm(null, "Add a comment", "Comment"));
        } else {
            const p = el("p", undefined, "comment-login");
            p.append(link("Log in", logInHref()), " or ", link("sign up", logInHref("signup")), " to leave a comment.");
            commentArea.append(p);
        }

        // ----- replies, sorted -----
        let sort = "top";
        const sortSelect = el("select");
        [["top", "Top"], ["new", "Newest"], ["old", "Oldest"]].forEach(([value, label]) => sortSelect.append(new Option(label, value)));
        const sortLabel = el("label", "Sort comments ", "comment-sort");
        sortLabel.append(sortSelect);
        sortSelect.addEventListener("change", () => { sort = sortSelect.value; drawTree(); });
        const tree = el("ul", undefined, "comment-list comment-list--top");
        const COMMENT_SORTS = {
            top: (a, b) => scoreOf(b) - scoreOf(a),
            new: (a, b) => new Date(b.created) - new Date(a.created),
            old: (a, b) => new Date(a.created) - new Date(b.created)
        };

        function drawTree(scrollToId) {
            const all = allComments().filter(c => c.thread === thread.id);
            const childrenOf = parent => all.filter(c => (c.parent || null) === parent).sort(COMMENT_SORTS[sort]);
            const top = childrenOf(null);
            tree.replaceChildren(...(top.length
                ? top.map(c => commentNode(c, childrenOf))
                : [el("li", "No comments yet.", "board-empty")]));
            if (scrollToId) {
                const added = document.getElementById("comment-" + scrollToId);
                if (added) {
                    added.scrollIntoView({ block: "center" });
                    added.classList.add("is-new");
                }
            }
        }

        // a comment form, used for new comments and replies
        function commentForm(parentId, labelText, buttonText, onCancel) {
            const form = el("form", undefined, "comment-form");
            const label = el("label", labelText, "visually-hidden");
            const box = el("textarea");
            box.rows = parentId ? 3 : 4;
            box.maxLength = 5000;
            box.placeholder = parentId ? "Write a reply…" : "What do you think?";
            const id = "box-" + (parentId || "top");
            box.id = id;
            label.htmlFor = id;
            const message = formMessage();
            const row = el("div", undefined, "comment-form-buttons");
            const send = el("button", buttonText, "btn btn--small");
            send.type = "submit";
            row.append(send);
            if (onCancel) row.append(button("Cancel", "link-btn", onCancel));
            form.append(label, box, message, row);
            form.addEventListener("submit", event => {
                event.preventDefault();
                const result = LocalDB.addComment(thread.id, parentId, box.value);
                if (!result.ok) return say(message, result.error);
                box.value = "";
                drawTree(result.comment.id);
                const n = commentCount(thread.id);
                actions.firstChild.textContent = n + (n === 1 ? " comment" : " comments");
            });
            return form;
        }

        function commentNode(comment, childrenOf) {
            const li = el("li", undefined, "comment");
            li.id = "comment-" + comment.id;
            const children = childrenOf(comment.id);

            const head = el("div", undefined, "comment-head");
            const collapse = button("[–]", "collapse-btn");
            collapse.setAttribute("aria-expanded", "true");
            collapse.setAttribute("aria-label", "Hide this comment and its replies");
            const hiddenNote = el("span", "", "comment-hidden-note");
            collapse.addEventListener("click", () => {
                const closed = li.classList.toggle("is-collapsed");
                collapse.textContent = closed ? "[+]" : "[–]";
                collapse.setAttribute("aria-expanded", String(!closed));
                collapse.setAttribute("aria-label", (closed ? "Show" : "Hide") + " this comment and its replies");
                hiddenNote.textContent = closed && children.length ? ` (${children.length} ${children.length === 1 ? "reply" : "replies"} hidden)` : "";
            });
            head.append(collapse, LocalDB.avatar(comment.author, 22), authorLabel(comment.author),
                el("span", LocalDB.timeAgo(comment.created), "comment-time"), hiddenNote);

            const body = el("p", comment.body, "comment-body" + (comment.deleted ? " is-deleted" : ""));
            const actions = el("div", undefined, "comment-actions");
            const replySpot = el("div");
            actions.append(voteBox(comment, "comment by " + comment.author, true));
            if (!isLocked(thread) && !comment.deleted) {
                actions.append(button("Reply", "link-btn", () => {
                    if (!me) return askToLogIn("to reply");
                    if (replySpot.firstChild) return replySpot.querySelector("textarea").focus();
                    replySpot.append(commentForm(comment.id, "Reply to " + comment.author, "Reply", () => replySpot.replaceChildren()));
                    replySpot.querySelector("textarea").focus();
                }));
            }
            if (!comment.deleted) actions.append(reportButton(comment));
            if (admin && !comment.deleted) {
                actions.append(button("Remove (admin)", "link-btn link-btn--danger", () => {
                    if (!confirm("Remove this comment? Its replies stay.")) return;
                    const result = LocalDB.removeComment(comment.id);
                    if (result.ok) location.reload(); else showToast(result.error);
                }));
            }
            if (isMine(comment) && !comment.deleted && !admin) {
                actions.append(button("Delete", "link-btn link-btn--danger", () => {
                    if (!confirm("Delete this comment?")) return;
                    if (LocalDB.deleteComment(comment.id, children.length > 0).ok) drawTree();
                }));
            }

            const replies = el("ul", undefined, "comment-list");
            children.forEach(child => replies.append(commentNode(child, childrenOf)));
            li.append(head, body, actions, replySpot, replies);
            return li;
        }

        drawTree(location.hash.startsWith("#comment-") ? location.hash.slice(9) : null);

        const discussion = el("section", undefined, "section window");
        const discussionBar = el("div", undefined, "window-bar");
        discussionBar.append(el("h2", "Comments"));
        const discussionBody = el("div", undefined, "window-body");
        discussionBody.append(commentArea, sortLabel, tree);
        discussion.append(discussionBar, discussionBody);

        app.append(breadcrumbs(link("All boards", "boards.html"), link("b/" + board.id, "boards.html?board=" + enc(board.id))),
            post, discussion);
    }

    // ---------- start ----------
    renderAccountBar();
    if (!LocalDB.available) {
        app.append(el("p", "This browser blocks saving (maybe a private window), so you can read the boards but not post.", "board-warning"));
    }
    if (params.get("thread")) showThread(params.get("thread"));
    else if (params.get("board")) showBoard(params.get("board"));
    else showAllBoards();
})();

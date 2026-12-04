/* =====================================================================
   ACCOUNTS AND POSTS, SAVED IN THE BROWSER (local-db.js)
   GitHub Pages can't store anything, so this prototype keeps accounts,
   boards, threads, comments, votes and pictures in the visitor's own
   browser (localStorage). Other visitors don't see them.

   Passwords are never saved as typed: they are turned into a one-way
   code with PBKDF2 (a deliberately slow hash) and a random "salt".
   It's still a prototype, so nobody should reuse a real password here.

   It also keeps the admin's changes (removed boards, store products added,
   home page announcement...). Like everything else here, those only
   apply in the browser where the admin made them, and the admin lock is
   a prototype lock: someone using browser developer tools could get past it.

   Used by boards.html, account.html, admin.html, store.html and index.html.
   Load js/board-data.js first where boards are shown.
   ===================================================================== */

const LocalDB = (function () {
    const PREFIX = "cryptidCorner.";
    const USERNAME = /^[A-Za-z0-9_-]{3,20}$/;
    const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const BOARD_ID = /^[a-z0-9-]{3,21}$/;

    // can this browser save anything? (private windows and strict settings can block it)
    let available = false;
    try {
        localStorage.setItem(PREFIX + "check", "1");
        localStorage.removeItem(PREFIX + "check");
        available = true;
    } catch (error) { /* stays false */ }

    function read(name, fallback) {
        try {
            const raw = localStorage.getItem(PREFIX + name);
            return raw ? JSON.parse(raw) : fallback;
        } catch (error) {
            return fallback;
        }
    }
    function write(name, value) {
        try {
            localStorage.setItem(PREFIX + name, JSON.stringify(value));
            return true;
        } catch (error) {
            return false;   // storage full (usually too many pictures) or blocked
        }
    }

    const ok = extra => ({ ok: true, ...extra });
    const fail = message => ({ ok: false, error: message });
    const keyOf = name => String(name || "").trim().toLowerCase();
    const newId = prefix => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
    const now = () => new Date().toISOString();

    // ---------- passwords ----------
    const canHash = Boolean(window.crypto && crypto.subtle && crypto.getRandomValues);
    const toHex = bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");

    async function hashPassword(password, salt) {
        const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
        const bits = await crypto.subtle.deriveBits(
            { name: "PBKDF2", salt: new TextEncoder().encode(salt), iterations: 120000, hash: "SHA-256" },
            material, 256);
        return toHex(bits);
    }

    // ---------- accounts ----------
    // The built-in admin account works in every browser. Only the scrambled password (salt + hash) is
    // stored here, never the password itself. Changing the password in Settings only changes it in
    // that browser; to change it everywhere, make a new salt + hash (see README.md).
    const BUILT_IN_ACCOUNTS = {
        admin: {
            username: "admin", role: "admin", email: "", avatar: "", bio: "Cryptid Corner administrator",
            joined: "2026-11-01T00:00:00Z",
            salt: "3030a729e551877a09998208ba0bb576",
            hash: "5d3155f6f912c0329c1a65650fab33ace9064217cb1b84735b2895377903fac1"
        }
    };

    function users() {
        const saved = read("users", {});
        Object.entries(BUILT_IN_ACCOUNTS).forEach(([key, account]) => {
            saved[key] = { ...account, ...(saved[key] || {}), role: account.role };   // keeps profile changes
        });
        return saved;
    }
    const findUser = name => users()[keyOf(name)] || null;
    const isAdmin = (user = currentUser()) => Boolean(user && user.role === "admin");

    // names already used by the built-in posts can't be registered
    function isBuiltInName(name) {
        const wanted = keyOf(name);
        const authors = [...(typeof THREADS !== "undefined" ? THREADS : []), ...(typeof COMMENTS !== "undefined" ? COMMENTS : [])]
            .map(item => keyOf(item.author));
        return authors.includes(wanted) || ["deleted", "admin", "moderator"].includes(wanted);
    }

    function currentUser() {
        const session = read("session", null);
        return session ? findUser(session) : null;
    }

    function canUseAccounts() {
        if (!available) return fail("This browser doesn't allow websites to save anything (maybe a private window), so accounts can't be used here.");
        if (!canHash) return fail("Accounts need the page to be opened over https.");
        return ok();
    }

    async function signUp(username, password, email) {
        username = String(username).trim();
        email = String(email || "").trim();
        const usable = canUseAccounts();
        if (!usable.ok) return usable;
        if (!USERNAME.test(username)) return fail("Usernames are 3 to 20 letters, numbers, _ or -.");
        if (password.length < 6) return fail("Please use a password of at least 6 characters.");
        if (email && !EMAIL.test(email)) return fail("That email address doesn't look right.");
        const all = users();
        if (all[keyOf(username)] || isBuiltInName(username)) return fail("That username is already taken.");
        const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
        all[keyOf(username)] = {
            username, email, salt, hash: await hashPassword(password, salt),
            avatar: "", bio: "", joined: now()
        };
        if (!write("users", all)) return fail("Couldn't save the account: this browser's storage is full.");
        write("session", keyOf(username));
        return ok();
    }

    async function logIn(username, password) {
        const usable = canUseAccounts();
        if (!usable.ok) return usable;
        const user = findUser(username);
        // same message either way, so nobody can find out which usernames exist
        if (!user || await hashPassword(password, user.salt) !== user.hash) return fail("Wrong username or password.");
        write("session", keyOf(user.username));
        return ok();
    }

    function logOut() {
        try { localStorage.removeItem(PREFIX + "session"); } catch (error) { /* nothing to do */ }
    }

    // email, avatar (picture) and bio can be changed in Settings
    function updateProfile(changes) {
        const me = currentUser();
        if (!me) return fail("Please log in first.");
        if ("email" in changes) {
            changes.email = String(changes.email || "").trim();
            if (changes.email && !EMAIL.test(changes.email)) return fail("That email address doesn't look right.");
        }
        if ("bio" in changes) changes.bio = String(changes.bio || "").trim().slice(0, 300);
        const all = users();
        Object.assign(all[keyOf(me.username)], changes);
        return write("users", all) ? ok() : fail("Couldn't save: this browser's storage is full. Try a smaller picture.");
    }

    async function changePassword(current, next) {
        const me = currentUser();
        if (!me) return fail("Please log in first.");
        if (await hashPassword(current, me.salt) !== me.hash) return fail("Your current password is wrong.");
        if (next.length < 6) return fail("Please use a new password of at least 6 characters.");
        const all = users();
        const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
        Object.assign(all[keyOf(me.username)], { salt, hash: await hashPassword(next, salt) });
        return write("users", all) ? ok() : fail("Couldn't save the new password.");
    }

    // removes an account; its posts stay, shown as written by [deleted] (like Reddit)
    function forgetUser(name) {
        const key = keyOf(name);
        const all = read("users", {});
        delete all[key];
        write("users", all);
        ["threads", "comments", "boards"].forEach(list => {
            write(list, read(list, []).map(item => (keyOf(item.author) === key || keyOf(item.createdBy) === key)
                ? { ...item, author: item.author && "[deleted]", createdBy: item.createdBy && "[deleted]" } : item));
        });
        const votes = read("votes", {});
        delete votes[key];
        write("votes", votes);
    }

    async function deleteAccount(password) {
        const me = currentUser();
        if (!me) return fail("Please log in first.");
        if (isAdmin(me)) return fail("The admin account can't be deleted.");
        if (await hashPassword(password, me.salt) !== me.hash) return fail("That password is wrong.");
        forgetUser(me.username);
        logOut();
        return ok();
    }

    // ---------- boards, threads and comments ----------
    const boards = () => read("boards", []);
    const threads = () => read("threads", []);
    const comments = () => read("comments", []);

    function needUser() {
        const me = currentUser();
        return me ? ok({ me }) : fail("Please log in first.");
    }

    function addBoard(id, description, icon) {
        const check = needUser();
        if (!check.ok) return check;
        id = String(id).trim().toLowerCase();
        if (!BOARD_ID.test(id)) return fail("Board names are 3 to 21 lower-case letters, numbers or dashes.");
        const taken = [...(typeof BOARDS !== "undefined" ? BOARDS : []), ...boards()].some(b => b.id === id);
        if (taken) return fail("There's already a board called b/" + id + ".");
        const board = { id, title: id, description: String(description || "").trim().slice(0, 200), icon: icon || "",
                        createdBy: check.me.username, created: now() };
        return write("boards", [...boards(), board]) ? ok({ board }) : fail("Couldn't save: this browser's storage is full. Try a smaller picture.");
    }

    function addThread(board, title, body, image, imageAlt) {
        const check = needUser();
        if (!check.ok) return check;
        title = String(title).trim();
        if (title.length < 3) return fail("Please give your thread a title.");
        if (title.length > 140) return fail("Titles can be up to 140 characters.");
        const thread = { id: newId("t"), board, title, body: String(body || "").trim().slice(0, 5000), image: image || "",
                         imageAlt: image ? String(imageAlt || "").trim().slice(0, 200) : "",
                         author: check.me.username, created: now(), score: 1 };
        return write("threads", [...threads(), thread]) ? ok({ thread }) : fail("Couldn't save: this browser's storage is full. Try a smaller picture.");
    }

    function addComment(thread, parent, body) {
        const check = needUser();
        if (!check.ok) return check;
        body = String(body).trim();
        if (!body) return fail("Write something first.");
        const comment = { id: newId("c"), thread, parent: parent || null, body: body.slice(0, 5000),
                          author: check.me.username, created: now(), score: 1 };
        return write("comments", [...comments(), comment]) ? ok({ comment }) : fail("Couldn't save your comment.");
    }

    // only your own threads; their comments go too
    function deleteThread(id) {
        const me = currentUser();
        const thread = threads().find(t => t.id === id);
        if (!me || !thread || keyOf(thread.author) !== keyOf(me.username)) return fail("You can only delete your own threads.");
        write("threads", threads().filter(t => t.id !== id));
        write("comments", comments().filter(c => c.thread !== id));
        return ok();
    }

    // a comment with replies becomes "[deleted]" so the replies still make sense (like Reddit)
    function deleteComment(id, hasReplies) {
        const me = currentUser();
        const comment = comments().find(c => c.id === id);
        if (!me || !comment || keyOf(comment.author) !== keyOf(me.username)) return fail("You can only delete your own comments.");
        write("comments", hasReplies
            ? comments().map(c => c.id === id ? { ...c, body: "[deleted]", author: "[deleted]", deleted: true } : c)
            : comments().filter(c => c.id !== id));
        return ok();
    }

    // ---------- votes and reports ----------
    function myVote(itemId) {
        const me = currentUser();
        return me ? (read("votes", {})[keyOf(me.username)] || {})[itemId] || 0 : 0;
    }
    // total of every saved account's votes on this item
    function voteTotal(itemId) {
        return Object.values(read("votes", {})).reduce((sum, mine) => sum + (mine[itemId] || 0), 0);
    }
    // clicking the same arrow again takes the vote back
    function vote(itemId, value) {
        const me = currentUser();
        if (!me) return fail("Please log in to vote.");
        const votes = read("votes", {});
        const mine = votes[keyOf(me.username)] || {};
        if (mine[itemId] === value) delete mine[itemId]; else mine[itemId] = value;
        votes[keyOf(me.username)] = mine;
        return write("votes", votes) ? ok() : fail("Couldn't save your vote.");
    }

    const isReported = itemId => read("reports", []).includes(itemId);
    function report(itemId) {
        const reports = read("reports", []);
        if (!reports.includes(itemId)) write("reports", [...reports, itemId]);
        return ok();
    }

    // ================= ADMIN =================
    function needAdmin() {
        const me = currentUser();
        return isAdmin(me) ? ok({ me }) : fail("Only admins can do that.");
    }

    // site-wide settings the admin controls
    const SITE_DEFAULTS = {
        hiddenBoards: [], hiddenThreads: [], removedComments: [], locked: [], unlocked: [],
        hiddenProducts: [], announcement: "", cotdPin: ""
    };
    const site = () => ({ ...SITE_DEFAULTS, ...read("site", {}) });
    function saveSite(change) {
        const check = needAdmin();
        if (!check.ok) return check;
        return write("site", { ...site(), ...change }) ? ok() : fail("Couldn't save: this browser's storage is full.");
    }
    const withItem = (list, id) => [...new Set([...list, id])];
    const withoutItem = (list, id) => list.filter(x => x !== id);

    // boards: built-in ones are hidden (and can come back), boards people made are deleted with their threads
    function removeBoard(id) {
        const check = needAdmin();
        if (!check.ok) return check;
        if (boards().some(b => b.id === id)) {
            const gone = threads().filter(t => t.board === id).map(t => t.id);
            write("boards", boards().filter(b => b.id !== id));
            write("threads", threads().filter(t => t.board !== id));
            write("comments", comments().filter(c => !gone.includes(c.thread)));
            return ok();
        }
        return saveSite({ hiddenBoards: withItem(site().hiddenBoards, id) });
    }
    const restoreBoard = id => saveSite({ hiddenBoards: withoutItem(site().hiddenBoards, id) });

    function removeThread(id) {
        const check = needAdmin();
        if (!check.ok) return check;
        if (threads().some(t => t.id === id)) {
            write("threads", threads().filter(t => t.id !== id));
            write("comments", comments().filter(c => c.thread !== id));
            return ok();
        }
        return saveSite({ hiddenThreads: withItem(site().hiddenThreads, id) });
    }
    const restoreThread = id => saveSite({ hiddenThreads: withoutItem(site().hiddenThreads, id) });

    // a removed comment stays in the tree as "[removed by a moderator]", so replies still make sense
    function removeComment(id) {
        const check = needAdmin();
        if (!check.ok) return check;
        if (comments().some(c => c.id === id)) {
            write("comments", comments().map(c => c.id === id
                ? { ...c, body: "[removed by a moderator]", deleted: true, removed: true } : c));
            return ok();
        }
        return saveSite({ removedComments: withItem(site().removedComments, id) });
    }

    // built-in threads can start locked (locked: true in js/board-data.js)
    const isLocked = thread => (Boolean(thread.locked) && !site().unlocked.includes(thread.id)) || site().locked.includes(thread.id);
    function setLocked(threadId, locked) {
        const s = site();
        return saveSite(locked
            ? { locked: withItem(s.locked, threadId), unlocked: withoutItem(s.unlocked, threadId) }
            : { locked: withoutItem(s.locked, threadId), unlocked: withItem(s.unlocked, threadId) });
    }

    const reports = () => read("reports", []);
    function dismissReport(id) {
        const check = needAdmin();
        if (!check.ok) return check;
        write("reports", reports().filter(r => r !== id));
        return ok();
    }

    function removeUser(name) {
        const check = needAdmin();
        if (!check.ok) return check;
        const user = findUser(name);
        if (!user) return fail("There's no account called " + name + ".");
        if (isAdmin(user)) return fail("Admin accounts can't be removed.");
        forgetUser(user.username);
        return ok();
    }

    // store products added by the admin (the built-in ones are in js/shop-data.js)
    const products = () => read("products", []);
    function addProduct(details) {
        const check = needAdmin();
        if (!check.ok) return check;
        const name = String(details.name || "").trim();
        const price = Number(details.price);
        const rating = Number(details.rating || 0);
        if (name.length < 2 || name.length > 60) return fail("Product names are 2 to 60 characters.");
        if (!Number.isFinite(price) || price < 0 || price > 100000) return fail("Please enter a price, like 19.99.");
        if (!(rating >= 0 && rating <= 5)) return fail("Ratings go from 0 to 5.");
        const product = {
            id: newId("p"), name, price: Math.round(price * 100) / 100, rating, ratings: rating ? 1 : 0,
            description: String(details.description || "").trim().slice(0, 600),
            image: details.image || "", alt: String(details.alt || name).trim().slice(0, 200), reviews: [], added: now()
        };
        return write("products", [...products(), product]) ? ok({ product })
            : fail("Couldn't save: this browser's storage is full. Try a smaller picture.");
    }
    function removeProduct(id) {
        const check = needAdmin();
        if (!check.ok) return check;
        if (products().some(p => p.id === id)) {
            write("products", products().filter(p => p.id !== id));
            return ok();
        }
        return saveSite({ hiddenProducts: withItem(site().hiddenProducts, id) });
    }
    const restoreProduct = id => saveSite({ hiddenProducts: withoutItem(site().hiddenProducts, id) });

    const setAnnouncement = text => saveSite({ announcement: String(text || "").trim().slice(0, 300) });
    const setCotdPin = id => saveSite({ cotdPin: String(id || "") });
    const allUsers = () => Object.values(users());

    // ---------- pictures ----------
    // does the picture on this canvas have any see-through pixels?
    function hasTransparency(ctx, width, height) {
        const pixels = ctx.getImageData(0, 0, width, height).data;
        for (let i = 3; i < pixels.length; i += 4) {
            if (pixels[i] < 255) return true;
        }
        return false;
    }

    // shrinks a picture before saving, because browsers only allow about 5 MB per site.
    // Pictures with a transparent background keep it (saved as WebP, or PNG where a browser
    // can't make WebP), so cut-out items look right; fully solid pictures are saved as JPEG (smallest).
    function shrinkImage(file, maxSize = 900) {
        return new Promise((resolve, reject) => {
            if (!file || !/^image\//.test(file.type)) return reject(new Error("Please choose a picture file."));
            if (file.size > 15 * 1024 * 1024) return reject(new Error("That picture is too big (15 MB at most)."));
            const url = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () => {
                const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
                const canvas = document.createElement("canvas");
                canvas.width = Math.max(1, Math.round(img.width * scale));
                canvas.height = Math.max(1, Math.round(img.height * scale));
                const ctx = canvas.getContext("2d");
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                URL.revokeObjectURL(url);
                if (hasTransparency(ctx, canvas.width, canvas.height)) {
                    const webp = canvas.toDataURL("image/webp", 0.85);
                    // a browser that can't make WebP quietly gives PNG back, which also keeps transparency
                    return resolve(webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/png"));
                }
                // no see-through parts: JPEG is smallest (JPEG has no transparency, so paint white behind first)
                const solid = document.createElement("canvas");
                solid.width = canvas.width;
                solid.height = canvas.height;
                const solidCtx = solid.getContext("2d");
                solidCtx.fillStyle = "#ffffff";
                solidCtx.fillRect(0, 0, solid.width, solid.height);
                solidCtx.drawImage(canvas, 0, 0);
                resolve(solid.toDataURL("image/jpeg", 0.8));
            };
            img.onerror = () => {
                URL.revokeObjectURL(url);
                reject(new Error("That file couldn't be opened as a picture."));
            };
            img.src = url;
        });
    }

    // ---------- small things both pages need ----------
    function timeAgo(iso) {
        const seconds = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
        const steps = [[60, "second"], [60, "minute"], [24, "hour"], [30, "day"], [12, "month"], [Infinity, "year"]];
        let value = seconds;
        for (const [size, unit] of steps) {
            if (value < size) {
                const n = Math.floor(value);
                return n <= 0 && unit === "second" ? "just now" : `${n} ${unit}${n === 1 ? "" : "s"} ago`;
            }
            value /= size;
        }
        return "";
    }

    // a profile picture, or a coloured circle with the first letter of the name
    function avatar(name, size = 28) {
        const user = findUser(name);
        if (user && user.avatar) {
            const img = document.createElement("img");
            img.src = user.avatar;
            img.alt = "";
            img.className = "avatar";
            img.width = img.height = size;
            return img;
        }
        const circle = document.createElement("span");
        circle.className = "avatar avatar--letter";
        circle.setAttribute("aria-hidden", "true");
        circle.style.width = circle.style.height = size + "px";
        circle.style.fontSize = Math.round(size * 0.5) + "px";
        const label = String(name || "?");
        let hue = 0;
        for (const ch of label) hue = (hue * 31 + ch.charCodeAt(0)) % 360;
        circle.style.backgroundColor = `hsl(${hue}, 45%, 42%)`;
        circle.textContent = label === "[deleted]" ? "?" : label.charAt(0).toUpperCase();
        return circle;
    }

    // only follow "next=" links to pages of this site (never to other websites)
    function safeNext(value, fallback = "boards.html") {
        return /^[\w-]+\.html(\?[\w=&%.\-+]*)?(#[\w-]*)?$/.test(value || "") ? value : fallback;
    }

    return {
        available, canUseAccounts, currentUser, findUser, signUp, logIn, logOut, updateProfile, changePassword,
        deleteAccount, boards, threads, comments, addBoard, addThread, addComment, deleteThread, deleteComment,
        myVote, voteTotal, vote, report, isReported, shrinkImage, timeAgo, avatar, safeNext, keyOf,
        // admin
        isAdmin, site, removeBoard, restoreBoard, removeThread, restoreThread, removeComment, isLocked, setLocked,
        reports, dismissReport, removeUser, allUsers, products, addProduct, removeProduct, restoreProduct,
        setAnnouncement, setCotdPin
    };
})();

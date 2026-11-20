/* =====================================================================
   ACCOUNT PAGE (account.html)
   Logged out: log in or sign up (username + password, email optional).
   Logged in: settings - profile picture, bio, email, password, your
   posts, log out, delete account.
   account.html?mode=signup opens on Sign up; ?next=boards.html?... sends
   people back to where they were after logging in.
   The actual saving is done by js/local-db.js.
   ===================================================================== */

(function () {
    const params = new URLSearchParams(location.search);
    const next = LocalDB.safeNext(params.get("next"), "");
    const $ = id => document.getElementById(id);

    function say(form, text, good) {
        const message = form.querySelector(".form-message");
        message.textContent = text;
        message.hidden = !text;
        message.classList.toggle("is-good", Boolean(good));
    }
    // stops double clicks while a password is being checked (that takes a moment on purpose)
    async function busy(form, work) {
        const submit = form.querySelector('button[type="submit"]');
        submit.disabled = true;
        try { return await work(); } finally { submit.disabled = false; }
    }

    const me = LocalDB.currentUser();
    if (me) showSettings(me); else showLogIn();

    // ================= logged out =================
    function showLogIn() {
        $("logged-out").hidden = false;
        $("account-title").textContent = "Log in or sign up";
        const usable = LocalDB.canUseAccounts();
        if (!usable.ok) {
            document.querySelectorAll(".account-form").forEach(form => {
                say(form, usable.error);
                form.querySelector('button[type="submit"]').disabled = true;
            });
        }

        const tabs = { login: $("tab-login"), signup: $("tab-signup") };
        const panels = { login: $("panel-login"), signup: $("panel-signup") };
        function choose(name, focus) {
            Object.keys(tabs).forEach(key => {
                tabs[key].setAttribute("aria-selected", String(key === name));
                tabs[key].tabIndex = key === name ? 0 : -1;
                panels[key].hidden = key !== name;
            });
            document.title = (name === "signup" ? "Sign up" : "Log in") + " – Cryptid Corner";
            if (focus) panels[name].querySelector("input").focus();
        }
        tabs.login.addEventListener("click", () => choose("login", true));
        tabs.signup.addEventListener("click", () => choose("signup", true));
        // arrow keys move between the two tabs, like most tab lists
        [tabs.login, tabs.signup].forEach(tab => tab.addEventListener("keydown", event => {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            const other = tab === tabs.login ? "signup" : "login";
            choose(other);
            tabs[other].focus();
        }));
        document.querySelectorAll("[data-switch]").forEach(b => b.addEventListener("click", () => choose(b.dataset.switch, true)));
        choose(params.get("mode") === "signup" ? "signup" : "login");

        const goOn = () => { location.href = next || "boards.html"; };

        panels.login.addEventListener("submit", event => {
            event.preventDefault();
            const form = panels.login;
            busy(form, async () => {
                const result = await LocalDB.logIn(form.username.value, form.password.value);
                if (!result.ok) return say(form, result.error);
                goOn();
            });
        });

        panels.signup.addEventListener("submit", event => {
            event.preventDefault();
            const form = panels.signup;
            if (form.password.value !== form.repeat.value) return say(form, "The two passwords don't match.");
            busy(form, async () => {
                const result = await LocalDB.signUp(form.username.value, form.password.value, form.email.value);
                if (!result.ok) return say(form, result.error);
                goOn();
            });
        });
    }

    // ================= logged in =================
    function showSettings(user) {
        $("logged-in").hidden = false;
        $("account-title").textContent = "Settings for u/" + user.username;
        // admins: a way to the admin page, and no "delete account" (the admin account can't be deleted)
        if (LocalDB.isAdmin(user)) {
            const note = document.createElement("p");
            note.className = "prototype-note";
            note.append("You're logged in as an admin. ");
            const adminLink = document.createElement("a");
            adminLink.href = "admin.html";
            adminLink.textContent = "Open the admin page →";
            note.append(adminLink);
            $("logged-in").prepend(note);
            $("delete-form").hidden = true;
        }
        document.title = "Settings – Cryptid Corner";
        if (next) location.href = next;   // already logged in: go straight back

        // ----- profile picture + bio -----
        const profile = $("profile-form");
        let picture = user.avatar || "";
        const drawAvatar = () => {
            const current = LocalDB.currentUser();
            $("avatar-spot").replaceChildren(LocalDB.avatar(current.username, 72));
        };
        drawAvatar();
        profile.bio.value = user.bio || "";
        profile.picture.addEventListener("change", async () => {
            say(profile, "");
            if (!profile.picture.files[0]) return;
            try {
                picture = await LocalDB.shrinkImage(profile.picture.files[0], 200);
                const preview = document.createElement("img");
                preview.src = picture;
                preview.alt = "";
                preview.className = "avatar";
                preview.width = preview.height = 72;
                $("avatar-spot").replaceChildren(preview);
                say(profile, "Press Save profile to keep this picture.", true);
            } catch (error) {
                say(profile, error.message);
            }
        });
        $("remove-picture").addEventListener("click", () => {
            picture = "";
            profile.picture.value = "";
            const result = LocalDB.updateProfile({ avatar: "" });
            drawAvatar();
            say(profile, result.ok ? "Picture removed." : result.error, result.ok);
        });
        profile.addEventListener("submit", event => {
            event.preventDefault();
            const result = LocalDB.updateProfile({ avatar: picture, bio: profile.bio.value });
            if (result.ok) drawAvatar();
            say(profile, result.ok ? "Profile saved." : result.error, result.ok);
        });

        // ----- email -----
        const email = $("email-form");
        email.email.value = user.email || "";
        email.addEventListener("submit", event => {
            event.preventDefault();
            const result = LocalDB.updateProfile({ email: email.email.value });
            say(email, result.ok ? (email.email.value.trim() ? "Email saved." : "Email removed.") : result.error, result.ok);
        });

        // ----- password -----
        const password = $("password-form");
        password.addEventListener("submit", event => {
            event.preventDefault();
            if (password.next.value !== password.repeat.value) return say(password, "The two new passwords don't match.");
            busy(password, async () => {
                const result = await LocalDB.changePassword(password.current.value, password.next.value);
                if (result.ok) password.reset();
                say(password, result.ok ? "Password changed." : result.error, result.ok);
            });
        });

        // ----- your posts -----
        const key = LocalDB.keyOf(user.username);
        const myThreads = LocalDB.threads().filter(t => LocalDB.keyOf(t.author) === key);
        const myComments = LocalDB.comments().filter(c => LocalDB.keyOf(c.author) === key);
        const posts = $("my-posts");
        const summary = document.createElement("p");
        summary.textContent = `${myThreads.length} ${myThreads.length === 1 ? "thread" : "threads"} and ` +
            `${myComments.length} ${myComments.length === 1 ? "comment" : "comments"} saved in this browser.`;
        posts.append(summary);
        if (myThreads.length) {
            const list = document.createElement("ul");
            list.className = "my-posts-list";
            myThreads.forEach(t => {
                const item = document.createElement("li");
                const a = document.createElement("a");
                a.href = "boards.html?thread=" + encodeURIComponent(t.id);
                a.textContent = t.title;
                item.append(a, " in b/" + t.board + " · " + LocalDB.timeAgo(t.created));
                list.append(item);
            });
            posts.append(list);
        }

        // ----- log out / delete -----
        $("log-out").addEventListener("click", () => {
            LocalDB.logOut();
            location.href = "account.html";
        });
        const remove = $("delete-form");
        remove.addEventListener("submit", event => {
            event.preventDefault();
            if (!confirm("Really delete your account? This can't be undone.")) return;
            busy(remove, async () => {
                const result = await LocalDB.deleteAccount(remove.password.value);
                if (!result.ok) return say(remove, result.error);
                location.href = "account.html";
            });
        });
    }
})();

/* =====================================================================
   PUBLISH STORE ITEMS TO GITHUB (admin.html)
   Saves a product straight into the GitHub repo, so it shows on the
   github.io site for everyone (GitHub Pages rebuilds in about a minute):
     - the picture goes to assets/products/<id>.webp (.png or .jpg)
     - js/shop-data.js is rewritten with the product added (or removed)
   It needs a GitHub access token, which the admin pastes once. The token
   is kept in that browser only and is only ever sent to api.github.com.
   ===================================================================== */

const GitHubPublish = (function () {
    const REPO = "InferiorFishMan/Cryptid-Corner";
    const BRANCH = "main";
    const DATA_PATH = "js/shop-data.js";
    const TOKEN_KEY = "cryptidCorner.githubToken";
    const API = "https://api.github.com/repos/" + REPO;

    // ---------- the token (this browser only) ----------
    function getToken() {
        try { return localStorage.getItem(TOKEN_KEY) || ""; } catch (error) { return ""; }
    }
    function saveToken(token) {
        try { localStorage.setItem(TOKEN_KEY, String(token).trim()); return true; } catch (error) { return false; }
    }
    function forgetToken() {
        try { localStorage.removeItem(TOKEN_KEY); } catch (error) { /* nothing saved */ }
    }

    // ---------- talking to GitHub ----------
    async function call(method, path, body) {
        const token = getToken();
        if (!token) throw new Error("Paste a GitHub token first.");
        let response;
        try {
            response = await fetch(API + path, {
                method,
                cache: "no-store",
                headers: {
                    Authorization: "Bearer " + token,
                    Accept: "application/vnd.github+json",
                    ...(body ? { "Content-Type": "application/json" } : {})
                },
                body: body ? JSON.stringify(body) : undefined
            });
        } catch (error) {
            throw new Error("Couldn't reach GitHub. Are you online?");
        }
        if (response.status === 401) throw new Error("GitHub didn't accept the token. It may be mistyped or expired.");
        if (response.status === 403) throw new Error("This token isn't allowed to change the Cryptid Corner repo.");
        if (response.status === 409) {
            const conflict = new Error("Someone changed the file at the same moment. Please try again.");
            conflict.conflict = true;
            throw conflict;
        }
        if (response.status === 404) {
            if (method === "GET") return null;
            throw new Error("This token isn't allowed to change the Cryptid Corner repo.");
        }
        if (!response.ok) throw new Error(`GitHub answered with an error (${response.status}).`);
        return response.status === 204 ? {} : response.json();
    }

    // text <-> base64, with accents and emoji kept intact
    function textToBase64(text) {
        const bytes = new TextEncoder().encode(text);
        let binary = "";
        bytes.forEach(b => { binary += String.fromCharCode(b); });
        return btoa(binary);
    }
    function base64ToText(base64) {
        const binary = atob(base64.replace(/\s/g, ""));
        return new TextDecoder().decode(Uint8Array.from(binary, ch => ch.charCodeAt(0)));
    }

    async function getFile(path) {
        const file = await call("GET", `/contents/${path}?ref=${BRANCH}`);
        return file ? { sha: file.sha, text: file.content ? base64ToText(file.content) : "" } : null;
    }
    async function putFile(path, base64, message, sha) {
        return call("PUT", `/contents/${path}`, { message, content: base64, branch: BRANCH, ...(sha ? { sha } : {}) });
    }

    // checks the token can push to the repo
    async function testToken() {
        const repo = await call("GET", "");
        if (!repo) throw new Error("This token can't see the Cryptid Corner repo.");
        if (!repo.permissions || !repo.permissions.push) throw new Error("This token can read the repo but not change it.");
        return `Connected: this token can publish to ${repo.full_name}.`;
    }

    // ---------- js/shop-data.js ----------
    // the list after "const PRODUCTS = " is plain JSON, so it can be read without running any code
    function readProducts(text) {
        const start = text.indexOf("const PRODUCTS = ");
        const end = text.lastIndexOf("];");
        if (start < 0 || end < 0) throw new Error("js/shop-data.js isn't in the expected format.");
        return { header: text.slice(0, start), products: JSON.parse(text.slice(start + "const PRODUCTS = ".length, end + 1)) };
    }
    function writeProducts(header, products) {
        return header + "const PRODUCTS = [\n" + products.map(p => "  " + JSON.stringify(p)).join(",\n") + "\n];\n";
    }

    // reads the newest file, changes the list, writes it back (tries once more if it changed meanwhile)
    async function changeProducts(change, message) {
        for (let attempt = 0; attempt < 2; attempt++) {
            const file = await getFile(DATA_PATH);
            if (!file) throw new Error("Couldn't find js/shop-data.js on GitHub.");
            const { header, products } = readProducts(file.text);
            try {
                await putFile(DATA_PATH, textToBase64(writeProducts(header, change(products))), message, file.sha);
                return;
            } catch (error) {
                if (!error.conflict || attempt === 1) throw error;
            }
        }
    }

    // ---------- publish / remove ----------
    async function publishProduct(product) {
        let image = product.image || "";
        if (image.startsWith("data:")) {                       // a picture from the computer: upload it first
            // the file ending follows the picture's type, so transparent WebP/PNG pictures stay transparent
            const type = (image.match(/^data:image\/(\w+)/) || [, "jpeg"])[1];
            const path = `assets/products/${product.id}.${type === "jpeg" ? "jpg" : type}`;
            const existing = await getFile(path);
            await putFile(path, image.split(",")[1], `Add picture for store item: ${product.name}`, existing && existing.sha);
            image = path;
        }
        const clean = {
            id: product.id, name: product.name, price: product.price, rating: product.rating || 0,
            ratings: product.ratings || 0, image, alt: product.alt || product.name,
            description: product.description || "", reviews: product.reviews || []
        };
        await changeProducts(list => [...list.filter(p => p.id !== clean.id), clean], `Add store item: ${product.name}`);
        return clean;
    }

    async function unpublishProduct(product) {
        await changeProducts(list => list.filter(p => p.id !== product.id), `Remove store item: ${product.name}`);
        if ((product.image || "").startsWith("assets/products/")) {   // only pictures this tool uploaded
            const picture = await getFile(product.image);
            if (picture) await call("DELETE", `/contents/${product.image}`,
                { message: `Remove picture for store item: ${product.name}`, sha: picture.sha, branch: BRANCH });
        }
    }

    return { REPO, getToken, saveToken, forgetToken, testToken, publishProduct, unpublishProduct, readProducts, writeProducts };
})();

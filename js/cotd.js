/* =====================================================================
   CRYPTID OF THE DAY (index.html)
   Picks a different cryptid every day, only from creatures with enough
   information to be worth a visit:
   - every hand-written entry in js/cryptids.js (like the Loveland Frog)
   - Wikipedia cryptids from js/world-cryptids.js that have a picture
     and at least a paragraph of description
   Everyone sees the same cryptid on the same day. Folklore creatures
   aren't used, because the box says "Cryptid".
   The box stays invisible until it's filled in (class "cotd-loading"),
   so no placeholder flashes first. Without JavaScript it shows a link
   to the Bestiary instead.
   ===================================================================== */

(function () {
    const box = document.querySelector(".cotd .window-body");
    const card = box && box.querySelector(".card");
    if (!card) return;
    const reveal = () => box.classList.remove("cotd-loading");

    // if the creature lists didn't load, show a way to the Bestiary rather than an empty box
    function fallback() {
        card.querySelector("img").src = "assets/cryptid-placeholder.svg";
        card.querySelector("span").textContent = "Browse the Bestiary";
        reveal();
    }
    if (typeof CRYPTIDS === "undefined") return fallback();

    const MIN_SUMMARY = 250;   // characters of description a Wikipedia entry needs
    const world = typeof WORLD_CRYPTIDS !== "undefined" ? WORLD_CRYPTIDS : [];
    const handWritten = new Set(CRYPTIDS.flatMap(c => [c.name, ...c.aliases]).map(n => n.toLowerCase()));

    const choices = [
        ...CRYPTIDS.map(c => ({
            id: c.id, name: c.name, image: c.image, alt: c.imageAlt, place: c.region, text: c.description
        })),
        ...world
            .filter(w => w.kind === "cryptid" && w.image && w.summary.length >= MIN_SUMMARY && !handWritten.has(w.name.toLowerCase()))
            .map(w => ({
                id: w.id, name: w.name, image: w.image.src, alt: w.image.alt, place: w.countries.join(", "), text: w.summary
            }))
    ];
    if (!choices.length) return fallback();

    // a fixed shuffle (by a number made from each id), so the days don't follow the alphabet
    const number = text => [...text].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);
    choices.sort((a, b) => number(a.id) - number(b.id) || a.id.localeCompare(b.id));

    // today's date (the visitor's own calendar day) -> which cryptid
    const today = new Date();
    const dayNumber = Math.floor(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86400000);
    // an admin can pin one cryptid on admin.html; otherwise it changes every day
    const pinned = typeof LocalDB !== "undefined" ? LocalDB.site().cotdPin : "";
    const pick = choices.find(c => c.id === pinned) || choices[dayNumber % choices.length];

    const firstSentence = (String(pick.text).match(/^.*?[.!?](?=\s|$)/) || [pick.text])[0];
    const teaser = firstSentence.length > 170 ? firstSentence.slice(0, 169).trimEnd() + "…" : firstSentence;

    card.href = "cryptid.html?id=" + encodeURIComponent(pick.id);
    const img = card.querySelector("img");
    img.src = pick.image;
    img.alt = pick.alt || "Picture of " + pick.name;
    card.querySelector("span").textContent = pick.name;

    const place = document.createElement("p");
    place.className = "cotd-place";
    place.textContent = pick.place;
    const text = document.createElement("p");
    text.className = "cotd-teaser";
    text.textContent = teaser + " ";
    const more = document.createElement("a");
    more.href = card.href;
    more.textContent = "Read more →";
    text.append(more);
    const note = document.createElement("p");
    note.className = "cotd-note";
    note.textContent = "A new cryptid every day.";
    // beside the picture, so the box keeps its height (the floating creatures are placed by it)
    const info = document.createElement("div");
    info.className = "cotd-info";
    info.append(place, text, note);
    card.after(info);
    reveal();
})();

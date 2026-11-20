/* =====================================================================
   HOME PAGE ANNOUNCEMENT (index.html)
   Shows the announcement an admin set on admin.html (saved in this
   browser by js/local-db.js). It goes above the boxes, not inside them,
   so the floating creatures (placed in % of those boxes) don't move.
   ===================================================================== */

(function () {
    if (typeof LocalDB === "undefined") return;
    const text = LocalDB.site().announcement;
    const column = document.querySelector(".main-column");
    if (!text || !column) return;
    const banner = document.createElement("p");
    banner.className = "announcement";
    banner.setAttribute("role", "status");
    const label = document.createElement("strong");
    label.textContent = "Announcement: ";
    banner.append(label, text);
    column.prepend(banner);
})();

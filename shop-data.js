/* On The Record /shop — live-store sync (data + behavior lane, Wave 2).
   Source of truth: the LIVE Fourthwall storefront
   https://flaglercoastal-shop.fourthwall.com (public store name:
   "Flagler Coastal Supply Co."), fetched and verified 2026-12-05.
   Product names, prices, ordering and product paths below match the
   storefront character-for-character at fetch time (CONSISTENCY GATE:
   no name or figure here may disagree with the live store or with
   ~/workspace/flagler-coastal/canonical-facts.md).
   16 products in storefront order: 9 Flagler Coastal + 7 On The Record.
   This file only renders data into the existing shop grid using the
   existing class hooks (.grid, .item, .ph, .meta, .price) — it defines
   no HTML structure of its own and no CSS. */
(function () {
  "use strict";
  var STORE_URL = "https://flaglercoastal-shop.fourthwall.com";
  var CDN = "https://cdn.fourthwall.com/customizations/sh_bbce7754-d7ed-439d-9744-314d58c573ee/";

  var PRODUCTS = [
    { name: "Scan Me \u2014 Flagler Coastal QR Sticker", price: "$2.91", path: "/products/scan-me-flagler-coastal-qr-sticker", meta: "Vinyl sticker, 3\u2033 \u00D7 3\u2033", img: "https://imgproxy.fourthwall.dev/jo9q6yLOZEi7kAcgDYz22_rHCqnpJqlXYlaZHPZ_6nQ/w:1920/sm:1/enc/KfPBCI8_axVZ6Qwa/MhAUjQ04maoEe--4/NtFiryjm7lTHMhvP/TTnH6PgNsnTtQBK-/_IQiTtxb-y_AnlBq/egjuvUmeh-Ho3hmi/0izM0XzO3QjPGCQY/wcp-znu8UW9qXuX6/srfsRym6bEksLnYk/s4wO8m1qLoxRMdtT/v2D_TB9y3vCrmTQj/0dw95klzYNcdcnmY/IQ_fNtyTET0gONOG/fP2Gw6a94-YmGJlR/Syp7TSUKsMc.jpg", alt: "Scan Me \u2014 Flagler Coastal QR Sticker" },
    { name: "Scan Me \u2014 On The Record QR Sticker", price: "$4.44", path: "/products/scan-me-on-the-record-qr-sticker", meta: "Vinyl sticker, 2\u2033 \u00D7 2\u2033", img: "https://imgproxy.fourthwall.dev/CS3NHD92UZ7BeltqAiVi2XWm37pqRFRCpv7eJBE0Z98/w:1920/sm:1/enc/Obg0Vy76w90l9viA/bNsG_0OvBVJJzcIA/Lk2zuwNJDugRLHPa/B7ZM2HkjTFE9gdNJ/GDZbfaz6GLhkYHao/RVDFDtzIMa9bymNg/rvSGYniGl983PVdO/rbwg3eRm02BClZL_/xhTS0stD5lLXYg2f/k97dH05oJWuxUOzs/dzYr7fIkKpHl-dpK/d3VGkeKAXpSVuOzF/KgVJ4LTb8irutgwA/G_XnogKd9t4yi2cp/6zQPQchuVIY.jpg", alt: "Scan Me \u2014 On The Record QR Sticker" },
    { name: "Flagler Coastal Hoodie", price: "$58.00", path: "/products/flagler-coastal-hoodie-2", meta: "Midweight cotton-blend hoodie", img: CDN + "cdc4a2d7-3c06-44bc-9823-975e3bfcf57c.webp", alt: "White hoodie with the Flagler Coastal logo on the chest" },
    { name: "Flagler Coastal Heavyweight Tee", price: "$33.00", path: "/products/flagler-coastal-heavyweight-tee-2", meta: "Garment-dyed Comfort Colors cotton", img: CDN + "abcdb01f-727d-4208-b7c7-26dc7cd144eb.webp", alt: "White tee with the Flagler Coastal logo on the chest" },
    { name: "Flagler Coastal Work Polo", price: "$30.00", path: "/products/flagler-coastal-work-polo-2", meta: "Polyester-blend polo with side vents", img: CDN + "fb9bcceb-c3d5-4a60-872c-270c112beed3.webp", alt: "Navy polo with a small Flagler Coastal logo on the chest" },
    { name: "Flagler Coastal Work Polo \u2013 Light", price: "$30.00", path: "/products/flagler-coastal-work-polo-light", meta: "Stone and white", img: CDN + "49933438-18bb-4acf-80d5-513661a35f25.webp", alt: "Stone polo with the Flagler Coastal logo on the chest" },
    { name: "Flagler Coastal Performance Tee", price: "$25.00", path: "/products/flagler-coastal-performance-tee-2", meta: "Lightweight and breathable", img: CDN + "6b66b2d9-d90b-4542-906f-9bd36dde275e.webp", alt: "Navy performance tee with a small chest logo" },
    { name: "Flagler Coastal Tumbler", price: "$35.00", path: "/products/flagler-coastal-tumbler", meta: "20 oz, insulated", img: CDN + "af0efe9a-b22f-46a3-bfdd-37601c253537.webp", alt: "White insulated tumbler with the Flagler Coastal logo" },
    { name: "Flagler Coastal Mug", price: "$16.00", path: "/products/flagler-coastal-mug", meta: "11 oz ceramic", img: CDN + "e07d8cc6-2861-4f69-bcb0-5c7accc609c2.webp", alt: "White mug with the Flagler Coastal logo" },
    { name: "Flagler Coastal Sticker", price: "$8.00", path: "/products/flagler-coastal-sticker", meta: "3 inch, kiss-cut", img: CDN + "ae3f96cd-c4e9-4404-9cee-21dc57a004f6.webp", alt: "Flagler Coastal logo sticker" },
    { name: "On The Record Hoodie", price: "$50.00", path: "/products/on-the-record-hoodie", meta: "Heavyweight premium hoodie", img: "https://imgproxy.fourthwall.dev/_3HQqAABkE2mfC4OHgs_HUuTYop4iI1vVg6S3WdUKgE/w:1920/sm:1/enc/wTXRdAsDLpBZtM9s/G1Wjp1qhvpOUpAcX/nzoU74aH0QmMhmKp/S3my1XcEPx3Epk2V/hXi5vl4N2y9sebxn/cLZz-XVdP0_S8XFi/vZa8IcK6vMWRSU8E/kShTSNuPUgwexSq8/Ix3tvelJAN3pZea5/gHq8Zrxdlhz81Qp8/IHM4Zoo3W-PeyTY1/7VdTv26PgF821s13/FUqleA1HtH44rW8W/GYLbzBXrcQmfttdd/vbl0p_APrp0.jpg", alt: "On The Record Hoodie" },
    { name: "On The Record Hardcover Journal", price: "$23.00", path: "/products/on-the-record-hardcover-journal", meta: "Hardcover, 80 lined pages", img: "https://imgproxy.fourthwall.dev/BtapN8NOrdqDt_b7O3Q7cDdnKQJ4Riiv1PaAgz-O9C8/w:1920/sm:1/enc/GZNT7dC00HaS3NsO/Xg0Xbs2WjUc7hLmJ/EKP2oAWLj79wLIzB/IO8klNoOr48xHQ6W/uu6ZVGR7RSHDqz-8/wm8h7u8pADggJzNu/uXd1daXPjeP0wsGs/rzQlnk-J2XqQW5fA/jj1VNsriSaKxqqF1/gEe-myiC4MWt_XHA/2OxhcPJthLq9xrZf/liKboFQbM6sV3Tsj/zeDb9fvKIj69Rxqu/3m97LNQuthpkJHMO/NEocOarRIBo.jpg", alt: "On The Record Hardcover Journal" },
    { name: "On The Record Mug", price: "$14.00", path: "/products/on-the-record-mug", meta: "11 oz ceramic", img: "https://imgproxy.fourthwall.dev/VUY9A9_ANjzYZZBGombj67NWdqo_FM1pSEOMqtBvu2k/w:1920/sm:1/enc/ML3yVYv90vo2OHDQ/_q-hOLcg4Cl7B71T/cQvj3WFKv7kZfQGR/f8PWb5Ieil0_3EIx/0jCT-N9cAe8KTU0U/7K1OMgKQuvMCRWh0/JfCw32_LVfF4QDk3/0UrjLtqDGY5u0ja3/udSN0Gy2ql3l0M_o/XNaOgIGthJCnPk83/2kEuQ7PPHS30B19m/SmuSYFm-Ce4BkBf1/NvctEAaS58G30Px2/oqDt1MYVCgrHD6tF/O07ne5t6PYo.jpg", alt: "On The Record Mug" },
    { name: "On The Record Tumbler", price: "$32.00", path: "/products/on-the-record-tumbler", meta: "20 oz, insulated", img: "https://imgproxy.fourthwall.dev/mKQJItajKR2rmViLUXxOEdDxd7_qbZ173QdsvMqcAAM/w:1920/sm:1/enc/7oVY2sbBO8PwcTaR/nqc8dw1j-bEnRhWo/kwJErHfDzzE113dD/hxc0lL8eJMrdeuGk/Zp_SCFQqsi036V5i/3VDYPff2DzYQs6zZ/eOdpyOnci1PyoOTY/PuboVEx-DTT7fUmd/Z1iKBZxo77JaDbSu/37UxVAU9t2hyvnOa/E3VmI6JHTAenytJA/Z5m_prpCwR2ulLm1/NgCGoFabXehVpgA-/8msYxJCqFy-hmaVj/qdJEhqKCdb0.jpg", alt: "On The Record Tumbler" },
    { name: "On The Record Tote Bag", price: "$26.00", path: "/products/on-the-record-tote-bag", meta: "Organic cotton tote", img: "https://imgproxy.fourthwall.dev/jbWAG0dOKFwa8PC5g2sOGqWJ224XQMlWFHIMxaHyNyQ/w:1920/sm:1/enc/SlSb1lPKEdPJ-PER/1KHe5E21Trldk_PO/bu0QqcG6THLBA_eO/DoxZnU_Yi998yVk4/PxNJLV-c8YkoUMF5/Bf-KVIifv2UhD86y/cqXd8WdsLQlUrRf4/nh4lA2iKVgAHK9HG/q7ha8oJgALIXjDKF/gNZwhumdkZ8x8IAR/0G72ZnRlK6zvkmsK/sQ47bCmPv8-HuwuB/FRtpevaUEviZ6KRi/gHUV3s1Z4ytsBHKJ/ZT0O6Vnbz2s.jpg", alt: "On The Record Tote Bag" },
    { name: "OTR Sticker", price: "$5.00", path: "/products/otr-sticker", meta: "2 inch, die-cut", img: "https://imgproxy.fourthwall.dev/9w6Oi0hMPqXpB4z-9veFTDX_rNM9hk38kFD4Ig3r_xY/w:1920/sm:1/enc/yL8pHzTJ2eXL08I4/UVsMK4JVhdpTd_M-/1b180Xg25g-lTCnr/gkt2tIRPnQRfTlWM/2mP3HHgYwsSF79Oz/_gAnK9OHyOh76jCV/n4QJYU_FJHLMri97/IihnmGCyGRLSDHl1/kz9rMj78AtHo1DgK/hSyvfD9bBhKDKIa2/nGnx_669zKqp4dw7/zR6t3G_CLo2c1j_n/stLV2vu9Wb8iMjCI/kjDGx4zztpRXeirb/OUs9xU7GVLw.jpg", alt: "OTR Sticker" }
  ];

  window.__shopProducts = PRODUCTS;
  window.__shopSync = { store: STORE_URL, storeName: "Flagler Coastal Supply Co.", count: PRODUCTS.length, syncedFrom: "live Fourthwall storefront, fetched 2026-12-05" };

  function renderShop() {
    var grid = document.querySelector("section.grid[aria-label='Products']") || document.querySelector(".grid");
    if (!grid || grid.getAttribute("data-shop-rendered") === "1") return;
    grid.setAttribute("data-shop-rendered", "1");
    grid.innerHTML = "";
    PRODUCTS.forEach(function (p) {
      var a = document.createElement("a");
      a.className = "item";
      a.href = STORE_URL + p.path;
      a.target = "_blank";
      a.rel = "noopener";
      a.setAttribute("data-store-link", "");
      a.setAttribute("data-path", p.path);
      var ph = document.createElement("div");
      ph.className = "ph";
      var img = document.createElement("img");
      img.src = p.img;
      img.alt = p.alt;
      img.loading = "lazy";
      img.width = 768;
      img.height = 1024;
      ph.appendChild(img);
      var b = document.createElement("b");
      b.textContent = p.name;
      var meta = document.createElement("span");
      meta.className = "meta";
      meta.textContent = p.meta;
      var price = document.createElement("span");
      price.className = "price";
      price.textContent = p.price;
      a.appendChild(ph);
      a.appendChild(b);
      a.appendChild(meta);
      a.appendChild(price);
      grid.appendChild(a);
    });
    /* Header / CTA store links (no data-path) point at the store root. */
    document.querySelectorAll("[data-store-link]").forEach(function (el) {
      if (!el.getAttribute("data-path")) {
        el.href = STORE_URL;
        el.target = "_blank";
        el.rel = "noopener";
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", renderShop);
  else renderShop();
})();

/* =====================================================================
   STORE PRODUCTS (store.html)
   Every product in the store, in the order shown under "Featured".
   The admin page's "Publish to github.io" button rewrites this file, so
   keep the list as plain JSON: "quoted" keys, no comments inside it.
   To add a product by hand, copy one { ... } line and change the values.

     id           short name used in links (letters, numbers, dashes)
     name         product name
     price        in dollars, e.g. 20.99
     rating       average stars, 0 to 5
     ratings      how many people rated it
     image, alt   picture in /assets and a short description of it
     description  what it is
     reviews      { "stars", "text", "author" } for each review
   ===================================================================== */

const PRODUCTS = [
  {"id":"bigfootscent","name":"Bigfoot Scent","price":20.99,"rating":2,"ratings":1,"image":"assets/RMRBugSpray.png","alt":"Bigfoot scent","description":"A powerful, long-lasting scent that attracts Bigfoots. Perfect for outdoor Bigfoot hunting.","reviews":[{"stars":1,"text":"This stuff stinks!","author":"John Foot"}]},
  {"id":"idk","name":"idk","price":2000.99,"rating":4.2,"ratings":128,"image":"assets/depositphotos_153432622-stock-photo-stressed-furious-and-confused-man.jpg","alt":"no idea what to put here :/","description":"I don't know what to put here either :/","reviews":[{"stars":5,"text":"I don't know what I bought but I LOVE IT!!","author":"Dude Guy"},{"stars":5,"text":"Best thing that came to my life bro.","author":"Gal Gal"}]},
  {"id":"p-mx8q0mqrft7ln","name":"test item","price":50,"rating":4,"ratings":1,"image":"assets/products/p-mx8q0mqrft7ln.jpg","alt":"test item","description":"testing","reviews":[]}
];

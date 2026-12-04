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
  {"id":"p-mx8qace6y3uea","name":"Goat hoofs","price":15.99,"rating":3.9,"ratings":1,"image":"assets/products/p-mx8qace6y3uea.jpg","alt":"4 goat hoofs aligned","description":"Attracts any carnivoreous cryptids in the area and lures them off their hideouts (works wonders against a chupacabra)","reviews":[]},
  {"id":"p-mx8t7b8fsu34d","name":"Ice Crown","price":100000,"rating":3.2,"ratings":1,"image":"assets/products/p-mx8t7b8fsu34d.jpg","alt":"crown with 3 jewels to the left, middle, and right of it","description":"the crown bestows powers over ice and snow to its wearer, allowing them to generate and control it at will. They can unleash blasts of ice magic, create ice out of thin air, and even change the temperature to turn entire landscapes into much colder ones.","reviews":[]}
];

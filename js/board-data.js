/* =====================================================================
   BUILT-IN BOARDS, THREADS AND REPLIES (boards.html)
   These are the same for every visitor. Anything people post themselves
   is saved in their own browser by js/local-db.js and shown on top.

   TO ADD A BOARD: copy one line in BOARDS. "id" is what shows after b/
   (lower case, no spaces) and is used in links: boards.html?board=mothman
   TO ADD A THREAD: copy one block in THREADS; its replies go in COMMENTS
   with "thread" set to the thread's id. A reply to a reply sets "parent"
   to the id of the comment it answers.
   ===================================================================== */

const MODERATORS = ["ModeratorMossy"];

// a gentle reminder for boards about creatures from living cultural traditions
const RESPECT = "This creature comes from living cultural traditions. Share and question stories respectfully: they are heritage, not just monsters.";

const BOARDS = [
  { id: "general", title: "General", description: "Anything cryptid-related that doesn't fit another board. New here? Say hello!" },
  { id: "skeptics", title: "Skeptics' Corner", description: "Possible explanations, debunks and hard questions. Doubt is welcome, insults are not." },
  { id: "mothman", title: "Mothman", description: "Red eyes, big wings and Point Pleasant, West Virginia." },
  { id: "bigfoot", title: "Bigfoot", description: "Sasquatch sightings, footprints, wood knocks and blurry photos." },
  { id: "nessie", title: "Nessie", description: "The Loch Ness Monster: humps, sonar and boat wakes." },
  { id: "jerseydevil", title: "Jersey Devil", description: "Hoofprints and screams in the New Jersey Pine Barrens." },
  { id: "chupacabra", title: "Chupacabra", description: "The goat-sucker, from Puerto Rico to Texas." },
  { id: "wendigo", title: "Wendigo", description: "The Wendigo comes from the traditions of Algonquian-speaking peoples. " + RESPECT },
  { id: "flatwoodsmonster", title: "Flatwoods Monster", description: "The glowing giant of Braxton County, 1952." },
  { id: "lovelandfrog", title: "Loveland Frog", description: "Frog-faced humanoids by the Little Miami River, Ohio." },
  { id: "doverdemon", title: "Dover Demon", description: "Big head, glowing eyes, Dover, Massachusetts, 1977." },
  { id: "mongoliandeathworm", title: "Mongolian Death Worm", description: "The olgoi-khorkhoi of the Gobi Desert." },
  { id: "fresnonightcrawler", title: "Fresno Nightcrawler", description: "Walking trousers caught on camera." },
  { id: "skunkape", title: "Skunk Ape", description: "Florida's smelly swamp ape." },
  { id: "ogopogo", title: "Ogopogo", description: "The lake creature of Okanagan Lake, British Columbia. " + RESPECT },
  { id: "mokelembembe", title: "Mokele-mbembe", description: "The river creature of the Congo Basin. " + RESPECT },
  { id: "ahool", title: "Ahool", description: "The giant bat of Java's mountain forests." },
  { id: "bunyip", title: "Bunyip", description: "The water creature from Aboriginal Australian traditions. " + RESPECT },
  { id: "yowie", title: "Yowie", description: "Australia's hairy hominid. " + RESPECT },
  { id: "hopkinsvillegoblin", title: "Hopkinsville Goblin", description: "The Kelly, Kentucky encounter of 1955." },
  { id: "beastofbrayroad", title: "Beast of Bray Road", description: "Upright wolves near Elkhorn, Wisconsin." },
  { id: "mapinguari", title: "Mapinguari", description: "The giant of the Amazon rainforest. " + RESPECT },
  { id: "tatselwurm", title: "Tatzelwurm", description: "The stubby cat-faced lizard of the Alps." },
  { id: "slide-rockbolter", title: "Slide-Rock Bolter", description: "A lumberjack tall tale from the Colorado mountains." },
  { id: "blackshuck", title: "Black Shuck", description: "The great black dog of East Anglia." },
  { id: "kelpie", title: "Kelpie", description: "Shape-shifting water horses of Scottish lochs and rivers." },
  { id: "melonsheads", title: "Melon Heads", description: "Big-headed figures in the woods of Connecticut, Ohio and Michigan." },
  { id: "jackalope", title: "Jackalope", description: "Antlered jackrabbits, taxidermy and tall tales from Wyoming." },
  { id: "snallygaster", title: "Snallygaster", description: "Maryland's winged one-eyed beast." },
  { id: "enfieldhorror", title: "Enfield Horror", description: "The three-legged creature of Enfield, Illinois." },
  { id: "caddy", title: "Caddy", description: "Cadborosaurus, the sea serpent of British Columbia's coast." },
  { id: "trunko", title: "Trunko", description: "The white, trunked sea creature of Margate, South Africa." },
  { id: "ningen", title: "Ningen", description: "Pale giants of the Southern Ocean, an internet-age legend." },
  { id: "hidebehind", title: "Hidebehind", description: "The logging-camp creature nobody has ever seen." },
  { id: "ropen", title: "Ropen", description: "The flying creature reported in Papua New Guinea." }
];

const THREADS = [
  {
    id: "bigfoot-made-out", board: "bigfoot", author: "SquatchSweetheart", created: "2026-11-05T21:14:00Z", score: 412,
    title: "Bigfoot and I made out (TW: Graphic Content)",
    image: "assets/thread-162048.webp",
    body: "Okay hear me out. Camping in the Cascades, 2 a.m., something big and hairy sits down next to me by the fire. It smelled like wet dog and pine needles. I'm not saying more.\n\nThe only evidence I have is this book cover because my phone died."
  },
  {
    id: "gnomes-cryptids", board: "general", author: "GardenGuardian", created: "2026-11-05T16:29:00Z", score: 167,
    title: "are gnomes cryptids? SERIOUS ANSWERS ONLY",
    image: "assets/thread-162915.webp",
    body: "My grandma swears the gnome in her garden moves at night. Does that count as a cryptid or is it just folklore? Serious answers please, she's watching."
  },
  {
    id: "weird-dog", board: "general", author: "TrailCamTom", created: "2026-11-06T03:40:00Z", score: 238,
    title: "Found a weird dog. Is this a cryptid?",
    image: "assets/thread-164003.webp",
    body: "My trail camera caught this behind the shed last night. Thin, pale, glowing eyes, no fur on the tail. It was gone by morning. What is it?"
  },
  {
    id: "cryptid-taste", board: "general", author: "HungryHunter", created: "2026-11-07T19:29:00Z", score: 96,
    title: "What do Cryptids probably taste like?",
    image: "assets/thread-192950.webp",
    body: "Purely hypothetical question. Asking for science."
  },
  {
    id: "truth-nuke", board: "skeptics", author: "xX_TruthNuke_Xx", created: "2026-11-08T19:32:00Z", score: -14,
    title: "yall are stupid cryptids are fake *TRUTHNUKKKE*",
    image: "assets/thread-193245.webp",
    body: "Not ONE of you has a single clear photo. Checkmate."
  },
  {
    id: "hunt-skinwalkers", board: "general", author: "NightHunter66", created: "2026-11-08T19:31:00Z", score: 12, locked: true,
    title: "How to hunt skinwalkers",
    image: "assets/thread-193153.webp",
    body: "What gear do I need to track one down? Thinking of driving out to the Southwest next month."
  },
  {
    id: "tnt-area-ama", board: "mothman", author: "MothWatcher_WV", created: "2026-11-01T02:10:00Z", score: 143,
    title: "Spent Halloween night in the TNT area. Ask me anything",
    body: "Went out to the old WWII bunkers north of Point Pleasant with two friends. No Mothman, but at about 1 a.m. something big flew low over the road and we all heard wingbeats. Ask away."
  },
  {
    id: "nessie-eel", board: "nessie", author: "LochSkipper", created: "2026-11-10T11:05:00Z", score: 205,
    title: "Is it time we admit Nessie is probably a giant eel?",
    body: "The 2018 environmental DNA survey of Loch Ness found no reptile DNA at all, but a LOT of eel DNA everywhere in the loch. Doesn't prove a giant eel, but it's the best lead we've got. Change my mind."
  },
  {
    id: "frog-or-lizard", board: "lovelandfrog", author: "frogfan1972", created: "2026-11-12T15:47:00Z", score: 58,
    title: "Frog or lizard? The 1972 officer said lizard. I'm not convinced",
    body: "One of the 1972 officers later said what he saw was probably a big pet lizard. But it was walking upright! Do lizards do that?"
  },
  {
    id: "pine-barrens-hike", board: "jerseydevil", author: "PineyRanger", created: "2026-11-15T18:20:00Z", score: 74,
    title: "Night hike in the Pine Barrens this Saturday. Who's in?",
    body: "Public trails in Wharton State Forest, starting at dusk. Bring a red-light headlamp and water. We stay on the trails and off private land."
  }
];

const COMMENTS = [
  // bigfoot-made-out
  { id: "c1", thread: "bigfoot-made-out", author: "SquatchSquad", created: "2026-11-05T21:40:00Z", score: 88, body: "The book cover as evidence is sending me." },
  { id: "c2", thread: "bigfoot-made-out", parent: "c1", author: "SquatchSweetheart", created: "2026-11-05T21:52:00Z", score: 41, body: "you weren't there man" },
  { id: "c3", thread: "bigfoot-made-out", author: "SkepticalSam", created: "2026-11-05T22:30:00Z", score: 61, body: "Wet dog smell, 2 a.m., campfire... that's a bear. Please keep your distance from bears." },
  { id: "c4", thread: "bigfoot-made-out", parent: "c3", author: "RedwoodRoadie", created: "2026-11-05T23:02:00Z", score: 37, body: "a bear that sits next to you and holds hands? sure Sam" },

  // gnomes-cryptids
  { id: "c5", thread: "gnomes-cryptids", author: "FolkloreFiona", created: "2026-11-05T17:10:00Z", score: 121,
    body: "Serious answer: no. A cryptid is a creature people claim is a real, undiscovered animal (like Bigfoot). Gnomes are folklore beings: the word was popularised by the 16th-century Swiss writer Paracelsus, and garden gnome statues came much later from Germany. Folklore is still worth knowing though!" },
  { id: "c6", thread: "gnomes-cryptids", parent: "c5", author: "GardenGuardian", created: "2026-11-05T17:31:00Z", score: 54, body: "so the gnome in my garden is... folklore? then why is he facing the other way every morning" },
  { id: "c7", thread: "gnomes-cryptids", parent: "c6", author: "SkepticalSam", created: "2026-11-05T18:02:00Z", score: 47, body: "Wind, cats, or your grandma." },

  // weird-dog
  { id: "c8", thread: "weird-dog", author: "goatsuckerHunter", created: "2026-11-06T04:15:00Z", score: 33, body: "CHUPACABRA. Called it." },
  { id: "c9", thread: "weird-dog", parent: "c8", author: "SkepticalSam", created: "2026-11-06T05:01:00Z", score: 95,
    body: "The 'chupacabras' that people managed to test so far turned out to be coyotes or dogs with mange. Mange makes fur fall out, and eyes glow in infrared cameras. Still a sad sight: call a wildlife rescue if you see it again." },
  { id: "c10", thread: "weird-dog", author: "TrailCamTom", created: "2026-11-06T09:44:00Z", score: 28, body: "Update: called a local wildlife rescue. They think it's a fox with mange. Mystery solved I guess. Kind of sad." },

  // cryptid-taste
  { id: "c11", thread: "cryptid-taste", author: "NessieOrNot", created: "2026-11-07T19:50:00Z", score: 44, body: "Nessie is probably like eel. See the eel thread." },
  { id: "c12", thread: "cryptid-taste", author: "MothWatcher_WV", created: "2026-11-07T20:05:00Z", score: 39, body: "Mothman: crunchy." },
  { id: "c13", thread: "cryptid-taste", author: "ModeratorMossy", created: "2026-11-07T20:30:00Z", score: 72, body: "Friendly reminder that we observe cryptids, we don't eat them." },

  // truth-nuke
  { id: "c14", thread: "truth-nuke", author: "FolkloreFiona", created: "2026-11-08T19:55:00Z", score: 133,
    body: "You're right that there's no verified physical evidence for most cryptids, and that's why our bestiary labels every claim as Folklore, Sighting or Evidence. But the stories themselves are real history, and knowing where they come from is how we spot misinformation." },
  { id: "c15", thread: "truth-nuke", parent: "c14", author: "xX_TruthNuke_Xx", created: "2026-11-08T20:20:00Z", score: 9, body: "ok that's actually fair" },
  { id: "c16", thread: "truth-nuke", author: "MothWatcher_WV", created: "2026-11-08T20:41:00Z", score: 26, body: "my blurry photo is clear enough for me" },
  { id: "c17", thread: "truth-nuke", author: "ModeratorMossy", created: "2026-11-08T21:00:00Z", score: 58, body: "Skeptics are welcome here, that's what b/skeptics is for. Keep it respectful: no calling people stupid." },

  // hunt-skinwalkers (locked)
  { id: "c18", thread: "hunt-skinwalkers", author: "ModeratorMossy", created: "2026-11-08T20:10:00Z", score: 214,
    body: "Locking this thread. Skinwalkers (yee naaldlooshii) come from Navajo (Diné) tradition, where they are a serious and sensitive subject, and many Diné people prefer they aren't discussed casually at all. Cryptid Corner treats stories like this as living cultural heritage, so we don't allow hunting guides. Our FAQ on the home page explains why." },

  // tnt-area-ama
  { id: "c19", thread: "tnt-area-ama", author: "NightShiftNurse", created: "2026-11-01T08:12:00Z", score: 31, body: "Did you see red eyes or just hear the wings?" },
  { id: "c20", thread: "tnt-area-ama", parent: "c19", author: "MothWatcher_WV", created: "2026-11-01T09:00:00Z", score: 29, body: "Just the wings. Big ones. Could have been a heron or an owl honestly." },
  { id: "c21", thread: "tnt-area-ama", author: "PineyRanger", created: "2026-11-01T12:30:00Z", score: 22, body: "Please check it's legal to be in that area at night before anyone copies this. Some of it is a wildlife area with opening hours." },

  // nessie-eel
  { id: "c22", thread: "nessie-eel", author: "NessieOrNot", created: "2026-11-10T12:00:00Z", score: 64, body: "Eel DNA proves there are eels. It doesn't tell you how big they are!" },
  { id: "c23", thread: "nessie-eel", parent: "c22", author: "LochSkipper", created: "2026-11-10T12:25:00Z", score: 51, body: "True, that's why I said best lead, not proof." },
  { id: "c24", thread: "nessie-eel", author: "SkepticalSam", created: "2026-11-10T14:40:00Z", score: 40, body: "And the most famous photo was a hoax with a toy submarine. Still love Nessie though." },

  // frog-or-lizard
  { id: "c25", thread: "frog-or-lizard", author: "SkepticalSam", created: "2026-11-12T16:30:00Z", score: 23, body: "Some lizards do run on their back legs for short bursts. In car headlights at night that could easily look upright." },
  { id: "c26", thread: "frog-or-lizard", parent: "c25", author: "frogfan1972", created: "2026-11-12T17:05:00Z", score: 15, body: "...I hate how reasonable that is." },

  // pine-barrens-hike
  { id: "c27", thread: "pine-barrens-hike", author: "ModeratorMossy", created: "2026-11-15T18:45:00Z", score: 30, body: "Love that you're staying on public trails. Everyone: tell someone where you're going and check the weather." },
  { id: "c28", thread: "pine-barrens-hike", author: "FolkloreFiona", created: "2026-11-15T19:30:00Z", score: 18, body: "I'm in! I'll bring the story of Mother Leeds for the campfire." }
];

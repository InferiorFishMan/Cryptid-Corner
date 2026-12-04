<h1>Cryptid Corner</h1>

Welcome to the Cryptid Corner. We love cryptids and booty :)


## Updating the world bestiary

The creatures from around the world in the bestiary and on the map come from Wikipedia.
They are made by a small tool, so don't edit `js/world-cryptids.js` or `assets/cryptids/` by hand.

1. Install Pillow once: `pip install pillow`
2. Run `python3 tools/build_world_cryptids.py` from the project folder.
3. Read the report it prints at the end. It lists the cultures it couldn't place in a
   country, the countries that still have no creatures, and what it skipped.
4. To change what it picks (how many per country, creatures to leave out, which country a
   culture belongs to), edit the settings at the top of the tool and run it again.

The first run takes a while because it asks Wikipedia slowly, as Wikipedia asks tools to do.
Later runs are quick because the answers are saved in `tools/.cache/` (not uploaded to GitHub).
Use `--refresh` to ask Wikipedia again for everything.

Wikipedia text is CC BY-SA 4.0 and every picture keeps its own free licence. The bestiary
pages credit both, so keep those credit lines if you change the page design.


## Admin account

`admin.html` is for the built-in `admin` account: it can add or remove store products, remove or
bring back boards and threads, lock threads, handle reported posts, set a home page announcement,
pin the cryptid of the day, and remove accounts. While logged in as admin, threads and comments can
also be removed and locked straight from the boards.

Like the rest of the accounts, this is a prototype: changes are saved only in the browser where
they were made, and someone using browser developer tools could get past the lock.

The password is never stored in the code, only a scrambled version of it (a salt and a hash in
`js/local-db.js`, under `BUILT_IN_ACCOUNTS`). To change it for everyone, run this, type the new
password, and paste the two lines it prints over the old `salt` and `hash`:

```bash
python3 -c "import hashlib,secrets,getpass; p=getpass.getpass('New admin password: '); s=secrets.token_hex(16); print('salt: \"'+s+'\",'); print('hash: \"'+hashlib.pbkdf2_hmac('sha256',p.encode(),s.encode(),120000,32).hex()+'\"')"
```

Don't write the password itself in any file in this repository: it's public.


## Publishing store items from the admin page

Products added on `admin.html` can be published to the real site with **Add and publish to
github.io** (or **Publish to github.io** for items already added in the browser). The page saves
the picture into `assets/products/` and rewrites `js/shop-data.js` straight on GitHub; GitHub
Pages shows the change about a minute later. **Remove from site** takes a product off again.

It needs a GitHub token, pasted once into the admin page:

1. On GitHub: Settings → Developer settings → Personal access tokens → **Tokens (classic)** →
   Generate new token. (Fine-grained tokens can't be used, because the repo belongs to another account.)
2. Tick only **public_repo** and pick a short expiry.
3. Paste it into "Publish to github.io" on the admin page and press **Save and test token**.

The token is kept only in that browser (use **Forget token** to remove it) and is only sent to
GitHub. Anyone who has it can change the repo, so never share it or put it in a file.

Publishing makes commits on GitHub directly, so before pushing from your computer run `git pull`
first. `js/shop-data.js` must stay plain JSON after `const PRODUCTS = ` for publishing to work.

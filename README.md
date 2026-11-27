# Daily Art Wallpaper

i was tired of the default mac wallpapers, so i built a simple API that serves a new painting every day — one portrait for iPhone, one landscape for Mac — and an Apple Shortcuts automation that sets it as my wallpaper each morning.

Paintings come from the [Art Institute of Chicago](https://www.artic.edu/open-access) (CC0 public domain). Everyone gets the same painting on the same day; it switches at midnight Eastern, and nothing repeats until the whole list has cycled.

**Get my shortcut:**  For [Mac](https://www.icloud.com/shortcuts/c0c01679fa7a423f92701e1ea0c7d66c)
and [iPhone](https://www.icloud.com/shortcuts/b8066f8a01594e0b85a759243f211c31)

---

## URLs

Replace `wallpaper.example.com` with the deployment URL (mine: `DEPLOYMENT_URL_HERE`).

| URL | Returns |
| --- | --- |
| `/iphone.jpg` | Today's iPhone (portrait) wallpaper |
| `/mac.jpg` | Today's Mac (landscape) wallpaper |
| `/` | JSON for today: title, artist, year, medium, link to the artwork |

Add `?date=YYYY-MM-DD` to any of the daily URLs to get the painting for a different day.

---

## Set up on iPhone

### Option A: use my shortcut
1. Open the [shortcut link]([SHORTCUT_LINK_HERE](https://www.icloud.com/shortcuts/b8066f8a01594e0b85a759243f211c31)) on your iPhone and tap **Add Shortcut**.
2. Run it once by hand. iOS will ask you to allow access to the URL and to your wallpaper. Tap **Always Allow**.
3. Set up the daily automation (below).

### Option B: build it yourself
In the **Shortcuts** app, make a new shortcut with these actions:

1. **Get Contents of URL**: `https://daily-art-wallpaper.vercel.app/random/iphone.jpg`
2. **Set Wallpaper Photo**: set the input to *Contents of URL*, pick which wallpaper to change (Lock Screen, Home Screen, or both), and tap the arrow to turn off **Show Preview**. Turning off **Crop to Subject** keeps the full painting.

### Make it run every morning
1. Go to Shortcuts → **Automation** → **+** → **Time of Day**.
2. Pick a time, like 6:00 AM, and set it to **Daily**.
3. Choose **Run Immediately** (not "Run After Confirmation") and turn off **Notify When Run**.
4. Pick the wallpaper shortcut.

Tip: if a lock screen has photo shuffle or a widget layout you care about, make a dedicated lock screen for the art and pick that one in step 2 of Option B.

---

## Set up on Mac

1. In **Shortcuts** on the Mac, make a new shortcut:
   - **Get Contents of URL**: `https://daily-art-wallpaper.vercel.app/random/mac.jpg`
   - **Set Wallpaper** (or **Set Desktop Picture** on older macOS): input *Contents of URL*, and choose your displays.
2. To run it daily, add a **Time of Day** automation in Shortcuts if your macOS version has automations. On older versions, run it from a Calendar event alert, or with a `launchd` job that runs `shortcuts run "Daily Art Wallpaper"`.

---

## Run your own copy

The project is a few Vercel serverless functions with no dependencies.

1. Fork or clone this repo and import it into [Vercel](https://vercel.com/new). No environment variables are needed.
2. Vercel runs `node scripts/build-catalog.js` on each deploy. The script pulls the painting list from the museum's API once and saves it to `lib/catalog.json`, so the museum API isn't called on every request.
3. Redeploy whenever you want a fresh list of paintings.

How it works:
- `lib/pick.js` shuffles each device's list once with a fixed seed, then moves forward one painting per day (Eastern time).
- `api/image.js` downloads the image and serves it from your own domain, because Shortcuts can't get past the museum site's bot check. Large images are shrunk to fit under Vercel's 4.5 MB response limit.
- `api/today.js` returns the day's metadata. Add `?check=1` to also test that both images load.
- Responses are cached until midnight Eastern, so every device gets the same picture all day.

Local test: `node scripts/build-catalog.js && npx vercel dev`

---

Art: Art Institute of Chicago, CC0 Public Domain.

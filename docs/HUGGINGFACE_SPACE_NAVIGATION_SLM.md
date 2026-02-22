# Create Your Own Navigation SLM Space on Hugging Face

This guide walks you through creating a Gradio Space that works like `vikranthbhat-navigation-slm`: it exposes a **`/call/navigate`** API so your FleetSaathi Angular app can call it for the AI chatbot.

**Ready-to-use app:** Use the file **`docs/fleetsaathi_gradio_app.py`** in this repo as your Space’s `app.py`.

---

## Step 1: Create a new Space on Hugging Face

1. Go to **https://huggingface.co/spaces** and sign in.
2. Click **"Create new Space"** (or **"New Space"**).
3. Fill in:
   - **Space name:** e.g. `FleetSaathi-Navigator` or `navigation-slm`.  
     Your Space URL will be: `https://YOUR_USERNAME-SPACE_NAME.hf.space` (e.g. `https://viditshah36-fleetsaathi-navigator.hf.space`).
   - **License:** e.g. MIT.
   - **SDK:** Select **Gradio**.
   - **Space hardware:** **CPU basic** (free) is enough for keyword-based navigation.
4. Click **"Create Space"**.

---

## Step 2: Add the Gradio app file

After the Space is created, you’ll see a file browser and a default README.

1. **Create `app.py`** in the **root** of the Space (same level as README).
   - In the Space repo, click **"Add file"** → **"Create a new file"**.
   - Name the file **`app.py`**.
2. **Paste the full contents** of **`docs/fleetsaathi_gradio_app.py`** from this repo into `app.py`.
3. **Commit** (e.g. "Add FleetSaathi Navigator app").

The app does the following:

- Defines a **`navigate(query)`** function that maps questions to FleetSaathi routes (e.g. "take me to GPS" → `/gps`).
- Connects it to the **Submit** button with **`api_name="navigate"`**, so Hugging Face exposes **`/call/navigate`** for the API.
- You can extend the **`ROUTES`** list in `app.py` using your `training_data_fleetsaathi.json` if you want more phrases.

---

## Step 3: (Optional) Add `requirements.txt`

If your app uses extra packages, create `requirements.txt` in the Space root, for example:

```text
gradio>=4.0.0
```

For the minimal template (only Gradio), you can leave this out and use the Space’s default Gradio.

---

## Step 4: Check that the API is available

1. Open your Space URL: `https://YOUR_USERNAME-YOUR_SPACE_NAME.hf.space`.
2. Scroll to the bottom and click **"Use via API"** (or **"View API"**).
3. Confirm you see an endpoint named **`navigate`** (or the name you used in `api_name`).
4. Test with curl:

```bash
# Replace with your Space URL (e.g. https://viditshah36-fleetsaathi-navigator.hf.space)
SPACE_URL="https://YOUR_USERNAME-YOUR_SPACE_NAME.hf.space"

# 1) Start prediction
curl -X POST "$SPACE_URL/call/navigate" \
  -H "Content-Type: application/json" \
  -d '{"data": ["take me to GPS"]}'
# Response: {"event_id":"..."}

# 2) Get result (use the event_id from step 1)
curl -N "$SPACE_URL/call/navigate/EVENT_ID_HERE"
# You should see: event: complete \n data: ["..."]
```

---

## Step 5: Point FleetSaathi app to your Space

In your Angular app’s environment files, set:

- **gradioSpaceUrl:** For **Gradio 6.x** include the API prefix: `https://YOUR_USERNAME-SPACE_NAME.hf.space/gradio_api`. For Gradio 4.x use `https://...hf.space` only.
- **gradioApiName:** Check your Space's **"Use via API"** for the exact name (e.g. `fleet_saathi_bot` on Gradio 6, or `navigate` if you set it in app.py).

Example for **viditshah36/FleetSaathi** (Gradio 6):

```ts
gradioSpaceUrl: 'https://viditshah36-fleetsaathi.hf.space/gradio_api',
gradioApiName: 'fleet_saathi_bot',
```

Restart the app and use the chatbot; it will call your Space’s `/call/navigate` API.

---

## Optional: Add more phrases

Edit `app.py` in your Space and extend the **`ROUTES`** list. You can copy more entries from your repo’s **`src/assets/training_data_fleetsaathi.json`** (use the `input` and `output` fields: add a short keyword from `input` and the route from `output`).

---

## Summary

| Step | Action |
|------|--------|
| 1 | Create new Space, SDK = Gradio |
| 2 | Add `app.py` with a function attached with `api_name="navigate"` |
| 3 | (Optional) Add `requirements.txt` |
| 4 | Verify “Use via API” shows `navigate`, test with curl |
| 5 | Set `gradioSpaceUrl` and `gradioApiName` in your Angular env |

After this, your Space will behave like the reference navigation-slm Space and your FleetSaathi chatbot will use your own Space.

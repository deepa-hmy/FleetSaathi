# JT1078 completed-frame SPS/PPS strategies

When the server assembles a completed video frame (JT1078 "LAST" packet received), it may see multiple SPS and PPS NALs before the IDR/slice. The slice references one `pic_parameter_set_id`; that PPS references one `seq_parameter_set_id`. Sending the wrong SPS/PPS causes FFmpeg errors: **"sps_id 0 out of range"**, **"non-existing PPS 0 referenced"**, **"no frame!"**.

## Strategy (env: `JT1078_SPS_PPS_STRATEGY`)

| Value   | Behaviour |
|--------|-----------|
| `all`   | **(default)** Send every SPS and every PPS in order, then slices. Best for devices that send mismatched SPS/PPS (e.g. PPS references sps_id=0 but only SPS id=6 in frame). |
| `parse` | Parse slice for `pic_parameter_set_id` and send that PPS and its SPS only when both exist in frame; else send all SPS/PPS. |
| `first` | Send only the first SPS and first PPS in the frame (by NAL order). |
| `last`  | Send only the last SPS and last PPS in the frame. |

## How to try

1. **Run the simulation test** (uses real SPS from logs; test is inlined in server.js):
   ```bash
   node src/app/modules/gps/server.js --test-jt1078-strategies
   ```

2. **Run the server with a strategy:**
   ```bash
   JT1078_SPS_PPS_STRATEGY=all node server.js
   ```
   Or copy `server.js` to `tcp_multiport_server.js` and run the same.

3. **Try in order:** `all` → `parse` → `first` → `last`. Keep the first one that gives video; discard the rest.

## PPS rewrite (fix for "sps_id 0 out of range")

When the device sends SPS id=6 but PPS references sps_id=0, the decoder fails. **server.js** rewrites the PPS so it references the SPS we actually send (e.g. 6). After a successful rewrite you will see once in logs: `[JT1078] PPS rewritten: sps_id 0 -> 6`.

## Deployment (important)

The PPS rewrite and strategy logic live in **server.js** only. If your production process is **tcp_multiport_server.js**, copy server.js over it so the same code runs:

```bash
cp server.js tcp_multiport_server.js
# then restart: node tcp_multiport_server.js
```

If you still see "sps_id 0 out of range" in FFmpeg logs and never see "PPS rewritten", the running process is an old build without the rewrite.

## Finding from simulation

The real device SPS has **seq_parameter_set_id = 0** (read at bit 32 per H.264). The PPS references **sps_id = 0**, so they match. If `getSpsId` is read at the wrong bit (e.g. 24), it can wrongly return 6 and trigger a PPS rewrite that produces an invalid NAL and "non-existing PPS 0 referenced". The fix is to read **seq_parameter_set_id at bit 32** (after NAL 8 + profile 8 + constraint 4 + reserved 4 + level 8).

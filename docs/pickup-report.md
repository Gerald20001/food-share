# Read a pickup report

Run the [local demo](../README.md#try-a-pickup) and open [the public statistics endpoint](http://127.0.0.1:5174/api/public/stats). The browser-only demo has no HTTP API.

This Node.js 24 example prints the same two fields a community dashboard could display. Save it as `report.mjs` and run `node report.mjs` while the local demo is running.

```js
const response = await fetch('http://127.0.0.1:5174/api/public/stats')
if (!response.ok) throw new Error('Stats request failed with HTTP ' + response.status)
const { reservations } = await response.json()
const { completed, recordedKg } = reservations
console.log('Completed pickups', completed)
console.log('Declared weight', recordedKg == null ? 'Unknown' : recordedKg + ' kg')
```

| Action in a fresh demo | `completed` | `recordedKg` |
| --- | ---: | ---: |
| Request the bread | 0 | `null` |
| Approve the request | 0 | `null` |
| Mark it completed | 1 | 3.6 |
| Complete another pickup with no weight | 2 | 3.6 |

## What counts

- Send `weightKg` in the JSON body when creating or updating an offer. Acceptable values range from 0.001 to 999999.999 kg, with up to three decimal places. On update, omit the field to preserve the existing weight or send `null` to clear it.
- `completed` counts completed reservations. `recordedKg` sums their known declared weights at completion. It remains `null` until at least one completed reservation has a recorded weight. Historical pickups without weights stay unmeasured.
- The total covers the records still in the instance. Deleting an offer also deletes its reservations. These figures cannot establish actual weight at collection, meals served or avoided waste.

[Schema](../backend/database/add_weight.sql) · [Completion transaction](../backend/routes/reservations.js) · [Statistics endpoint](../backend/routes/public.js) · [Integration tests](../backend/test/api.test.js)

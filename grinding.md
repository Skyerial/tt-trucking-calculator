# Grinding with an MK5 trailer

How these numbers were made, so they can be redone when the data changes:

- **Money** uses this calculator's own route solver (`generateTruckingRoute` + `generateCraftingGraph`). Each chain is built from scratch for 200 export batches, with only the MK5 (1,000 kg) as storage. "Per run" means (total revenue − total cost) ÷ total runs.
- **XP** uses the `trucking.trucking` aptitude of each recipe in [Bouncer's trucking.json](https://github.com/Bouncer/trucking-calculator/blob/master/data/trucking.json). Each recipe in the solved route is matched by its exact inputs and outputs, then its XP is multiplied by how many times it is done and divided by runs.
- **A "run" is one trailer load, not a fixed amount of time.** Long drives and short hops count the same, so check the drive times yourself before committing to a route.
- Pickups (logs, crude oil, trash, …) give no trucking XP. All XP comes from processing and delivering.

## Best for trucking XP

| # | Chain (export) | XP / run | $ / run | Notes |
|---|---|---|---|---|
| 1 | **Cardboard** (McKenzie Export) | **34.6** | $193k | Best overall: top XP and #2 money |
| 2 | Asphalt Concrete (Alta Construction Site) | 32.9 | $59k | Recipe is locked behind a permission (`sd.trucking.asphalt`) |
| 3 | Sand | 27.2 | −$50k | Loses money |
| 4 | Planks (LS Port Export) | 25.9 | $43k | |
| 5 | Titanium (Military Workshop) | 25.5 | $139k | Good mix of XP and money |
| 6 | Acid (LS Port Export) | 25.2 | $139k | Short chain (about 13 runs per 200 batches) |
| 7 | Refined Amalgam | 21.5 | $49k | |
| 8 | Sawdust | 20.9 | $40k | |
| 9 | Concrete (Alta Construction Site) | 19.8 | $274k | Best money, average XP |
| 10 | Copper Wire Spool | 19.4 | $117k | |

**Erasers** would top the list at 40 XP per load. Bouncer's data says they can only be stored in the Speedo Express and trailers up to the MK4, so the MK5 can't carry them.

## Best for money

| # | Chain (export) | $ / run | XP / run |
|---|---|---|---|
| 1 | **Concrete** (Alta Construction Site) | **$274k** | 19.8 |
| 2 | Cardboard (McKenzie Export) | $193k | 34.6 |
| 3 | Acid (LS Port Export) | $139k | 25.2 |
| 4 | Titanium (Military Workshop) | $139k | 25.5 |
| 5 | Copper Wire Spool (Electronics Store) | $117k | 19.4 |
| 6 | Fiberglass Spool (Electronics Store) | $94k | 15.2 |

These pay more but need stock you can't craft from scratch: Refined Bronze Alloy (~$281k/run, needs Scrap Aluminum), Circuit Boards (~$228k/run, needs Scrap Plastic), Computers (~$217k/run) and Houses (~$459k/run).

## Recommendation

- **Levelling:** grind **Cardboard**. It has the highest XP per load that an MK5 can do and still makes about $193k per load.
- **Pure money:** **Concrete**.
- **Next trailers:** MK6 (1,500 kg) needs Trucking 30 and costs $18M. MK7 (2,200 kg) needs Trucking 35 and costs $30M ([TT wiki](https://dash.tycoon.community/wiki/index.php/Trucking)). Both earn more XP and money per load.
- Use `/metrics` in game to check your real XP/hour once you're running a route.

## Gaps

- I couldn't match these recipes to Bouncer's data, so they count as 0 XP: Sell Propane, Export Rubber, Export Vehicle Framework, Use Explosives (Roxite Mine), Sell Empty Jerry Cans. Propane, Rubber and Vehicle Framework are probably ranked too low.
- Bouncer's data doesn't say its aptitude numbers are XP. Treating `trucking.trucking` as XP per completed recipe is an assumption.

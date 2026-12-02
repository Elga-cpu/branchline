# Branchline

An interactive drama engine and the live ops tools that sit around it. Play a short original mystery, see its full story graph, validate it for soft locks and paywalled endings, and simulate its premium choice economy.

Built by Elga Roberson, Senior Producer and Narrative Operations Lead. Six years running a weekly live service interactive story pipeline on Episodes (52 stories a year, 300 writers, 10 million monthly views). Branchline turns the production problems from that job into working software.

## Try it

Open `index.html` in any browser. No install, no build step, no dependencies.

To run the tests: `node test.js`

## What is in it

**Play.** The Last Ferry is an original mystery with 20 nodes, 4 endings, a clue system, a 35 minute clock, and four premium choices. Each premium choice maps to a monetization tier: Lifestyle, Excited to Earn, Excited to Use, and Desire.

**Story map.** Renders the whole branching graph from the story data. Premium paths are dashed amber. Your current run is outlined.

**Validator.** Searches every reachable combination of node, collected clues, and clock tick (about 9,000 play states). It reports:
* Soft locks, where a player can end up with no available choices
* Choices and nodes that can never appear
* Broken links
* Endings that are only reachable by spending, and whether a good ending exists for a player who never pays

**Simulator.** Runs thousands of seeded sessions across three player profiles (big spender, regular, free player). It reports the funnel for each monetization tier, blocked purchases, ending distribution, drop off by node, and revenue per player. The conversion rates are sliders you set. They are assumptions, so use the output to compare designs against each other, not to forecast real revenue.

## Why it is built this way

Story content lives in `story.js` as plain data: nodes, choices, required clues, costs, and tiers. A writer can add a scene without touching engine code, and the validator tells them immediately if the change broke the graph or put the good ending behind a paywall.

The engine in `engine.js` has three parts that share one set of rules: the runtime, the validator, and the simulator. Because they share the same choice logic, what the validator proves and what the simulator measures is what a player actually experiences.

## Design decisions worth noting

* The clock forces pacing. Exploring costs time, and running out sends the player to a neutral ending, so loops cannot stall a session forever.
* The best ending is premium gated on purpose, and the validator confirms a good ending still exists for free players.
* Premium choices solve a story problem for the player (a locked door, a missing motive) instead of selling a cosmetic only. The Lifestyle tier is the one deliberate exception, and it changes how the crew treats you.
* Mystery needs clue memory, so every clue is a named flag that shows in the HUD and gates later choices.

## Files

* `index.html` The playable app with all four tabs
* `story.js` The story data
* `engine.js` Runtime, validator, simulator
* `test.js` Tests for the validator, the engine rules, a full scripted playthrough, and simulator determinism

## Roadmap

* Visual story editor with live validation
* Import from a script spreadsheet
* Asset hooks for art and voice, built to plug into a generative pipeline with human review
* Per genre templates (Mystery, Romance, Fantasy) with different default branching depth

# Mini Taiwan Pulse

**Taiwan's open data on one living 3D map.**

Watch planes, ships and trains move. Look up any township's people, housing and hazard risks. Then see how other countries map the same things.
It runs in your browser. It is free, and you don't need to sign up.

### [▶ Open the map](https://mini-taiwan-pulse.itsmigu.com/?lang=en)

**English** · [繁體中文](README.zh-TW.md) · [日本語サイト](https://mini-taiwan-pulse.itsmigu.com/?lang=ja) · [What's new](https://github.com/ianlkl11234s/mini-taiwan-pulse/releases) · [Report a problem](https://github.com/ianlkl11234s/mini-taiwan-pulse/issues)

[![Latest version](https://img.shields.io/github/v/release/ianlkl11234s/mini-taiwan-pulse?label=version)](https://github.com/ianlkl11234s/mini-taiwan-pulse/releases) [![Release date](https://img.shields.io/github/release-date/ianlkl11234s/mini-taiwan-pulse?label=released)](https://github.com/ianlkl11234s/mini-taiwan-pulse/releases) [![Code license: MIT](https://img.shields.io/badge/code-MIT-blue)](LICENSE) [![GitHub stars](https://img.shields.io/github/stars/ianlkl11234s/mini-taiwan-pulse?style=social)](https://github.com/ianlkl11234s/mini-taiwan-pulse)

[![Planes, ships and trains moving around Taiwan, sped up](docs/images/live-traffic.gif)](https://mini-taiwan-pulse.itsmigu.com/?lang=en&v=1&layers=flights,ships,rail&lng=121&lat=23.75&z=7.5&pitch=45&bearing=-10&style=dark)

## It started with one metro line

On 29 December 2025, inspired by [Mini Tokyo 3D](https://minitokyo3d.com), Migu put a single Taipei metro line on a map and watched its trains move. More lines followed, then planes and ships. One year later, the map covers:

| What | How much |
|---|---|
| Map layers you can open | More than 3,000 |
| Countries and territories | 30, including Taiwan |
| Topics for Taiwan | More than 30, from transport and health care to farming and elections |
| Township profiles | 368, covering all of Taiwan |
| Interface languages | English, Chinese, Japanese |

## Start with a question

Each link opens the map at the right place.

| You want to know | Open the map |
|---|---|
| What is flying over Taiwan? | [See flights](https://mini-taiwan-pulse.itsmigu.com/?lang=en&v=1&layers=flights&lng=121&lat=23.75&z=7&style=dark) |
| Where are Taipei's trains right now? | [See trains](https://mini-taiwan-pulse.itsmigu.com/?lang=en&v=1&layers=rail,railRoutes&lng=121.52&lat=25.05&z=11.6&pitch=55&bearing=20&style=dark) |
| Where is it raining? | [See rain radar](https://mini-taiwan-pulse.itsmigu.com/?lang=en&v=1&layers=cwaRadarImagery&lng=120.9&lat=23.8&z=6.8&style=dark) |
| Where were the latest earthquakes? | [See earthquakes](https://mini-taiwan-pulse.itsmigu.com/?lang=en&v=1&layers=earthquakes&lng=121&lat=23.7&z=6.8&style=dark) |
| Which townships have the most people? | [See population](https://mini-taiwan-pulse.itsmigu.com/?lang=en&v=1&layers=statsDemographicsTownshipPopulationTotal&lng=120.95&lat=23.7&z=7.2&style=dark) |
| How many people can you reach in two hours? | [See transit reach](https://mini-taiwan-pulse.itsmigu.com/?lang=en&v=1&layers=transitReachGrid&lng=121&lat=23.8&z=7.1&style=dark) (simulation) |
| Which countries have data? | [See the globe](https://mini-taiwan-pulse.itsmigu.com/?lang=en&v=1&lng=95&lat=28&z=1.9&style=dark) |

For other topics, open **Layers** and search for a word such as "hospital".

## What you can do

| | |
|---|---|
| ![Taipei's metro and rail lines, with dots for trains](docs/images/taipei-rail.jpg)<br>**Watch things move**: drag the timeline to see other times | ![Profile of Taiping District in Taichung, with rankings and a map of factories](docs/images/en-town-profile.jpg)<br>**Get to know a township**: highlights, national ranks and local patterns |
| ![Number of people reachable within two hours, higher in the west and lower in the east](docs/images/en-transit-reach.jpg)<br>**Explore scenarios**: such as how far public transport can take you | ![Globe showing the number of layers in each country](docs/images/en-globe.jpg)<br>**Go beyond Taiwan**: 30 countries and territories with data |

### See the data

- **Layers**: switch on map data by topic, or change country.
- **Statistics**: compare counties or townships by color, such as population, income, health care and crime.
- **Place profiles**: pick a township to see its people, transport, industry, hazards and national rank.
- **World**: see global climate, shipping, communications and major events.
- **Satellite intel**: see satellite positions, passes over Taiwan and orbit changes.
- **Live intel and Monitor mode**: see news and hazard alerts, and check whether water, transport or weather is unusual.

### Compare and analyze

- **Side-by-side compare**: split the view between layers, two countries or two townships.
- **History**: see changes across years, or place several years side by side.
- **Simulation**: see estimates for "what if" scenarios.
- **AI assistant**: ask in plain words, and it opens layers or looks up numbers. You bring your own API key, and the AI service bills you directly.
- **Measure**: measure distance or area on the map.

### Save and share

- **Share**: copy a link that opens the same place and layers.
- **Member area**: save the layers you use often. Sign in to save places and views.
- **Embed**: change `itsmigu.com/?` to `itsmigu.com/embed?` in a share link to put the map in your page. Some layers can't be embedded.

```html
<iframe
  src="https://mini-taiwan-pulse.itsmigu.com/embed?lang=en&v=1&layers=railRoutes&lng=121.52&lat=25.05&z=11"
  width="100%" height="480" style="border:0" title="Rail lines in Taipei"></iframe>
```

## Stories found on the map

We also use the data to answer odd questions. These articles are in Chinese.

- [Which roads and railways in Taiwan have a sea view?](https://mini-taiwan-pulse.itsmigu.com/blog/mapchallenge-2026-day05-sea-view/)
- [How much do people in Taiwan love the number 8? 1.5 million home sales give a clue](https://mini-taiwan-pulse.itsmigu.com/blog/taiwan-lucky-number-eight/)
- [What do freeway signs say? 205 days of messages, region by region](https://mini-taiwan-pulse.itsmigu.com/blog/taiwan-freeway-signs/)
- [All articles](https://mini-taiwan-pulse.itsmigu.com/blog/)

## What data is here, and where it comes from

Most of the data about Taiwan comes from government open data. We also use data from international bodies and open communities. This table lists the main sources only. For every layer's source, open **Data sources** on the site.

| Topic | What you can see | Main sources |
|---|---|---|
| Transport | Planes, ships, rail, buses, bike share, freeways | OpenSky Network, TDX (Ministry of Transportation and Communications), Maritime and Port Bureau, Freeway Bureau |
| Weather and hazards | Radar, typhoons, earthquakes, floods, landslides, faults | Central Weather Administration, NCDR, Water Resources Agency, Geological Survey and Mining Management Agency |
| People and society | Population, income, education, long-term care, elections | Ministries of the Interior, Finance, Education, and Health and Welfare; Central Election Commission |
| Housing and industry | Home prices, company and factory registers, farming and fishing | Ministries of the Interior, Economic Affairs, and Agriculture |
| Health and safety | Hospitals, fire services, crime, road accidents | Ministry of Health and Welfare, National Fire Agency, National Police Agency |
| Environment and energy | Air, water, ocean, waste, power | Ministry of Environment, Ocean Conservation Administration, Taipower, Energy Administration |
| Culture and nature | Arts, religion, tourism, forests, protected areas | Ministry of Culture, Tourism Administration, Forestry and Nature Conservation Agency, National Park Service |
| Space and global | Satellites, world earthquakes, fishing vessels, internet speed | Space-Track, USGS, Global Fishing Watch, Ookla |
| Other countries and territories | Japan, South Korea, Southeast Asia, Europe, North America and more | Each government's open data, OpenStreetMap, Overture Maps |

Base maps come from Mapbox and OpenStreetMap. Thank you to everyone who maintains open data. This map would not exist without you.

## Before you use the data

Layers differ in how often they update and what they cover. Before you quote a number, expand the layer and open its source notes.

- **Not all data is live.** Some layers update every few minutes, others once a year.
- **Blank does not mean zero.** It usually means there is no data.
- **Train positions are estimates.** We work them out from timetables, so they don't show delays.
- **Simulations are estimates.** They show "what if" scenarios, not real events.
- **Countries differ.** Definitions and years vary, so don't compare numbers directly.
- **Some content is only in Chinese.** This includes news and many place details.
- **Some layers are locked.** Only the site owner can open them, for example because the content is sensitive or its license does not allow sharing.

Don't use this map for evacuation, navigation or any other safety decision. In an emergency, follow official government advice.

## Project status

The project is updated often. See [Releases](https://github.com/ianlkl11234s/mini-taiwan-pulse/releases) or the [changelog](CHANGELOG.md) (in Chinese) for what changed.

| Status | Features |
|---|---|
| Ready to use | Layers, Statistics, World, Place profiles, compare, timeline, share, embed |
| In beta | Monitor mode, satellite vegetation change |
| Growing | Layers for other countries, topics in township profiles |
| Not public | Locked layers, map analysis with Claude Code or Codex |

## Run it on your computer

This repository holds the website code. In development mode, map files and statistics load from our public storage, so you don't need to download any data. **Live layers, such as planes and ships, will be empty**, because they need a database that we don't share. If you just want the map, use the [live site](https://mini-taiwan-pulse.itsmigu.com/?lang=en).

You need [Node.js](https://nodejs.org) 22 or later and a [Mapbox access token](https://account.mapbox.com/access-tokens/).

1. Download the code and install packages.

   ```bash
   git clone --depth 1 https://github.com/ianlkl11234s/mini-taiwan-pulse.git
   cd mini-taiwan-pulse
   npm ci
   cp .env.example .env
   ```

2. Open `.env` and put your Mapbox token in `VITE_MAPBOX_TOKEN`.
3. Start the site, then open <http://localhost:3721>.

   ```bash
   npm run dev
   ```

The main map won't start without a Mapbox token. To take a quick look without one, open the [embed version](http://localhost:3721/embed?v=1&layers=railRoutes&lng=121.52&lat=25.05&z=11).

### Built with

| Used for | Tools |
|---|---|
| Interface | React, TypeScript, Vite |
| Map and 3D | Mapbox GL JS, Three.js; MapLibre for embeds |
| Live data | Supabase (PostGIS) |
| Large map files and statistics | PMTiles, Cloudflare R2 |
| Hosting | Cloudflare Workers |

For the code structure, development rules and deployment, see the [maintainer guide](docs/MAINTAINING.md) (in Chinese).

## Help improve it

You can write in English or Chinese.

- **Found a mistake?** [Open an issue](https://github.com/ianlkl11234s/mini-taiwan-pulse/issues/new/choose) with a share link and what you saw.
- **Want a new layer?** Open an issue with a link to the data source.
- **Want to change the code?** Read the [contributing guide](CONTRIBUTING.md) first.

Want to build your own map? [tw-gis-map-kit](https://github.com/ianlkl11234s/tw-gis-map-kit) packs what we learned here into a Claude Code plugin.

## License

The code uses the [MIT License](LICENSE). You are free to use and change it.

**The MIT License does not cover the data.** Each source sets its own terms, and some do not allow commercial use. Check with the source before you use it.

---

A personal project by Migu. Say hello on [Threads](https://www.threads.com/@ianlkl1314).

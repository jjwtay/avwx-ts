<script setup lang="ts">
import { areas, chart, icing, otherPireps, stations, turbulence, weather, winds } from "./gallery.ts";
</script>

# Symbols

[`@avwx-ts/symbols`](/packages/symbols) made all images of this page. Below each one is the code that it is for.

## PIREPs

They follow the convention of the Aviation Weather Center, with drawings of our own. The
shape tells the intensity too, and not only the color.

**Turbulence:** `pirepSymbol({ turbulence: [{ intensity: "MOD" }] })`

<div class="gallery"><figure v-for="item in turbulence" :key="item.code"><span role="img" :aria-label="item.label" v-html="item.svg" /><figcaption>{{ item.code }}</figcaption></figure></div>

**Icing:** `pirepSymbol({ icing: [{ intensity: "MOD" }] })`

<div class="gallery"><figure v-for="item in icing" :key="item.code"><span role="img" :aria-label="item.label" v-html="item.svg" /><figcaption>{{ item.code }}</figcaption></figure></div>

**Both, an intensity that is not known, and a report of neither:**

<div class="gallery"><figure v-for="item in otherPireps" :key="item.code"><span role="img" :aria-label="item.label" v-html="item.svg" /><figcaption>{{ item.code }}</figcaption></figure></div>

## Station plots

`stationSymbol(properties, { units: "aviation" })`

The color is that of the flight category.

<div class="gallery"><figure v-for="item in stations" :key="item.code"><span role="img" :aria-label="item.label" v-html="item.svg" /><figcaption>{{ item.code }}</figcaption></figure></div>

## Weather

`weatherSymbol("-RA")`

<div class="gallery"><figure v-for="item in weather" :key="item.code"><span role="img" :aria-label="item.label" v-html="item.svg" /><figcaption>{{ item.code }}</figcaption></figure></div>

## Wind

`windBarb({ windDirectionDeg: 300, windSpeedKt: 15 })`

<div class="gallery"><figure v-for="item in winds" :key="item.code"><span role="img" :aria-label="item.label" v-html="item.svg" /><figcaption>{{ item.code }}</figcaption></figure></div>

## International charts

`icaoSymbol({ hazard: "TURB", qualifier: "SEV" })`

These are the notations of ICAO and WMO for charts of significant weather.

<div class="gallery"><figure v-for="item in chart" :key="item.code"><span role="img" :aria-label="item.label" v-html="item.svg" /><figcaption>{{ item.code }}</figcaption></figure></div>

## Areas

`sigmetStyle`, `gairmetStyle` and `icaoStyle` give the color, the edge, the filling and the text as
plain data. A few lines of SVG draw them here. `scallopedPath` made the edge of the thunderstorm.

<div class="gallery"><figure v-for="{ code, path, style } in areas" :key="code"><svg width="200" height="120" viewBox="0 0 200 120" role="img" :aria-label="style.label"><path :d="path" :stroke="style.color" :stroke-width="style.width" :stroke-dasharray="style.dashes.join(' ')" :fill="style.color" :fill-opacity="style.fillOpacity" /><text v-for="(line, i) in style.text.split('\n')" :key="i" x="104" :y="68 + (i - (style.text.split('\n').length - 1) / 2) * 16" text-anchor="middle" dominant-baseline="middle" font-size="13" font-weight="600" :fill="style.color">{{ line }}</text></svg><figcaption>{{ code }}</figcaption></figure></div>

<style scoped>
.gallery {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 16px 0;
}
.gallery figure {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  min-width: 76px;
  margin: 0;
  padding: 10px;
  border-radius: 8px;
  /* As a map, also in the dark: the symbols are made for a light one. */
  background: #f3f4ef;
}
.gallery figcaption {
  color: #44483f;
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
}
</style>

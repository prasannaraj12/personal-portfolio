"use client";

import { useMemo } from "react";
import type { TierSettings } from "@/lib/world/quality";
import { buildSkylineLayer } from "./geometry/skyline";
import { Sky } from "./environment/Sky";
import { Stars } from "./environment/Stars";
import { Sun } from "./environment/Sun";
import { Clouds } from "./environment/Clouds";
import { Skyline, type SkylineLook } from "./environment/Skyline";
import { Beacons } from "./environment/Beacons";
import { Water } from "./environment/Water";
import { Palms } from "./environment/Palms";
import { Haze } from "./environment/Haze";
import { SunGlow } from "./environment/SunGlow";
import { Motes } from "./environment/Motes";
import { Promenade } from "./environment/Promenade";
import { ParallaxLayer } from "./ParallaxLayer";
import { Rooftop } from "./scenes/Rooftop";
import { District } from "./scenes/District";

/**
 * "The Horizon" — the hero environment in real 3D.
 * Back to front: sky dome with light shafts · stars · sun · lit cloud banks
 * (1.5–2.5 km) · hazy skyline (~2.2 km) · far city (~1.1 km) · downtown
 * (~560 m, lit windows, beacons) · haze sheets · waterfront district and
 * promenades (~15–250 m) · the bay with real reflections and the glitter path ·
 * sun corona · foreground palms (~15 m) · drifting motes.
 */
const LOOK = {
  haze: { color: "#2A1A42", haze: "#55264F", fog: 0.5, rim: 0.45 },
  far: { color: "#22163A", haze: "#4A2150", fog: 0.3, rim: 0.6 },
  mid: { color: "#0C0C18", haze: "#3A1A45", fog: 0.1, rim: 0.55 },
  near: { color: "#08080F", haze: "#2A1438", fog: 0.04, rim: 0.45 },
} satisfies Record<string, SkylineLook>;

/** Waterfront district: low-rise on both banks, leaving the sun's sightline open. */
const banks = (x: number) => 0.25 + 0.75 * (1 - Math.exp(-(((x - 1100) / 320) ** 2)));

export function HorizonWorld({ settings }: { settings: TierSettings }) {
  const { density, reflections, palms } = settings;
  const mirror = !reflections.planar && reflections.mirrored;

  const city = useMemo(
    () => ({
      haze: buildSkylineLayer({
        seed: 3,
        extSeed: 103,
        matchSvg: false,
        minH: 18,
        varH: 60,
        boost: 170,
        minW: 40,
        varW: 90,
        distance: 2200,
        depthJitter: 300,
        density,
      }),
      far: buildSkylineLayer({
        seed: 7,
        extSeed: 107,
        minH: 40,
        varH: 90,
        boost: 190,
        minW: 46,
        varW: 70,
        distance: 1150,
        depthJitter: 150,
        density,
      }),
      mid: buildSkylineLayer({
        seed: 23,
        extSeed: 123,
        minH: 22,
        varH: 70,
        boost: 300,
        minW: 30,
        varW: 58,
        windows: true,
        detail: true,
        distance: 560,
        depthJitter: 70,
        density,
        beaconAbove: 250,
      }),
      near: buildSkylineLayer({
        seed: 51,
        extSeed: 151,
        matchSvg: false,
        minH: 12,
        varH: 34,
        boost: 105,
        minW: 34,
        varW: 56,
        windows: true,
        detail: true,
        profile: banks,
        ranges: [
          [-900, 300], // keep the lights out from behind the hero copy
          [1420, 2500],
        ],
        distance: 250,
        depthJitter: 40,
        density,
      }),
    }),
    [density],
  );

  return (
    <>
      {/* At infinity: no parallax */}
      <Sky />
      <Stars density={density} />
      <Sun />

      {/* Pointer parallax strengths (radians at full deflection), far → near.
          The camera's own drift adds true parallax on top, strongest for the palms. */}
      <ParallaxLayer strength={0.0018}>
        <Clouds density={density} />
      </ParallaxLayer>
      <ParallaxLayer strength={0.0032}>
        <Skyline layer={city.haze} look={LOOK.haze} reflect={false} />
        <Skyline layer={city.far} look={LOOK.far} reflect={mirror} />
      </ParallaxLayer>
      <ParallaxLayer strength={0.005}>
        <Skyline layer={city.mid} look={LOOK.mid} reflect={mirror} />
        <Beacons beacons={city.mid.beacons} />
        <Haze />
      </ParallaxLayer>
      <ParallaxLayer strength={0.0075}>
        <Skyline layer={city.near} look={LOOK.near} reflect={mirror} />
        <Promenade density={density} />
      </ParallaxLayer>

      <Water
        planar={reflections.planar}
        mirrored={mirror}
        resolution={reflections.planar ? reflections.scale : undefined}
      />
      {/* Chapter environments (shown near their own chapter only) */}
      <Rooftop />
      <District />
      <SunGlow />
      <Palms count={palms} />
      <Motes density={density} />
    </>
  );
}

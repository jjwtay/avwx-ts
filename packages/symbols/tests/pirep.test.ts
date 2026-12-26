import { describe, expect, it } from "vitest";

import { pirepSymbol, type PirepWeather } from "../src/index.js";

const turbulence = (intensity: string): PirepWeather => ({ turbulence: [{ intensity }] });
const icing = (intensity: string): PirepWeather => ({ icing: [{ intensity }] });

const labelOf = (...codes: readonly string[]): string =>
  pirepSymbol({ icing: codes.map((intensity) => ({ intensity })) }).label;

describe("pirepSymbol", () => {
  it.each([
    ["NEG", "No turbulence"],
    ["SMTH-LGT", "Smooth to light turbulence"],
    ["LGT", "Light turbulence"],
    ["LGT-MOD", "Light to moderate turbulence"],
    ["MOD", "Moderate turbulence"],
    ["MOD-SEV", "Moderate to severe turbulence"],
    ["SEV", "Severe turbulence"],
    ["MOD-EXTM", "Moderate to extreme turbulence"],
    ["SEV-EXTM", "Severe to extreme turbulence"],
    ["EXTM", "Extreme turbulence"],
  ])("draws turbulence %s", (intensity, label) => {
    expect(pirepSymbol(turbulence(intensity)).label).toBe(label);
  });

  it.each([
    ["NEG", "No icing"],
    ["NEGclr", "No icing, inferred"],
    ["TRC", "Trace icing"],
    ["TRC-LGT", "Trace to light icing"],
    ["LGT", "Light icing"],
    ["LGT-MOD", "Light to moderate icing"],
    ["MOD", "Moderate icing"],
    ["MOD-SEV", "Moderate to severe icing"],
    ["HVY", "Heavy icing"],
    ["SEV", "Severe icing"],
  ])("draws icing %s", (intensity, label) => {
    expect(pirepSymbol(icing(intensity)).label).toBe(label);
  });

  it("draws every shape differently, whatever its color", () => {
    const colors = {
      none: "red",
      light: "red",
      moderate: "red",
      severe: "red",
      extreme: "red",
      unknown: "red",
      aircraft: "red",
    };
    const reports = [
      ...["NEG", "SMTH-LGT", "LGT", "LGT-MOD", "MOD", "MOD-SEV", "SEV", "EXTM", "?"].map(
        turbulence,
      ),
      ...["NEG", "TRC", "TRC-LGT", "LGT", "LGT-MOD", "MOD", "MOD-SEV", "SEV", "?"].map(icing),
      { turbulence: [{ type: "LLWS" }] },
      {},
    ];
    const images = reports.map((report) =>
      pirepSymbol(report, { colors }).svg.replace(/<title>.*<\/title>/, ""),
    );
    expect(new Set(images).size).toBe(20);
  });

  it("draws no icing paler when AWC infers it, and prefers what the pilot says", () => {
    const [said, inferred] = ["NEG", "NEGclr"].map((intensity) => pirepSymbol(icing(intensity)));
    expect(inferred?.svg).not.toContain("#1d4ed8");
    expect(said?.svg).toContain("#1d4ed8");
    expect(inferred?.key).not.toBe(said?.key);
    expect(labelOf("NEGclr", "NEG")).toBe("No icing");
    expect(labelOf("NEGclr", "TRC")).toBe("Trace icing");
    expect(labelOf("NEGclr", "?")).toBe("Icing of unknown intensity");
  });

  it("draws an aircraft when it reports neither", () => {
    const { label } = pirepSymbol({ turbulence: [], icing: [] });
    expect(label).toBe("Aircraft report");
    expect(pirepSymbol({}).label).toBe(label);
  });

  it("draws the worst of several layers, in any order", () => {
    const layers = [{ intensity: "LGT" }, { intensity: "SEV" }, { intensity: "NEG" }, {}];
    expect(pirepSymbol({ turbulence: layers }).label).toBe("Severe turbulence");
    expect(pirepSymbol({ turbulence: layers.toReversed() }).label).toBe("Severe turbulence");
  });

  it("does not take an intensity that is missing or not known for none", () => {
    const label = "Turbulence of unknown intensity";
    expect(pirepSymbol({ turbulence: [{ type: "CHOP" }] }).label).toBe(label);
    expect(pirepSymbol(turbulence("WILD")).label).toBe(label);
    expect(pirepSymbol({ turbulence: [{ intensity: "NEG" }, {}] }).label).toBe(label);
    expect(pirepSymbol(icing("constructor")).label).toBe("Icing of unknown intensity");
  });

  it("draws low-level wind shear, and its turbulence only with an intensity", () => {
    expect(pirepSymbol({ turbulence: [{ type: "LLWS" }] }).label).toBe("Low-level wind shear");
    expect(pirepSymbol({ turbulence: [{ type: "LLWS", intensity: "MOD" }] }).label).toBe(
      "Moderate turbulence, low-level wind shear",
    );
  });

  it("draws all hazards next to each other", () => {
    const one = pirepSymbol(icing("LGT"));
    expect([one.width, one.height, one.anchor]).toEqual([32, 32, [16, 16]]);
    const all = pirepSymbol({
      turbulence: [{ intensity: "MOD" }, { type: "LLWS" }],
      icing: [{ intensity: "LGT", type: "RIME" }],
    });
    expect(all.label).toBe("Moderate turbulence, low-level wind shear, light icing");
    expect([all.width, all.height, all.anchor]).toEqual([96, 32, [48, 16]]);
  });

  it("has a size, which does not change the drawing", () => {
    const large = pirepSymbol(icing("LGT"), { size: 64 });
    expect([large.width, large.height, large.anchor]).toEqual([64, 64, [32, 32]]);
    expect(large.svg).toContain('width="64" height="64" viewBox="0 0 32 32"');
  });

  it("has the same key only for the same image", () => {
    const { key, svg } = pirepSymbol(turbulence("LGT"));
    expect(pirepSymbol({ ...turbulence("LGT"), icing: [] })).toMatchObject({ key, svg });
    const others = [
      pirepSymbol(icing("LGT")),
      pirepSymbol(turbulence("LGT"), { size: 48 }),
      pirepSymbol(turbulence("LGT"), { colors: { light: "teal" } }),
      pirepSymbol(turbulence("LGT"), { colors: { halo: "teal" } }),
    ];
    expect(new Set([key, ...others.map((symbol) => symbol.key)]).size).toBe(5);
  });

  it("can have other colors, which cannot add elements", () => {
    const { svg } = pirepSymbol(turbulence("SEV"), { colors: { severe: '"/><script>&' } });
    expect(svg).toContain('stroke="&quot;/&gt;&lt;script&gt;&amp;"');
    expect(svg).not.toContain("<script>");
  });
});

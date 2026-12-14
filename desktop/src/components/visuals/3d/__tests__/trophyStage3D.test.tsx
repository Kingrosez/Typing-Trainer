import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { TrophyStage3D } from "../components/TrophyStage3D";
import { TROPHY_TIER_PALETTES, type TrophyTier } from "../runtime/TrophyStageRuntime";

const EXPECTED_TIERS: TrophyTier[] = [
  "bronze",
  "silver",
  "gold",
  "platinum",
  "streak",
  "specialist",
];

describe("TrophyStage3D & Blender GLB Asset Integrity", () => {
  it("defines distinct metallic PBR palettes for every achievement tier", () => {
    const metalColors = new Set<string>();
    for (const tier of EXPECTED_TIERS) {
      const palette = TROPHY_TIER_PALETTES[tier];
      expect(palette.label.length).toBeGreaterThan(0);
      expect(palette.metalness).toBeGreaterThanOrEqual(0.85);
      expect(palette.roughness).toBeLessThanOrEqual(0.3);
      metalColors.add(palette.metalHex.toLowerCase());
    }
    expect(metalColors.size).toBe(EXPECTED_TIERS.length);
  });

  it("renders accessible 2D SVG emblem fallback cleanly when WebGL2 is unavailable", () => {
    const { rerender } = render(
      <TrophyStage3D tier="gold" label="Gold Mastery Trophy" fallbackSize={80} />
    );

    const stage = screen.getByTestId("trophy-stage-3d");
    expect(stage).toHaveAttribute("data-renderer", "svg2d");
    expect(stage).toHaveAttribute("data-tier", "gold");
    expect(stage).toHaveAttribute("role", "img");
    expect(stage).toHaveAttribute("aria-label", "Gold Mastery Trophy");

    rerender(<TrophyStage3D tier="platinum" label="Platinum Trophy" fallbackSize={80} />);
    expect(screen.getByTestId("trophy-stage-3d")).toHaveAttribute("data-tier", "platinum");
    expect(screen.getByTestId("trophy-stage-3d")).toHaveAttribute("aria-label", "Platinum Trophy");
  });

  it("ships valid CSP-safe Blender GLB binaries matching ASSET_MANIFEST.json", () => {
    const desktopRoot = path.resolve(process.cwd());
    const manifestPath = path.join(desktopRoot, "assets-src", "ASSET_MANIFEST.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
      assets: Array<{
        id: string;
        runtimePath: string;
        sizeBytes: number;
        sha256: string;
        extensionsRequired: string[];
        animations?: Array<{ name: string }>;
      }>;
    };

    const trophyEntry = manifest.assets.find((a) => a.id === "trophy_mastery");
    expect(trophyEntry).toBeDefined();
    expect(trophyEntry!.extensionsRequired).toEqual([]);
    expect(trophyEntry!.animations?.map((a) => a.name)).toEqual([
      "IdleRotate",
      "CelebrateBounce",
    ]);

    for (const entry of manifest.assets) {
      const fullPath = path.join(desktopRoot, entry.runtimePath);
      expect(fs.existsSync(fullPath)).toBe(true);
      const buf = fs.readFileSync(fullPath);
      expect(buf.length).toBe(entry.sizeBytes);
      expect(buf.readUInt32LE(0)).toBe(0x46546c67); // "glTF"
      expect(buf.readUInt32LE(4)).toBe(2);
      const sha256 = crypto.createHash("sha256").update(buf).digest("hex");
      expect(sha256).toBe(entry.sha256);

      const jsonLen = buf.readUInt32LE(12);
      const gltfJson = JSON.parse(buf.subarray(20, 20 + jsonLen).toString("utf8")) as {
        extensionsRequired?: string[];
        images?: Array<{ uri?: string }>;
        animations?: Array<{ name: string }>;
      };
      expect(gltfJson.extensionsRequired ?? []).toEqual([]);
      for (const img of gltfJson.images ?? []) {
        expect(img.uri).toBeUndefined();
      }
      if (entry.id === "trophy_mastery") {
        expect((gltfJson.animations ?? []).map((a) => a.name)).toEqual([
          "IdleRotate",
          "CelebrateBounce",
        ]);
      }
    }
  });
});

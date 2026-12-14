import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  COMPACT_60_KEY_ROWS,
  FINGER_META,
  resolveKeyTarget,
  resolveMultiKeyTargets,
} from "../fingerPalette";

describe("en-US-ANSI-65 / CUR-03 Bundle 1 Software Keyboard Contract (§4.1)", () => {
  const allKeys = COMPACT_60_KEY_ROWS.flat();
  const validIds = new Set(allKeys.map((k) => k.id));

  it("excludes firmware Fn from DOM interactive assumptions", () => {
    const fnSpec = allKeys.find((k) => k.id === "Fn");
    expect(fnSpec).toBeDefined();
    expect(fnSpec?.interactive).toBe(false);
    expect(resolveKeyTarget("Fn")).toBeNull();
  });

  it("distinguishes ShiftLeft and ShiftRight strictly by opposite hand for all A-Z uppercase letters", () => {
    for (let code = 65; code <= 90; code++) {
      const ch = String.fromCharCode(code);
      const target = resolveKeyTarget(ch);
      expect(target, `Missing mapping for ${ch}`).not.toBeNull();
      expect(target!.requiresShift).toBe(true);
      const primaryHand = FINGER_META[target!.primaryFinger].hand;
      if (primaryHand === "left") {
        expect(target!.modifierKeyId).toBe("ShiftRight");
        expect(target!.modifierFinger).toBe("rp");
      } else {
        expect(target!.modifierKeyId).toBe("ShiftLeft");
        expect(target!.modifierFinger).toBe("lp");
      }
    }
  });

  it("handles unknown, empty, non-ASCII, and missing nav/arrow codes safely without phantom keys", () => {
    for (const input of [
      "",
      "é",
      "日本語",
      "F13",
      "Backquote",
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "Home",
      "End",
      "PageUp",
      "UnknownKey",
    ]) {
      expect(resolveKeyTarget(input), `Expected null for ${input}`).toBeNull();
    }
  });

  it("handles all 95 printable ASCII characters and Developer Mode reserved symbols deterministically", () => {
    for (let code = 0x20; code <= 0x7e; code++) {
      const ch = String.fromCharCode(code);
      const resolved = resolveKeyTarget(ch);
      if (resolved !== null) {
        expect(validIds.has(resolved.primaryKeyId), `Invalid primaryKeyId for '${ch}'`).toBe(true);
        if (resolved.modifierKeyId !== null) {
          expect(validIds.has(resolved.modifierKeyId), `Invalid modifierKeyId for '${ch}'`).toBe(
            true
          );
        }
      }
    }

    // Backquote/Tilde are absent on CUR-03 Bundle 1 because Escape occupies Row 1 Col 1
    expect(resolveKeyTarget("`")).toBeNull();
    expect(resolveKeyTarget("~")).toBeNull();

    // Remaining Developer Mode symbols resolve strictly to real physical matrix nodes
    for (const sym of ["#", ">", "\\", "|"]) {
      const resolved = resolveKeyTarget(sym);
      expect(resolved, `Expected physical mapping for '${sym}'`).not.toBeNull();
      expect(validIds.has(resolved!.primaryKeyId)).toBe(true);
    }
  });

  it("maps every lesson targetKey in lessons-v1.json cleanly to real CUR-03 Bundle 1 keys", () => {
    const curriculumPath = path.resolve(
      process.cwd(),
      "..",
      "backend",
      "src",
      "main",
      "resources",
      "curriculum",
      "lessons-v1.json"
    );
    const catalog = JSON.parse(fs.readFileSync(curriculumPath, "utf8")) as {
      modules: Array<{ id: string }>;
      lessons: Array<{ id: string; targetKeys: string[] }>;
    };

    expect(catalog.modules).toHaveLength(4);
    expect(catalog.lessons).toHaveLength(32);

    for (const lesson of catalog.lessons) {
      const { highlightedKeyIds } = resolveMultiKeyTargets(lesson.targetKeys);
      for (const id of highlightedKeyIds) {
        expect(validIds.has(id), `Lesson ${lesson.id} referenced invalid key ${id}`).toBe(
          true
        );
      }
    }
  });
});

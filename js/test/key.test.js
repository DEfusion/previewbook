import { test } from "node:test";
import assert from "node:assert/strict";
import { canonicalArgs, exampleFromStoryId, renderKey } from "../src/key.js";
import { variants } from "../src/export.js";

test("canonicalArgs sorts keys and drops functions and undefined", () => {
  assert.deepEqual(canonicalArgs({ b: 1, a: { d: undefined, c: () => {} }, onClick: () => {} }), { a: {}, b: 1 });
});

test("renderKey ignores key order and non-serializable args", () => {
  assert.equal(renderKey("x/default", { a: 1, b: 2 }), renderKey("x/default", { b: 2, a: 1, fn: () => {} }));
  assert.notEqual(renderKey("x/default", { a: 1 }), renderKey("x/other", { a: 1 }));
});

test("exampleFromStoryId", () => {
  assert.equal(exampleFromStoryId("components-button--with-icon"), "with_icon");
});

test("variants varies each finite control one at a time", () => {
  const result = variants(
    { label: "Hi", tone: "neutral", disabled: false },
    { tone: { control: "select", options: ["neutral", "success", "danger"] }, label: { control: "text" } },
  );
  assert.deepEqual(result, [
    { label: "Hi", tone: "neutral", disabled: false },
    { label: "Hi", tone: "success", disabled: false },
    { label: "Hi", tone: "danger", disabled: false },
    { label: "Hi", tone: "neutral", disabled: true },
  ]);
});

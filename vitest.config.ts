import type { ESTree } from "vite";
import { defineConfig } from "vitest/config";

// Importing a room layout or a list of clues shouldn't raise coverage.
function isStaticData(node: ESTree.Node | null): boolean {
  if (!node) return false;
  switch (node.type) {
    case "Literal":
      return true;
    case "UnaryExpression":
      return node.operator === "-" && node.argument.type === "Literal";
    case "ArrayExpression":
      return node.elements.every(isStaticData);
    case "ObjectExpression":
      return node.properties.every(
        (prop) =>
          prop.type === "Property" &&
          !prop.computed &&
          isStaticData(prop.value),
      );
    default:
      return false;
  }
}

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/env.ts", "**/*.d.ts", "**/*.constants.ts"],
      ignoreNode(node, kind) {
        return (
          kind === "statement" &&
          node.type === "VariableDeclarator" &&
          isStaticData(node.init)
        );
      },
      reporter: ["text", "lcovonly"],
      thresholds: { lines: 85, functions: 85, statements: 85, branches: 85 },
    },
  },
});

import { validateSchema } from "./schema-checker.js";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { PINNED_THEMES_PATH, RECIPES_DIR } from "./constants.js";
import { readThemeIdList } from "./theme-id-list.js";

async function getRecipeFiles(dir: string): Promise<Array<string>> {
  const files = await readdir(dir);

  return files.filter((file) => file.endsWith(".json"));
}

async function getRecipeId(filePath: string): Promise<string | null> {
  try {
    const content = await readFile(filePath, "utf8");
    const data = z.object({ id: z.string().optional() }).parse(JSON.parse(content));

    return data.id || null;
  } catch (error) {
    console.error(`❌ Failed to read or parse ${filePath}:`, error);

    return null;
  }
}

function checkDuplicateIds(idMap: Map<string, Array<string>>): boolean {
  let hasDuplicates = false;

  for (const [id, files] of idMap.entries()) {
    if (files.length > 1) {
      console.error(`❌ Duplicate ID "${id}" found in multiple files: ${files.join(", ")}`);
      hasDuplicates = true;
    }
  }

  return hasDuplicates;
}

/**
 * Validates that every pinned theme points to an existing recipe file.
 *
 * @param {string[]} pinnedThemeIds - Ordered pinned theme IDs from configuration.
 * @param {Set<string>} recipeFileIds - Set of recipe IDs derived from recipe filenames.
 * @returns {boolean} True when at least one pinned theme is missing a recipe file.
 */
function checkPinnedThemeFilesExist(
  pinnedThemeIds: Array<string>,
  recipeFileIds: Set<string>,
): boolean {
  let hasMissingPinnedThemes = false;

  for (const pinnedThemeId of pinnedThemeIds) {
    if (!recipeFileIds.has(pinnedThemeId)) {
      console.error(
        `❌ Pinned theme "${pinnedThemeId}" is missing recipe file: ${join(RECIPES_DIR, `${pinnedThemeId}.json`)}`,
      );
      hasMissingPinnedThemes = true;
    }
  }

  return hasMissingPinnedThemes;
}

async function main() {
  try {
    const recipeFiles = await getRecipeFiles(RECIPES_DIR);
    let pinnedThemeIds: Array<string>;

    try {
      pinnedThemeIds = await readThemeIdList(PINNED_THEMES_PATH, "pinnedThemes");
    } catch (error) {
      console.error(`❌ ${error instanceof Error ? error.message : String(error)}`);
      process.exit(1);

      return;
    }

    console.log(`Found ${recipeFiles.length} recipe file(s) to validate.`);

    const idMap = new Map<string, Array<string>>();

    const recipeFileIds = new Set<string>(
      recipeFiles.map((file) => file.slice(0, -".json".length)),
    );

    let hasErrors = false;

    for (const file of recipeFiles) {
      const filePath = join(RECIPES_DIR, file);
      const isValid = await validateSchema(filePath);

      if (!isValid) {
        hasErrors = true;
        continue;
      }

      const id = await getRecipeId(filePath);

      if (!id) {
        console.error(`❌ Recipe in ${file} is missing an "id" field.`);
        hasErrors = true;
        continue;
      }

      const existingFiles = idMap.get(id);

      if (existingFiles) {
        existingFiles.push(file);
      } else {
        idMap.set(id, [file]);
      }
    }

    if (checkDuplicateIds(idMap)) {
      hasErrors = true;
    }

    if (checkPinnedThemeFilesExist(pinnedThemeIds, recipeFileIds)) {
      hasErrors = true;
    }

    if (hasErrors) {
      console.error("\n❌ Validation failed.");
      process.exit(1);
    } else {
      console.log(
        "\n✅ All recipes validated successfully, IDs are unique, and pinned theme files exist.",
      );
      process.exit(0);
    }
  } catch (error) {
    console.error("An unexpected error occurred during validation:", error);
    process.exit(1);
  }
}

await main();

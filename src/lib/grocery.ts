// Kept separate from lib/recipes.ts (which imports astro:content, a server-only
// virtual module) so this can also be imported from client-side <script> blocks.

/** Display order for grocery-category sections on the shopping list, roughly matching a typical store walk-through. */
export const GROCERY_CATEGORIES = ['Produce', 'Meat & Seafood', 'Dairy & Eggs', 'Herbs & Spices', 'Pantry & Baking', 'Other'] as const;
export type GroceryCategory = (typeof GROCERY_CATEGORIES)[number];

// Ordered most-specific phrase first, so e.g. "chicken broth" is caught before the
// generic "chicken" implied by "shredded chicken", and "garlic powder" before "garlic".
// Keyword matching (not a hand-tagged field per ingredient) because the categories
// are a shopping convenience, not a fact that needs to be perfectly accurate —
// an occasional item in the "wrong" aisle costs nothing to notice and skip past.
const CATEGORY_RULES: [string, GroceryCategory][] = [
  ['chicken broth', 'Pantry & Baking'],
  ['shredded chicken', 'Meat & Seafood'],
  ['cream cheese icing', 'Dairy & Eggs'],
  ['cream cheese', 'Dairy & Eggs'],
  ['vanilla custard', 'Dairy & Eggs'],
  ['vanilla greek yogurt', 'Dairy & Eggs'],
  ['greek yogurt', 'Dairy & Eggs'],
  ['vanilla extract', 'Pantry & Baking'],
  ['vanilla protein powder', 'Pantry & Baking'],
  ['sour cream', 'Dairy & Eggs'],
  ['heavy whipping cream', 'Dairy & Eggs'],
  ['heavy cream', 'Dairy & Eggs'],
  ['buttermilk', 'Dairy & Eggs'],
  ['coconut milk', 'Pantry & Baking'],
  ['coconut oil', 'Pantry & Baking'],
  ['warm milk', 'Dairy & Eggs'],
  ['milk', 'Dairy & Eggs'],
  ['melted butter', 'Dairy & Eggs'],
  ['unsalted butter', 'Dairy & Eggs'],
  ['butter', 'Dairy & Eggs'],
  ['cheddar cheese', 'Dairy & Eggs'],
  ['ricotta cheese', 'Dairy & Eggs'],
  ['egg', 'Dairy & Eggs'],
  ['tomato paste', 'Pantry & Baking'],
  ['tomato', 'Produce'],
  ['pumpkin puree', 'Pantry & Baking'],
  ['berry jam', 'Pantry & Baking'],
  ['red bell pepper', 'Produce'],
  ['bell pepper', 'Produce'],
  ['chili pepper', 'Produce'],
  ['red pepper flakes', 'Herbs & Spices'],
  ['black pepper', 'Herbs & Spices'],
  ['salt and pepper', 'Herbs & Spices'],
  ['pepper', 'Herbs & Spices'],
  ['garlic powder', 'Herbs & Spices'],
  ['garlic', 'Produce'],
  ['ginger', 'Herbs & Spices'],
  ['onion powder', 'Herbs & Spices'],
  ['red onion', 'Produce'],
  ['white onion', 'Produce'],
  ['onion', 'Produce'],
  ['shallot', 'Produce'],
  ['carrot', 'Produce'],
  ['celery', 'Produce'],
  ['potato', 'Produce'],
  ['apple', 'Produce'],
  ['banana', 'Produce'],
  ['lemon', 'Produce'],
  ['peach', 'Produce'],
  ['blackberr', 'Produce'],
  ['blueberr', 'Produce'],
  ['raspberr', 'Produce'],
  ['strawberr', 'Produce'],
  ['berr', 'Produce'],
  ['basil', 'Herbs & Spices'],
  ['oregano', 'Herbs & Spices'],
  ['rosemary', 'Herbs & Spices'],
  ['sage', 'Herbs & Spices'],
  ['thyme', 'Herbs & Spices'],
  ['paprika', 'Herbs & Spices'],
  ['cinnamon', 'Herbs & Spices'],
  ['nutmeg', 'Herbs & Spices'],
  ['allspice', 'Herbs & Spices'],
  ['cardamom', 'Herbs & Spices'],
  ['salt', 'Herbs & Spices'],
  ['chocolate chip', 'Pantry & Baking'],
  ['cacao powder', 'Pantry & Baking'],
  ['cocoa powder', 'Pantry & Baking'],
  ['flour', 'Pantry & Baking'],
  ['sugar', 'Pantry & Baking'],
  ['baking powder', 'Pantry & Baking'],
  ['baking soda', 'Pantry & Baking'],
  ['yeast', 'Pantry & Baking'],
  ['cornstarch', 'Pantry & Baking'],
  ['honey', 'Pantry & Baking'],
  ['maple syrup', 'Pantry & Baking'],
  ['olive oil', 'Pantry & Baking'],
  ['poppy seed', 'Pantry & Baking'],
  ['jello', 'Pantry & Baking'],
  ['gnocchi', 'Pantry & Baking'],
  ['vodka', 'Other'],
  ['water', 'Other'],
];

/** Classifies an ingredient's name into a grocery-store section for the shopping list. */
export function groceryCategory(item: string): GroceryCategory {
  const lower = item.toLowerCase();
  for (const [keyword, category] of CATEGORY_RULES) {
    if (lower.includes(keyword)) return category;
  }
  return 'Other';
}

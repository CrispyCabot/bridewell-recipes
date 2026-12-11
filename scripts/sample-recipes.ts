import type { RecipeInput } from '@br/shared';
import { useLiveStack } from './stackOutputs.js';

const SAMPLES: Partial<RecipeInput>[] = [
  {
    title: 'Sample: Snowy Day Pancakes',
    from: 'Sample Family',
    overview: 'Made-up test recipe. Fluffy pancakes for a lazy weekend.',
    serves: '4',
    prepTime: '10 min',
    cookTime: '20 min',
    ingredients: '2 cups flour\n2 tbsp sugar\n1 tbsp baking powder\n1/2 tsp salt\n1 3/4 cups milk\n2 eggs\n4 tbsp melted butter',
    steps: 'Whisk the dry ingredients in a big bowl.\nWhisk the milk, eggs and butter in another bowl.\nStir the wet into the dry until just mixed. Lumps are fine.\nCook 1/4 cup at a time on a hot buttered pan until bubbles pop, then flip.',
    notes: '**Tip:** let the batter rest 5 minutes for taller pancakes.',
  },
  {
    title: 'Sample: Weeknight Chili',
    from: 'Sample Family',
    overview: 'Made-up test recipe. One pot, ready in under an hour.',
    serves: '6',
    prepTime: '15 min',
    cookTime: '40 min',
    ingredients: 'For the chili:\n1 lb ground beef\n1 onion, chopped\n2 cans kidney beans\n1 can crushed tomatoes\n2 tbsp chili powder\nFor serving:\nShredded cheese\nSour cream',
    steps: 'Brown the beef and onion in a large pot.\nAdd the beans, tomatoes and chili powder.\nSimmer for 30 minutes, stirring now and then.\nServe topped with cheese and sour cream.',
    equipment: 'Dutch oven https://example.com/dutch-oven',
  },
  {
    title: 'Sample: Lemon Bars',
    from: 'Sample Family',
    overview: 'Made-up test recipe. Tart, sweet, and great for parties.',
    serves: '16 bars',
    prepTime: '20 min',
    cookTime: '45 min',
    ingredients: '1 cup butter, softened\n2 1/2 cups flour, divided\n2 1/2 cups sugar, divided\n4 eggs\n2 lemons, juiced',
    steps: 'Heat the oven to 350°F.\nMix the butter, 2 cups flour and 1/2 cup sugar and press into a 9x13 pan.\nBake 15 to 20 minutes until golden.\nWhisk the rest of the flour and sugar with the eggs and lemon juice, pour over the crust and bake 20 more minutes.\nCool completely before cutting.',
  },
];

const action = process.argv[2];
if (action !== 'add' && action !== 'remove') {
  console.error('Usage: npm run sample-recipes -- add|remove');
  process.exit(1);
}

useLiveStack();
const { RecipeInputSchema } = await import('@br/shared');
const { listMembers } = await import('../api/src/db/members.js');
const { createRecipe, deleteRecipe, listRecipes } = await import('../api/src/db/recipes.js');

if (action === 'remove') {
  const samples = (await listRecipes()).filter((r) => r.sample === true);
  for (const recipe of samples) await deleteRecipe(recipe.id);
  console.log(`Removed ${samples.length} sample recipes.`);
} else {
  const author = (await listMembers()).find((m) => m.role === 'admin');
  if (author === undefined) {
    console.error('Add yourself first: npm run add-member -- --email you@example.com --name "Your Name" --admin');
    process.exit(1);
  }
  for (const sample of SAMPLES) await createRecipe(RecipeInputSchema.parse(sample), author, true);
  console.log(`Added ${SAMPLES.length} sample recipes as ${author.name}. Remove them with: npm run sample-recipes -- remove`);
}

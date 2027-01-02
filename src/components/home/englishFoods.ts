/**
 * The food strip on the English homepage, in the words a reader in Britain or
 * Europe searches with. Every name was typed into the platform's own food search
 * and finds its food on the first page; `kcal` is the value stored for it, per
 * 100 g (cooked where people eat it cooked). `fdcId` is its row in the USDA
 * table; a food without one is a dish of our own (foodLibrary.ts).
 */
export type EnglishFood = { name: string; kcal: number; fdcId?: number };

export const ENGLISH_FOODS: readonly EnglishFood[] = [
  { name: "Porridge", kcal: 71, fdcId: 173905 },
  { name: "Cooked salmon", kcal: 206, fdcId: 175168 },
  { name: "Courgette", kcal: 17, fdcId: 169291 },
  { name: "Greek yoghurt", kcal: 97, fdcId: 171304 },
  { name: "Jacket potato", kcal: 93, fdcId: 170093 },
  { name: "Houmous", kcal: 237, fdcId: 174289 },
  { name: "Wholemeal bread", kcal: 252, fdcId: 172688 },
  { name: "Broccoli", kcal: 34, fdcId: 170379 },
  { name: "Roast chicken breast", kcal: 165, fdcId: 171477 },
  { name: "Falafel", kcal: 333 },
  { name: "Boiled lentils", kcal: 116, fdcId: 172421 },
  { name: "Cheddar", kcal: 410, fdcId: 170899 },
  { name: "Blueberries", kcal: 57, fdcId: 171711 },
  { name: "Rye bread", kcal: 259, fdcId: 172684 },
  { name: "Aubergine", kcal: 25, fdcId: 169228 },
  { name: "Feta", kcal: 265, fdcId: 173420 },
  { name: "Baked beans", kcal: 94, fdcId: 175182 },
  { name: "Rocket", kcal: 25, fdcId: 169387 },
  { name: "Quinoa", kcal: 120, fdcId: 168917 },
  { name: "Shakshuka", kcal: 100 },
  { name: "Smoked haddock", kcal: 116, fdcId: 174199 },
  { name: "Swede", kcal: 37, fdcId: 168454 },
  { name: "Olive oil", kcal: 884, fdcId: 171413 },
  { name: "Strawberries", kcal: 32, fdcId: 167762 },
  { name: "Cooked prawns", kcal: 99, fdcId: 175180 },
  { name: "Brown rice", kcal: 123, fdcId: 169704 },
  { name: "Boiled egg", kcal: 155, fdcId: 173424 },
  { name: "Cauliflower", kcal: 25, fdcId: 169986 },
  { name: "Cottage cheese", kcal: 98, fdcId: 172179 },
  { name: "Sweet potato", kcal: 90, fdcId: 168483 },
  { name: "Kippers", kcal: 217, fdcId: 173668 },
  { name: "Tabbouleh", kcal: 90 },
  { name: "Semi-skimmed milk", kcal: 50, fdcId: 172205 },
  { name: "Mushrooms", kcal: 22, fdcId: 169251 },
  { name: "Boiled chickpeas", kcal: 164, fdcId: 173757 },
  { name: "Wholewheat pasta", kcal: 149, fdcId: 168910 },
  { name: "Cooked beetroot", kcal: 44, fdcId: 169146 },
  { name: "Raspberries", kcal: 52, fdcId: 167755 },
  { name: "Lentil soup", kcal: 95 },
  { name: "Almonds", kcal: 579, fdcId: 170567 },
  { name: "Brussels sprouts", kcal: 43, fdcId: 170383 },
  { name: "Mozzarella", kcal: 299, fdcId: 170845 },
  { name: "Crispbread", kcal: 366, fdcId: 172739 },
  { name: "Avocado", kcal: 160, fdcId: 171705 },
  { name: "Chicken shawarma", kcal: 220 },
  { name: "Couscous", kcal: 112, fdcId: 169700 },
  { name: "Cooked cod", kcal: 105, fdcId: 171956 },
  { name: "Dark chocolate", kcal: 598, fdcId: 170273 },
];

/**
 * The Arabic dishes of the platform's food library, per 100 g, for the public
 * calorie table. Copied from the backend's `ArabicFoodSeeder.php`: update both.
 * The values are estimates from published composition, not laboratory results.
 */
export type Dish = { ar: string; en: string; kcal: number; protein: number; carbs: number; fat: number; fiber: number };

/** [ar, en, kcal, protein, carbs, fat, fiber] */
type Row = [string, string, number, number, number, number, number];

const ROWS = {
  rice: [
    ["كبسة دجاج", "Chicken Kabsa", 165, 10, 18, 6, 1],
    ["مقلوبة دجاج", "Maqluba with Chicken", 170, 9, 20, 6, 1.5],
    ["برياني لحم", "Beef Biryani", 180, 9, 20, 7, 1.2],
    ["سليق دجاج", "Saleeg Chicken Rice", 140, 8, 16, 5, 0.5],
    ["كشري مصري", "Egyptian Koshari", 150, 5, 25, 4, 3],
    ["مجدرة", "Mujaddara (Rice & Lentils)", 150, 5, 28, 3, 3],
    ["أرز أبيض مطبوخ", "White Rice, Cooked", 130, 2.7, 28, 0.3, 0.4],
    ["أرز بسمتي مطبوخ", "Basmati Rice, Cooked", 121, 2.5, 25, 0.4, 0.4],
    ["برغل بالبندورة", "Bulgur with Tomato", 130, 4, 25, 2, 4.5],
    ["جريش", "Jareesh (Cracked Wheat Porridge)", 110, 4, 20, 1.5, 3.5],
  ],
  meat: [
    ["منسف", "Mansaf", 200, 14, 12, 11, 0.8],
    ["مسخن دجاج", "Musakhan (Sumac Chicken)", 210, 12, 18, 10, 2],
    ["ثريد", "Thareed", 130, 7, 15, 5, 1.5],
    ["شاورما دجاج", "Chicken Shawarma", 220, 18, 8, 13, 0.5],
    ["شاورما لحم", "Beef Shawarma", 250, 20, 6, 16, 0.5],
    ["شيش طاووق", "Shish Tawook", 165, 25, 2, 6, 0.2],
    ["كفتة مشوية", "Grilled Kofta", 250, 18, 3, 19, 0.5],
    ["سمك مشوي", "Grilled Fish", 140, 22, 0, 5, 0],
    ["كبة مقلية", "Fried Kibbeh", 280, 12, 22, 16, 1.5],
    ["كبة نية", "Raw Kibbeh (Kibbeh Nayyeh)", 200, 15, 15, 9, 1],
  ],
  starters: [
    ["حمص بطحينة", "Hummus", 166, 7.9, 14.3, 9.6, 6],
    ["مسبحة حمص", "Musabaha", 160, 7, 13, 9, 5],
    ["فتة حمص", "Fatteh with Chickpeas", 175, 6, 20, 8, 3],
    ["متبل باذنجان", "Baba Ghanoush", 130, 2.5, 9, 10, 4],
    ["متبلة كوسا", "Zucchini Mutabbal", 60, 2, 6, 3, 2],
    ["فول مدمس", "Ful Medames", 110, 7.6, 17, 1.5, 5.4],
    ["فلافل", "Falafel", 333, 13.3, 31.8, 17.8, 4.9],
    ["طعمية مصرية", "Egyptian Taameya", 330, 15, 30, 17, 6],
    ["تبولة", "Tabbouleh", 90, 2, 11, 5, 2.5],
    ["فتوش", "Fattoush", 70, 1.5, 8, 4, 2],
    ["سلطة يونانية", "Greek-Style Salad", 65, 2, 5, 4.5, 1.5],
    ["ورق عنب بزيت الزيتون", "Stuffed Grape Leaves (Vegetarian)", 150, 3, 22, 6, 2.5],
  ],
  stews: [
    ["ملوخية بدجاج", "Molokhia with Chicken", 90, 8, 5, 4, 2],
    ["ملوخية سادة", "Molokhia, Plain", 45, 3.5, 6, 0.5, 2],
    ["بامية باللحم", "Okra with Meat", 130, 9, 8, 7, 2.5],
    ["يخنة بامية", "Okra Stew", 90, 4, 10, 4, 3.5],
    ["مسقعة باذنجان", "Moussaka (Eggplant)", 120, 4, 10, 7, 3],
    ["سبانخ بزيت الزيتون", "Spinach with Olive Oil", 80, 3, 6, 5.5, 3],
    ["فاصولياء خضراء بزيت الزيتون", "Green Beans with Olive Oil", 75, 2.5, 8, 4, 3],
    ["لوبيا بالزيت", "White Bean Stew", 110, 6, 15, 3, 5],
    ["يخنة فاصولياء حمراء", "Kidney Bean Stew", 120, 8, 18, 2, 6],
    ["شوربة عدس", "Lentil Soup", 95, 5.5, 15, 1.2, 3.5],
  ],
  breakfast: [
    ["خبز عربي", "Arabic Pita Bread", 275, 9.1, 55.7, 1.2, 2.2],
    ["خبز حبوب كاملة", "Whole Wheat Bread", 247, 13, 41, 3.4, 7],
    ["مناقيش زعتر", "Zaatar Manakish", 300, 7, 40, 12, 4],
    ["زعتر وزيت", "Zaatar with Olive Oil", 350, 8, 30, 22, 8],
    ["رقاق بالجبنة", "Cheese Rolls (Riqaq)", 310, 10, 28, 18, 1],
    ["شكشوكة", "Shakshuka", 100, 6, 6, 6, 1.5],
    ["بيض مسلوق", "Boiled Egg", 155, 12.6, 1.1, 10.6, 0],
    ["لبنة", "Labneh", 130, 5.5, 4, 10.5, 0],
    ["زبادي", "Plain Yogurt", 61, 3.5, 4.7, 3.3, 0],
    ["جبنة عكاوي", "Akkawi White Cheese", 260, 17, 3, 20, 0],
  ],
  sweets: [
    ["كنافة", "Kunafa", 330, 6, 45, 15, 1],
    ["بقلاوة", "Baklava", 430, 6, 48, 25, 2.5],
    ["حلاوة الجبن", "Halawet El Jibn", 320, 6, 55, 9, 0.5],
    ["أم علي", "Om Ali", 250, 5, 30, 12, 1],
    ["مهلبية", "Muhallabia", 120, 3, 20, 3, 0.2],
    ["تمر", "Dates", 277, 1.8, 75, 0.2, 6.7],
  ],
} satisfies Record<string, Row[]>;

export type DishGroup = keyof typeof ROWS;

export const DISH_GROUPS = (Object.keys(ROWS) as DishGroup[]).map((id) => ({
  id,
  dishes: (ROWS[id] as Row[]).map(([ar, en, kcal, protein, carbs, fat, fiber]): Dish => ({ ar, en, kcal, protein, carbs, fat, fiber })),
}));

// Picks an illustration (public/food/*.svg, Fluent Emoji, MIT) from an item's
// name. UMD publishes no photos, so these show the kind of food, not the
// actual dish. Rules run in order and the first match wins, so dish forms
// ("Chicken Caesar Salad", "Egg Salad Sandwich") come before ingredients.
const RULES = [
  // Condiments, when the name ends in one: "Pancake Syrup", "Caesar Dressing".
  [/\b(syrup|honey|jam|jelly)$/, 'honey-pot'],
  [/\b(dressing|sauce|gravy|ketchup|mustard|mayo|mayonnaise|vinaigrette|aioli|dip|ranch|relish|glaze|spread|filling|topping|hummus|pesto|chutney|sriracha)$/, 'jar'],
  [/\b(margarine|butter)$/, 'butter'],

  [/\b(soup|chowder|bisque|stew|chili|gumbo|broth|minestrone|congee|porridge)\b/, 'pot-of-food'],
  [/\b(pizza|calzone|stromboli)\b/, 'pizza'],
  [/\b(burger|cheeseburger|slider|patty melt)s?\b/, 'hamburger'],
  [/\b(hot dog|bratwurst|frankfurter|corn dog)s?\b/, 'hot-dog'],
  [/\b(taco|nacho|quesadilla|tostada|fajita|enchilada)s?\b/, 'taco'],
  [/\b(burrito|wrap)s?\b/, 'burrito'],
  [/\b(sushi|maki|nigiri|poke)\b/, 'sushi'],
  [/\b(dumpling|potsticker|pot sticker|gyoza|bao|wonton|egg roll|spring roll|empanada|samosa|pierogi)e?s?\b/, 'dumpling'],
  [/\bfalafel\b/, 'falafel'],
  [/\btamales?\b/, 'tamale'],
  [/\b(gyro|shawarma|pita|naan|flatbread|tortilla|arepa)s?\b/, 'flatbread'],
  [/\b(sandwich|sub|hoagie|panini|grilled cheese|blt|club|melt|sliders|cheesesteak|po boy)e?s?\b/, 'sandwich'],
  [/\b(salad|slaw|greens|spring mix|romaine|arugula|lettuce)\b/, 'green-salad'],
  [/\b(spaghetti|pasta|penne|ziti|lasagna|macaroni|mac|linguine|fettuccine|ravioli|tortellini|rigatoni|alfredo|gnocchi|orzo|rotini|farfalle)\b/, 'spaghetti'],
  [/\b(ramen|pho|udon|soba|lo mein|chow mein|noodles?|pad thai)\b/, 'steaming-bowl'],
  [/\b(curry|tikka|masala|korma|dal|dhal|vindaloo)\b/, 'curry-rice'],
  [/\b(cereal|granola|oatmeal|oats|grits|chex|puffs|flakes|cheerios|loops|krispies|muesli|yogurt|parfait)\b/, 'bowl-with-spoon'],
  [/\b(rice|risotto|paella|jambalaya|biryani|pilaf|quinoa|couscous|bowl)\b/, 'cooked-rice'],

  [/\b(pancakes?|crepes?|flapjacks?)\b/, 'pancakes'],
  [/\bwaffles?\b/, 'waffle'],
  [/\bbagels?\b/, 'bagel'],
  [/\bcroissants?\b/, 'croissant'],
  [/\b(muffin|cupcake)s?\b/, 'cupcake'],
  [/\b(donut|doughnut)s?\b/, 'doughnut'],
  [/\bpretzels?\b/, 'pretzel'],
  [/\b(cookie|brownie|blondie|macaron)s?\b/, 'cookie'],
  [/\b(cake|cheesecake|cakes)\b/, 'shortcake'],
  [/\b(pie|cobbler|crisp|tart|strudel|turnover)s?\b/, 'pie'],
  [/\b(pudding|custard|flan|mousse)\b/, 'custard'],
  [/\b(ice cream|gelato|sundae|frozen yogurt|sorbet)\b/, 'soft-ice-cream'],
  [/\b(chocolate|candy|fudge)\b/, 'chocolate-bar'],
  [/\b(fries|tots|tater)\b/, 'french-fries'],
  [/\bpopcorn\b/, 'popcorn'],

  [/\b(sweet potato|sweet potatoes|yams?)\b/, 'roasted-sweet-potato'],
  [/\b(potato|potatoes|hash browns?|home fries|hashbrown)\b/, 'potato'],
  [/\bcornbread\b/, 'bread'],
  [/\bcorn\b/, 'ear-of-corn'],
  [/\b(broccoli|cauliflower)\b/, 'broccoli'],
  [/\bcarrots?\b/, 'carrot'],
  [/\bmushrooms?\b/, 'mushroom'],
  [/\b(tomato|tomatoes|marinara|salsa|pico)\b/, 'tomato'],
  [/\b(jalapeno|chipotle|hot pepper|chilies)\b/, 'hot-pepper'],
  [/\bpeppers?\b/, 'bell-pepper'],
  [/\bonions?\b/, 'onion'],
  [/\b(cucumber|pickles?)\b/, 'cucumber'],
  [/\beggplant\b/, 'eggplant'],
  [/\b(avocado|guacamole)\b/, 'avocado'],
  [/\b(green beans?|asparagus|zucchini|squash|vegetables?|veggies?|peas|brussels|cabbage|bok choy|kimchi|collards?|kale|spinach|edamame|okra)\b/, 'leafy-green'],
  [/\b(beans?|lentils?|chickpeas?|tofu|tempeh|seitan)\b/, 'beans'],
  [/\bolives?\b/, 'olive'],
  [/\bgarlic\b/, 'garlic'],

  [/\bwatermelon\b/, 'watermelon'],
  [/\b(melon|cantaloupe|honeydew)\b/, 'melon'],
  [/\bpineapple\b/, 'pineapple'],
  [/\bgreen apple\b/, 'green-apple'],
  [/\b(apple|applesauce)s?\b/, 'red-apple'],
  [/\bbananas?\b/, 'banana'],
  [/\bgrapes?\b/, 'grapes'],
  [/\bstrawberr(y|ies)\b/, 'strawberry'],
  [/\b(blueberr(y|ies)|berries|berry)\b/, 'blueberries'],
  [/\b(orange|tangerine|clementine|mandarin)s?\b/, 'tangerine'],
  [/\bpeach(es)?\b/, 'peach'],
  [/\bpears?\b/, 'pear'],
  [/\b(cherry|cherries|cranberr(y|ies))\b/, 'cherries'],
  [/\bmangos?\b/, 'mango'],
  [/\bkiwi\b/, 'kiwi-fruit'],
  [/\b(lemon|lime)s?\b/, 'lemon'],
  [/\bcoconut\b/, 'coconut'],
  [/\bfruit\b/, 'green-apple'],

  [/\b(bacon)\b/, 'bacon'],
  [/\b(sausage|kielbasa|chorizo|pepperoni|links?)\b/, 'hot-dog'],
  [/\b(shrimp|prawns?)\b/, 'shrimp'],
  [/\bcrab\b/, 'crab'],
  [/\blobster\b/, 'lobster'],
  [/\b(squid|calamari)\b/, 'squid'],
  [/\b(fish|salmon|tuna|cod|tilapia|pollock|catfish|swai|haddock|trout|mahi|flounder)\b/, 'fish'],
  [/\b(egg|eggs|omelet|omelette|frittata|quiche)\b/, 'egg'],
  [/\b(chicken|turkey|wings?|drumsticks?|tenders?|nuggets?|duck)\b/, 'poultry-leg'],
  [/\b(beef|steak|pork|ham|lamb|brisket|meatballs?|meatloaf|carnitas|ribs?|bulgogi|roast|barbacoa|veal|goat)\b/, 'cut-of-meat'],

  [/\b(cheese|cheddar|mozzarella|parmesan|feta|provolone|swiss)\b/, 'cheese-wedge'],
  [/\bmilk\b/, 'glass-of-milk'],
  [/\b(salt|seasoning|spice)\b/, 'salt'],
  [/\b(peanuts?|almonds?|walnuts?|pecans?|cashews?|nuts|trail mix)\b/, 'peanuts'],
  [/\b(baguette|french bread)\b/, 'baguette-bread'],
  [/\b(bread|toast|rolls?|buns?|biscuits?|focaccia|croutons?|garlic knots?|breadsticks?|scones?)\b/, 'bread'],
  [/\b(coffee|tea|latte|cocoa|hot chocolate|espresso)\b/, 'hot-beverage'],
  [/\b(juice|lemonade|smoothie|soda|punch)\b/, 'cup-with-straw'],
]

export const DEFAULT_ICON = 'fork-and-knife-with-plate'

export function foodIcon(name = '') {
  const n = name.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()
  for (const [re, icon] of RULES) if (re.test(n)) return icon
  return DEFAULT_ICON
}

export const foodIconUrl = (icon) => `${import.meta.env.BASE_URL}food/${icon}.svg`

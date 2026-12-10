import { describe, expect, it } from 'vitest'
import { healthGrade } from './health.js'
import { foodIcon } from './foodIcon.js'
import { parseLabel } from './parseLabel.js'

const L = (o) => ({ calories: 100, satFat: 0, sodium: 0, sugars: 0, fiber: 0, protein: 0, ...o })

describe('healthGrade', () => {
  it('grades familiar foods sensibly', () => {
    expect(healthGrade(L({ calories: 203, satFat: 14.2 })).grade).toBe('E') // butter
    expect(healthGrade(L({ calories: 95, sugars: 19, fiber: 4.4, protein: 0.5, sodium: 2 })).grade).toBe('A') // apple
    expect(healthGrade(L({ calories: 55, fiber: 5, protein: 3.7, sodium: 60 })).grade).toBe('A') // broccoli
    expect(healthGrade(L({ calories: 230, satFat: 2, sodium: 300, protein: 25 })).grade).toBe('A') // salmon
    expect(healthGrade(L({ calories: 252, satFat: 4.2, sodium: 308.5, sugars: 6.2, fiber: 2, protein: 10.9 })).grade).toBe('C') // french toast
    expect(healthGrade(L({ calories: 300, satFat: 5.5, sodium: 640, sugars: 4, fiber: 2, protein: 13 })).grade).toBe('C') // pizza slice
    expect(healthGrade(L({ calories: 250, satFat: 6, sodium: 250, sugars: 14, fiber: 1, protein: 3 })).grade).toBe('D') // donut
  })

  it('explains the grade', () => {
    const r = healthGrade(L({ calories: 800, satFat: 20, sodium: 4500 }))
    expect(r.reasons).toEqual(expect.arrayContaining(['High in saturated fat', 'High in sodium', 'Large serving (800 calories)']))
  })

  it('skips items it cannot grade', () => {
    expect(healthGrade(null)).toBeNull()
    expect(healthGrade(L({ calories: 0 })).grade).toBeNull()
  })
})

describe('foodIcon', () => {
  it.each([
    ['French Toast', 'bread'],
    ['Pancake Syrup', 'honey-pot'],
    ['Egg Cheese Breakfast Wrap', 'burrito'],
    ['Cereal Rice Chex', 'bowl-with-spoon'],
    ['Chicken Noodle Soup', 'pot-of-food'],
    ['Chicken Caesar Salad', 'green-salad'],
    ['Egg Salad Sandwich', 'sandwich'],
    ['Pork Sausage Link', 'hot-dog'],
    ['Blueberry Muffin', 'cupcake'],
    ['Breakfast Potato Sliced Pepper Onion', 'potato'],
    ['Hard Boiled Egg (Breakfast)', 'egg'],
    ['Shredded Cheddar Cheese', 'cheese-wedge'],
    ['Margarine', 'butter'],
    ['Cantaloupe', 'melon'],
    ['Mac & Cheese', 'spaghetti'],
    ['Kimchi', 'leafy-green'],
    ['Something Unusual', 'fork-and-knife-with-plate'],
  ])('%s -> %s', (name, icon) => {
    expect(foodIcon(name)).toBe(icon)
  })
})

describe('parseLabel', () => {
  // Shape of a real label page, trimmed.
  const html = `<html><body>
    <div class="nutfactsheader">Nutrition<br>Facts</div>
    <div class="nutfactsservsize">Serving size</div><div class="nutfactsservsize">1 ea</div>
    <p>Calories per serving</p><p>252</p>
    <span class="nutfactstopnutrient"><b>Total Fat&nbsp;</b>10.4g</span>
    <span class="nutfactstopnutrient"><b>Total Carbohydrate.&nbsp;</b>25.4g</span>
    <span class="nutfactstopnutrient">&nbsp;&nbsp;Saturated Fat&nbsp;4.2g</span>
    <span class="nutfactstopnutrient">&nbsp;&nbsp;Dietary Fiber&nbsp;2g</span>
    <span class="nutfactstopnutrient">&nbsp;&nbsp;<i>Trans</i> Fat&nbsp;0g</span>
    <span class="nutfactstopnutrient">&nbsp;&nbsp;Total Sugars&nbsp;6.2g</span>
    <span class="nutfactstopnutrient"><b>Cholesterol&nbsp;</b>220.1mg</span>
    <span class="nutfactstopnutrient">&nbsp;&nbsp;Includes 0g Added Sugars</span>
    <span class="nutfactstopnutrient"><b>Sodium&nbsp;</b>308.5mg</span>
    <span class="nutfactstopnutrient"><b>Protein&nbsp;</b>10.9g</span>
    <p>INGREDIENTS:&nbsp; Liquid Eggs, Bread, Milk</p>
    <p>ALLERGENS:&nbsp; Dairy, Eggs, Gluten</p>
    <p>The nutrient composition of food may vary</p>
  </body></html>`

  it('reads the numbers per serving', () => {
    expect(parseLabel(html)).toEqual({
      serving: '1 ea', calories: 252, fat: 10.4, satFat: 4.2, transFat: 0, cholesterol: 220.1,
      sodium: 308.5, carbs: 25.4, fiber: 2, sugars: 6.2, addedSugars: 0, protein: 10.9,
      allergens: 'Dairy, Eggs, Gluten', ingredients: 'Liquid Eggs, Bread, Milk',
    })
  })

  it('returns null when nutrition is hidden', () => {
    expect(parseLabel('<html><body><p>Looking for nutrition info?</p></body></html>')).toBeNull()
  })
})

import { writeFileSync } from "node:fs";
const write = (name, v) =>
  writeFileSync(
    "src/data/" + name + ".json",
    JSON.stringify(v, null, 2) + "\n",
  );
// Explicit sample menu categories, not live restaurant opening hours.
const mealTimesFor = (prefix, name, category) => {
  if (category === "drink") return ["breakfast", "lunch", "dinner", "snack"];
  if (name === "Idli Sambar") return ["breakfast", "snack"];
  if (name === "Pesarattu & Sambar") return ["breakfast", "lunch", "dinner"];
  if (prefix === "garden" && /Sandwich|Grilled Cheese/.test(name)) {
    return ["breakfast", "lunch", "snack"];
  }
  if (
    /Roll|Wrap/.test(name) ||
    category === "dessert" ||
    category === "starter" ||
    name === "Masala Fries"
  ) {
    return ["lunch", "dinner", "snack"];
  }
  return ["lunch", "dinner"];
};
const dish = (
  prefix,
  index,
  [name, price, category, diet = "veg", serves = 1, protein = 8, extra = []],
  pop = 0.91 - index * 0.013,
) => ({
  id: prefix + "-" + index,
  name,
  price: price * 100,
  category,
  diet,
  serves,
  popularity: Math.max(0.1, Math.round(pop * 100) / 100),
  maxQty: category === "bread" || category === "rice" ? 6 : 4,
  tags: [
    ...(protein >= 20 ? ["high_protein"] : []),
    ...extra,
    ...(index < 3 ? ["bestseller"] : []),
  ],
  mealTimes: mealTimesFor(prefix, name, category),
  proteinG: protein,
});
const extras = [
  ["Tandoori Mushroom", 159, "starter", "veg", 2, 12],
  ["Dal Tadka", 159, "main", "veg", 2, 17],
  ["Jeera Rice", 139, "rice", "veg", 2],
  ["Butter Naan", 55, "bread"],
  ["Gulab Jamun", 79, "dessert", "veg", 1],
  ["Fresh Lime Soda", 49, "drink", "veg", 1, 0],
  ["Masala Chaas", 49, "drink", "veg", 1, 4, ["light"]],
  ["Chicken Tikka", 229, "starter", "nonveg", 2, 25],
  ["Chicken Curry", 249, "main", "nonveg", 2, 28],
  ["Paneer Butter Masala", 229, "main", "veg", 2, 24],
  ["Kachumber Salad", 65, "side", "veg", 1, 3, ["light"]],
  ["Veg Pulao", 179, "rice", "veg", 2, 10],
  ["Chocolate Mousse", 119, "dessert", "veg", 1],
  ["Egg Fried Rice", 199, "rice", "egg", 2, 18],
  ["Masala Fries", 99, "side", "veg", 1],
  ["Mango Lassi", 85, "drink", "veg", 1, 7],
];
const spec = [
  [
    "roll",
    "Roll & Bowl",
    "Jayanagar",
    ["North Indian", "Rolls"],
    4.6,
    [20, 30],
    10,
    [
      ["Paneer Roll", 99, "main", "veg", 1, 22],
      ["Lime Soda", 40, "drink", "veg", 1, 0, ["light"]],
      ["Chicken Roll", 139, "main", "nonveg", 1, 25],
    ],
    "roll",
  ],
  [
    "dal",
    "The Dal Studio",
    "Banashankari",
    ["North Indian", "Thali"],
    4.5,
    [25, 35],
    10,
    [
      ["Rajma Rice Combo", 145, "combo", "veg", 1, 22],
      ["Moong Dal Khichdi", 159, "combo", "veg", 1, 18, ["light"]],
      ["Curd", 49, "side"],
    ],
    "rice",
  ],
  [
    "south",
    "South Table",
    "JP Nagar",
    ["South Indian", "Breakfast"],
    4.7,
    [20, 25],
    10,
    [
      ["Pesarattu & Sambar", 149, "combo", "veg", 1, 21],
      ["Idli Sambar", 139, "combo", "veg", 1, 12, ["light"]],
      ["Filter Coffee", 45, "drink"],
    ],
    "dosa",
  ],
  [
    "garden",
    "Garden Cafe",
    "Banashankari",
    ["Cafe", "Continental"],
    4.3,
    [25, 35],
    10,
    [
      ["Veg Sandwich & Juice", 149, "combo", "veg", 1, 12, ["light"]],
      ["Grilled Cheese", 169, "main", "veg", 1, 15],
      ["Lemon Tea", 45, "drink"],
    ],
    "sandwich",
  ],
  [
    "biryani",
    "Biryani Yard",
    "Jayanagar",
    ["Biryani", "Hyderabadi"],
    4.5,
    [30, 40],
    15,
    [
      ["Chicken Biryani Combo", 179, "combo", "nonveg", 1, 25],
      ["Vegetable Biryani", 179, "main", "veg", 1, 12],
      ["Raita", 45, "side"],
    ],
    "biryani",
  ],
  [
    "pizza",
    "Crust Collective",
    "JP Nagar",
    ["Pizza", "Italian"],
    4.4,
    [25, 45],
    12,
    [
      ["Margherita Meal", 189, "combo", "veg", 1, 17],
      ["Garden Pizza", 219, "main"],
      ["Garlic Bread", 89, "side"],
    ],
    "pizza",
  ],
  [
    "wok",
    "Wok Street",
    "BTM Layout",
    ["Chinese", "Asian"],
    4.2,
    [25, 35],
    15,
    [
      ["Hakka Noodle Meal", 199, "combo", "veg", 1, 12],
      ["Chilli Chicken", 229, "main", "nonveg", 1, 25],
      ["Spring Roll", 99, "starter"],
    ],
    "noodles",
  ],
  [
    "grill",
    "Grill House",
    "Jayanagar",
    ["Grill", "North Indian"],
    4.6,
    [35, 45],
    10,
    [
      ["Chicken Grill Combo", 239, "combo", "nonveg", 1, 30],
      ["Paneer Tikka Wrap", 209, "main", "veg", 1, 23],
      ["Mint Chaas", 49, "drink"],
    ],
    "grill",
  ],
];
const delivery = spec.map(
  ([id, name, area, cuisines, rating, etaMin, packaging, primary, img], i) => ({
    id,
    name,
    area,
    cuisines,
    rating,
    etaMin,
    packaging: packaging * 100,
    costForOne: (i < 4 ? 149 : 219) * 100,
    offer: {
      label: "Potential offer: ₹100 off above ₹249",
      minItemTotal: 24900,
      off: 10000,
    },
    image: img,
    menu: [...primary, ...extras].map((row, index) => {
      const item = dish(id, index, row);
      // Shared catalog filler remains orderable alongside the venue's own mains.
      return index >= primary.length && ["main", "rice"].includes(item.category)
        ? { ...item, menuOnly: true }
        : item;
    }),
  }),
);
const base = [
  ["Paneer Tikka", 180, "starter", "veg", 2, 24],
  ["Chicken Tikka", 200, "starter", "nonveg", 2, 28],
  ["Paneer Makhani", 240, "main", "veg", 2, 22],
  ["Chicken Handi", 300, "main", "nonveg", 2, 29],
  ["Dal Makhani", 190, "main", "veg", 2, 17],
  ["Jeera Rice", 120, "rice", "veg", 2, 7],
  ["Butter Naan", 55, "bread", "veg", 1],
  ["Tandoori Roti", 50, "bread", "veg", 1],
  ["Masala Papad", 39, "side", "veg", 1],
  ["Gulab Jamun", 80, "dessert", "veg", 2],
  ["Fresh Lime Soda", 65, "drink", "veg", 1],
  ["Chicken Kadhai", 270, "main", "nonveg", 2, 28],
  ["Veg Biryani", 210, "rice", "veg", 2, 11],
  ["Kachumber Salad", 70, "side", "veg", 1],
  ["Mushroom Masala", 205, "main", "veg", 2],
  ["Chilli Paneer", 215, "starter", "veg", 2, 20],
  ["Chicken Kebab", 240, "starter", "nonveg", 2, 28],
  ["Egg Curry", 180, "main", "egg", 2, 18],
  ["Garlic Naan", 70, "bread", "veg", 1],
  ["Roomali Roti", 60, "bread", "veg", 1],
  ["Peas Pulao", 160, "rice", "veg", 2],
  ["Veg Jalfrezi", 185, "main", "veg", 2],
  ["Palak Paneer", 230, "main", "veg", 2, 22],
  ["Fish Curry", 340, "main", "nonveg", 2, 25],
  ["Masala Chaas", 55, "drink", "veg", 1],
  ["Mango Lassi", 90, "drink", "veg", 1],
  ["Rasmalai", 105, "dessert", "veg", 2],
  ["Kulfi", 110, "dessert", "veg", 1],
  ["Corn Seekh Kebab", 165, "starter", "veg", 2],
  ["Chicken Biryani", 280, "rice", "nonveg", 2, 23],
  ["Cucumber Raita", 75, "side", "veg", 2],
  ["Mint Chutney", 45, "side", "veg", 1],
];
const venues = [
  ["copper", "Copper Table", "Jayanagar", 1.2, 4.6, "grill"],
  ["mint", "Mint Courtyard", "JP Nagar", 2.3, 4.5, "rice"],
  ["saffron", "Saffron House", "Banashankari", 1.4, 4.4, "biryani"],
  ["terrace", "Terrace Kitchen", "BTM Layout", 3.1, 4.6, "noodles"],
  ["olive", "Olive & Ember", "Jayanagar", 2.8, 4.3, "pizza"],
].map(([id, name, area, distanceKm, rating, image], i) => ({
  id,
  name,
  area,
  distanceKm,
  rating,
  costForTwo: 80000 + i * 10000,
  offerLabel: "20% student discount above ₹799",
  dineIn: {
    gstBps: 500,
    serviceChargeBps: 0,
    studentDiscount: { bps: 2000, minSubtotal: 79900 },
  },
  image,
  menu: base.map((row, j) =>
    dish(id, j, [row[0], row[1] + (i === 0 ? 0 : i * 5), ...row.slice(2)]),
  ),
}));
write("delivery", delivery);
write("dineout", venues);
write("seed", {
  clockToday: 6,
  budget: {
    on: false,
    configured: false,
    total: 150000,
    period: "monthly",
    preference: "medium",
  },
  ledger: [
    { id: "ORD-001", total: 19400, day: 2, restaurant: "Seed order" },
    { id: "ORD-002", total: 17400, day: 5, restaurant: "Seed order" },
  ],
});

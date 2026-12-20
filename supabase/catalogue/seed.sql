-- Generated from docs/rasoigo-food-catalogue-pune.json; do not edit.
select public.sync_food_catalogue($catalogue${
  "catalogue_name": "RasoiGo Pune Home Food Catalogue",
  "version": "1.0.0",
  "dietary_types": [
    "vegetarian",
    "egg",
    "non_vegetarian"
  ],
  "rules": [
    "Egg is a separate dietary type; never classify egg dishes as vegetarian.",
    "A dish appearing in more than one meal should be one canonical dish record linked to multiple meal categories.",
    "Accompaniments and beverages are optional items, not automatically included.",
    "Do not invent prices, serving sizes, ingredients, allergens or preparation times."
  ],
  "meals": [
    {
      "id": "breakfast",
      "name": "Breakfast",
      "subcategories": [
        {
          "name": "Maharashtrian",
          "items": [
            {
              "name": "Kanda Poha",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Batata Poha",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Dadpe Pohe",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Tarri Poha",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Misal Pav",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Usal Pav",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Thalipeeth",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Sabudana Khichdi",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Sabudana Vada",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Ghavan",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            }
          ]
        },
        {
          "name": "South Indian",
          "items": [
            {
              "name": "Idli",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Medu Vada",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Plain Dosa",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Masala Dosa",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Onion Uttapam",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Rava Dosa",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Appe / Paniyaram",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Pesarattu",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            }
          ]
        },
        {
          "name": "North Indian",
          "items": [
            {
              "name": "Aloo Paratha",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Paneer Paratha",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Gobi Paratha",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Methi Paratha",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Mooli Paratha",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Poori Bhaji",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            }
          ]
        },
        {
          "name": "Quick & healthy",
          "items": [
            {
              "name": "Vegetable Upma",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Sheera",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Vermicelli Upma",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Besan Chilla",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Moong Dal Chilla",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Bread Poha",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Vegetable Sandwich",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Oats Upma",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Vegetable Dalia",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Ragi Dosa",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Sprouts Chaat",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Moong Dal Khichdi",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Boiled Eggs",
              "dietary_type": "egg",
              "item_type": "dish"
            },
            {
              "name": "Masala Omelette",
              "dietary_type": "egg",
              "item_type": "dish"
            },
            {
              "name": "Cheese Omelette",
              "dietary_type": "egg",
              "item_type": "dish"
            },
            {
              "name": "Egg Bhurji",
              "dietary_type": "egg",
              "item_type": "dish"
            },
            {
              "name": "Egg Sandwich",
              "dietary_type": "egg",
              "item_type": "dish"
            },
            {
              "name": "Egg Dosa",
              "dietary_type": "egg",
              "item_type": "dish"
            }
          ]
        }
      ],
      "accompaniments_and_beverages": [
        "Coconut Chutney",
        "Green Chutney",
        "Sambar",
        "Curd",
        "Pickle",
        "Bread",
        "Masala Chai",
        "Ginger Tea",
        "Filter Coffee"
      ]
    },
    {
      "id": "lunch",
      "name": "Lunch",
      "subcategories": [
        {
          "name": "Maharashtrian vegetables & usal",
          "items": [
            {
              "name": "Batata Bhaji",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Flower Batata",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Kobi Bhaji",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Bhendi Masala",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Bharli Vangi",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Shev Bhaji",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Matki Usal",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Moong Usal",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Chawli Bhaji",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Dodka Bhaji",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Palak Bhaji",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Dalimbi Usal",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Pavta Usal",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            }
          ]
        },
        {
          "name": "Maharashtrian meals",
          "items": [
            {
              "name": "Varan Bhaat",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Amti Bhaat",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Pithla Bhakri",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Zunka Bhakri",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Masale Bhaat",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Vangi Bhaat",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Kadhi Khichdi",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Jowar Bhakri",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Bajra Bhakri",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            }
          ]
        },
        {
          "name": "Dal & curries",
          "items": [
            {
              "name": "Dal Tadka",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Dal Fry",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Dal Palak",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Rajma Masala",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Chole",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Kala Chana Masala",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Green Moong Dal",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Mix Dal",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Kadhi",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            }
          ]
        },
        {
          "name": "Paneer",
          "items": [
            {
              "name": "Paneer Butter Masala",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Kadai Paneer",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Palak Paneer",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Paneer Bhurji",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Matar Paneer",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Shahi Paneer",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            }
          ]
        },
        {
          "name": "Other vegetables",
          "items": [
            {
              "name": "Aloo Gobi",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Aloo Matar",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Baingan Bharta",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Mix Veg",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Jeera Aloo",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Dum Aloo",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Methi Malai Matar",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Beans Poriyal",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Dudhi Chana Dal",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            }
          ]
        },
        {
          "name": "Rice & breads",
          "items": [
            {
              "name": "Steamed Rice",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Jeera Rice",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Lemon Rice",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Curd Rice",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Vegetable Pulao",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Peas Pulao",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Veg Biryani",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Chapati",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Phulka",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Tawa Roti",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Paratha",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Wheat Poori",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            }
          ]
        },
        {
          "name": "Egg dishes",
          "items": [
            {
              "name": "Egg Curry",
              "dietary_type": "egg",
              "item_type": "dish"
            },
            {
              "name": "Egg Masala",
              "dietary_type": "egg",
              "item_type": "dish"
            },
            {
              "name": "Egg Bhurji",
              "dietary_type": "egg",
              "item_type": "dish"
            },
            {
              "name": "Boiled Egg Masala",
              "dietary_type": "egg",
              "item_type": "dish"
            }
          ]
        },
        {
          "name": "Chicken & meat",
          "items": [
            {
              "name": "Chicken Curry",
              "dietary_type": "non_vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Chicken Masala",
              "dietary_type": "non_vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Chicken Kolhapuri",
              "dietary_type": "non_vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Chicken Sukka",
              "dietary_type": "non_vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Chicken Handi",
              "dietary_type": "non_vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Chicken Biryani",
              "dietary_type": "non_vegetarian",
              "item_type": "dish"
            }
          ]
        },
        {
          "name": "Fish & seafood",
          "items": [
            {
              "name": "Fish Curry",
              "dietary_type": "non_vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Fish Fry",
              "dietary_type": "non_vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Prawns Masala",
              "dietary_type": "non_vegetarian",
              "item_type": "dish"
            }
          ]
        }
      ],
      "accompaniments_and_beverages": [
        "Koshimbir",
        "Cucumber Salad",
        "Papad",
        "Pickle",
        "Buttermilk",
        "Solkadhi",
        "Raita"
      ]
    },
    {
      "id": "dinner",
      "name": "Dinner",
      "subcategories": [
        {
          "name": "Maharashtrian",
          "items": [
            {
              "name": "Poli Bhaji",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Pithla Bhakri",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Zunka Bhakri",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Varan Bhaat",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Matki Usal",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Bharli Vangi",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Dalimbi Usal",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Masale Bhaat",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            }
          ]
        },
        {
          "name": "Everyday vegetables",
          "items": [
            {
              "name": "Aloo Matar",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Bhendi Masala",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Gobi Masala",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Cabbage Peas",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Beans Poriyal",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Methi Bhaji",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Palak Bhaji",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Dudhi Chana Dal",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Mix Veg",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            }
          ]
        },
        {
          "name": "Dal & comfort food",
          "items": [
            {
              "name": "Dal Khichdi",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Moong Dal Khichdi",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Vegetable Khichdi",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Kadhi Khichdi",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Dal Rice",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Curd Rice",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            }
          ]
        },
        {
          "name": "Paneer & rice",
          "items": [
            {
              "name": "Paneer Bhurji",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Palak Paneer",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Kadai Paneer",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Paneer Masala",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Jeera Rice",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Peas Pulao",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Vegetable Pulao",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Lemon Rice",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Tomato Rice",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            }
          ]
        },
        {
          "name": "Indian breads",
          "items": [
            {
              "name": "Chapati",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Phulka",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Jowar Bhakri",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Bajra Bhakri",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Paratha",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            }
          ]
        },
        {
          "name": "Egg dishes",
          "items": [
            {
              "name": "Egg Curry",
              "dietary_type": "egg",
              "item_type": "dish"
            },
            {
              "name": "Egg Bhurji",
              "dietary_type": "egg",
              "item_type": "dish"
            },
            {
              "name": "Egg Masala",
              "dietary_type": "egg",
              "item_type": "dish"
            }
          ]
        },
        {
          "name": "Non-vegetarian curries",
          "items": [
            {
              "name": "Chicken Curry",
              "dietary_type": "non_vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Chicken Masala",
              "dietary_type": "non_vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Chicken Sukka",
              "dietary_type": "non_vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Fish Curry",
              "dietary_type": "non_vegetarian",
              "item_type": "dish"
            }
          ]
        },
        {
          "name": "Light dinner",
          "items": [
            {
              "name": "Vegetable Soup",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Tomato Soup",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Dal Soup",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Moong Dal Chilla",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Vegetable Dalia",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Vegetable Oats Khichdi",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            }
          ]
        }
      ],
      "accompaniments_and_beverages": [
        "Koshimbir",
        "Curd",
        "Pickle",
        "Papad",
        "Buttermilk"
      ]
    },
    {
      "id": "high_tea",
      "name": "High Tea",
      "subcategories": [
        {
          "name": "Maharashtrian snacks",
          "items": [
            {
              "name": "Kanda Bhaji",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Batata Bhaji",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Mirchi Bhaji",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Kothimbir Vadi",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Alu Vadi",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Sabudana Vada",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Batata Vada",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Thalipeeth",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Ghavan",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            }
          ]
        },
        {
          "name": "Street food",
          "items": [
            {
              "name": "Samosa",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Kachori",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Vada Pav",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Misal Pav",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Dabeli",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Pav Bhaji",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Bhel Puri",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Sev Puri",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Ragda Pattice",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            }
          ]
        },
        {
          "name": "Sandwiches & rolls",
          "items": [
            {
              "name": "Vegetable Sandwich",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Bombay Sandwich",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Cheese Sandwich",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Paneer Sandwich",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Corn Sandwich",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Veg Frankie",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Paneer Roll",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Egg Sandwich",
              "dietary_type": "egg",
              "item_type": "dish"
            },
            {
              "name": "Egg Roll",
              "dietary_type": "egg",
              "item_type": "dish"
            },
            {
              "name": "Chicken Sandwich",
              "dietary_type": "non_vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Chicken Roll",
              "dietary_type": "non_vegetarian",
              "item_type": "dish"
            }
          ]
        },
        {
          "name": "Other snacks",
          "items": [
            {
              "name": "Vegetable Cutlet",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Appe / Paniyaram",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Mini Idli",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Medu Vada",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Sprouts Chaat",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Corn Chaat",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Peanut Chaat",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Roasted Makhana",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Boiled Chana Chaat",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Chakli",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Chivda",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Shankarpali",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Dhokla",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Khandvi",
              "dietary_type": "vegetarian",
              "item_type": "dish"
            }
          ]
        },
        {
          "name": "Chicken snacks",
          "items": [
            {
              "name": "Egg Pakoda",
              "dietary_type": "egg",
              "item_type": "dish"
            },
            {
              "name": "Chicken Cutlet",
              "dietary_type": "non_vegetarian",
              "item_type": "dish"
            },
            {
              "name": "Chicken Pakoda",
              "dietary_type": "non_vegetarian",
              "item_type": "dish"
            }
          ]
        }
      ],
      "accompaniments_and_beverages": [
        "Masala Chai",
        "Ginger Tea",
        "Elaichi Tea",
        "Black Tea",
        "Filter Coffee",
        "Milk",
        "Hot Chocolate",
        "Lemon Water"
      ]
    }
  ]
}$catalogue$::jsonb);

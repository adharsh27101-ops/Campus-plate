// Sample data used in demo mode (no database). Replace with real places near your campus.
module.exports = {
  areas: [
    { id: 1, name: "North Campus", lat: 13.0120, lng: 80.2340 },
    { id: 2, name: "Hostel Road",  lat: 13.0085, lng: 80.2395 },
    { id: 3, name: "Bus Stand",    lat: 13.0040, lng: 80.2450 }
  ],
  restaurants: [
    { id: 1, name: "Amma's Tiffin",  area_id: 1, walk_min: 4 },
    { id: 2, name: "Biryani Adda",   area_id: 1, walk_min: 6 },
    { id: 3, name: "Sri Mess",       area_id: 2, walk_min: 2 },
    { id: 4, name: "Night Kadai",    area_id: 2, walk_min: 7 },
    { id: 5, name: "Station Cafe",   area_id: 3, walk_min: 3 },
    { id: 6, name: "Shawarma Hub",   area_id: 3, walk_min: 4 }
  ],
  // image = name of a file in public/img (without .svg) OR a full https:// photo URL
  dishes: [
    { id: 1,  restaurant_id: 1, name: "Ghee podi dosa",        is_veg: true,  price: 80,  meal: "Breakfast", tip: "Crisp, and the chutney is refilled", image: "dosa",     rating: 4.7, seniors: 41 },
    { id: 2,  restaurant_id: 1, name: "Curd rice combo",       is_veg: true,  price: 70,  meal: "Dinner",    tip: "Light meal for exam days",           image: "curdrice", rating: 4.4, seniors: 22 },
    { id: 3,  restaurant_id: 2, name: "Chicken biryani (half)",is_veg: false, price: 140, meal: "Lunch",     tip: "Half plate is enough for one",       image: "biryani",  rating: 4.6, seniors: 58 },
    { id: 4,  restaurant_id: 2, name: "Veg biryani",           is_veg: true,  price: 110, meal: "Lunch",     tip: "Ask for extra raita",                image: "biryani",  rating: 4.3, seniors: 19 },
    { id: 5,  restaurant_id: 2, name: "Egg biryani",           is_veg: false, price: 100, meal: "Dinner",    tip: "Best deal after 7 pm",               image: "biryani",  rating: 4.2, seniors: 16 },
    { id: 6,  restaurant_id: 3, name: "Veg meals",             is_veg: true,  price: 90,  meal: "Lunch",     tip: "Unlimited rice on weekdays",         image: "meals",    rating: 4.5, seniors: 47 },
    { id: 7,  restaurant_id: 3, name: "Chicken meals",         is_veg: false, price: 130, meal: "Lunch",     tip: "Fry piece is extra, worth it",       image: "meals",    rating: 4.4, seniors: 21 },
    { id: 8,  restaurant_id: 3, name: "Idli vada set",         is_veg: true,  price: 60,  meal: "Breakfast", tip: "Best before 9 am",                   image: "idli",     rating: 4.4, seniors: 33 },
    { id: 9,  restaurant_id: 4, name: "Chicken kothu parotta", is_veg: false, price: 120, meal: "Dinner",    tip: "Open late",                          image: "kothu",    rating: 4.6, seniors: 37 },
    { id: 10, restaurant_id: 4, name: "Egg dosa",              is_veg: false, price: 70,  meal: "Breakfast", tip: "Cheap and filling",                  image: "egg",      rating: 4.2, seniors: 26 },
    { id: 11, restaurant_id: 5, name: "Pongal and coffee",     is_veg: true,  price: 75,  meal: "Breakfast", tip: "Quick service",                      image: "pongal",   rating: 4.3, seniors: 18 },
    { id: 12, restaurant_id: 5, name: "Parotta and veg kurma", is_veg: true,  price: 85,  meal: "Dinner",    tip: "Soft parottas",                      image: "parotta",  rating: 4.5, seniors: 29 },
    { id: 13, restaurant_id: 5, name: "Mini meals",            is_veg: true,  price: 80,  meal: "Lunch",     tip: "Quick lunch between classes",        image: "meals",    rating: 4.0, seniors: 9  },
    { id: 14, restaurant_id: 6, name: "Chicken shawarma",      is_veg: false, price: 110, meal: "Snack",     tip: "Go for the roll",                    image: "shawarma", rating: 4.6, seniors: 44 },
    { id: 15, restaurant_id: 6, name: "Paneer roll",           is_veg: true,  price: 90,  meal: "Snack",     tip: "Ask for less spicy sauce",           image: "shawarma", rating: 4.1, seniors: 12 }
  ]
};

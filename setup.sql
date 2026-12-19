-- Campus Plate v2 database. Run this whole file once in Supabase: SQL Editor -> New query -> Run.
-- Safe to re-run: it resets the Campus Plate tables.

drop view  if exists dish_stats;
drop table if exists reviews, dishes, restaurants, areas cascade;

create table areas (
  id serial primary key,
  name text not null,
  lat double precision,   -- used by the "Near me" button
  lng double precision
);

create table restaurants (
  id serial primary key,
  name text not null,
  area_id int references areas(id),
  walk_min int default 5
);

create table dishes (
  id serial primary key,
  restaurant_id int references restaurants(id),
  name text not null,
  is_veg boolean not null,
  price int not null check (price > 0),
  meal text check (meal in ('Breakfast','Lunch','Dinner','Snack')),
  tip text,
  image text               -- image name in public/img (e.g. 'dosa') or a full https:// photo URL
);

create table reviews (
  id serial primary key,
  dish_id int references dishes(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  created_at timestamptz default now()
);

create view dish_stats with (security_invoker = on) as
select d.id, d.name, d.is_veg, d.price, d.meal, d.tip, d.image,
       r.name as restaurant, r.walk_min, r.area_id,
       coalesce(round(avg(v.rating), 1), 0) as rating,
       count(v.id) as seniors
from dishes d
join restaurants r on r.id = d.restaurant_id
left join reviews v on v.dish_id = d.id
group by d.id, r.id;

alter table areas enable row level security;
alter table restaurants enable row level security;
alter table dishes enable row level security;
alter table reviews enable row level security;

create policy "read areas" on areas for select using (true);
create policy "read restaurants" on restaurants for select using (true);
create policy "read dishes" on dishes for select using (true);
create policy "read reviews" on reviews for select using (true);
create policy "add dishes" on dishes for insert with check (true);
create policy "add reviews" on reviews for insert with check (true);

-- Starter data (sample: replace with real places near your campus)
insert into areas (name, lat, lng) values
 ('North Campus',13.0120,80.2340),('Hostel Road',13.0085,80.2395),('Bus Stand',13.0040,80.2450);

insert into restaurants (name, area_id, walk_min) values
 ('Amma''s Tiffin',1,4),('Biryani Adda',1,6),('Sri Mess',2,2),
 ('Night Kadai',2,7),('Station Cafe',3,3),('Shawarma Hub',3,4);

insert into dishes (restaurant_id,name,is_veg,price,meal,tip,image) values
 (1,'Ghee podi dosa',true,80,'Breakfast','Crisp, and the chutney is refilled','dosa'),
 (1,'Curd rice combo',true,70,'Dinner','Light meal for exam days','curdrice'),
 (2,'Chicken biryani (half)',false,140,'Lunch','Half plate is enough for one','biryani'),
 (2,'Veg biryani',true,110,'Lunch','Ask for extra raita','biryani'),
 (2,'Egg biryani',false,100,'Dinner','Best deal after 7 pm','biryani'),
 (3,'Veg meals',true,90,'Lunch','Unlimited rice on weekdays','meals'),
 (3,'Chicken meals',false,130,'Lunch','Fry piece is extra, worth it','meals'),
 (3,'Idli vada set',true,60,'Breakfast','Best before 9 am','idli'),
 (4,'Chicken kothu parotta',false,120,'Dinner','Open late','kothu'),
 (4,'Egg dosa',false,70,'Breakfast','Cheap and filling','egg'),
 (5,'Pongal and coffee',true,75,'Breakfast','Quick service','pongal'),
 (5,'Parotta and veg kurma',true,85,'Dinner','Soft parottas','parotta'),
 (5,'Mini meals',true,80,'Lunch','Quick lunch between classes','meals'),
 (6,'Chicken shawarma',false,110,'Snack','Go for the roll','shawarma'),
 (6,'Paneer roll',true,90,'Snack','Ask for less spicy sauce','shawarma');

-- Sample senior ratings so the demo is not empty (different count per dish)
insert into reviews (dish_id, rating)
select d.id, 4 + (random() > 0.4)::int
from dishes d, generate_series(1, 8 + (d.id * 7) % 30);

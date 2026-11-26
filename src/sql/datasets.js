// Practice databases for the in-browser SQL judge (SQLite running in WebAssembly).
// Every dataset has a schema and TWO seeds. Your query is judged on both: seed 0 is the sample data you see,
// seed 1 is a different "hidden" data set, so a query that only hard-codes the sample answer fails.

const q = (s) => s.replace(/\s+/g, " ").trim();

export const DATASETS = {
  empty: { schema: "", seeds: [""] },

  company: {
    schema: q(`
      CREATE TABLE departments (dept_id INTEGER PRIMARY KEY, dept_name TEXT NOT NULL);
      CREATE TABLE employees (
        employee_id INTEGER PRIMARY KEY, employee_name TEXT NOT NULL,
        dept_id INTEGER REFERENCES departments(dept_id), manager_id INTEGER,
        salary INTEGER, hire_date TEXT);`),
    seeds: [
      q(`
      INSERT INTO departments VALUES (1,'Engineering'),(2,'Sales'),(3,'HR'),(4,'Finance');
      INSERT INTO employees VALUES
       (1,'Asha Rao',1,NULL,95000,'2019-03-15'),(2,'Bikram Das',1,1,72000,'2020-07-01'),
       (3,'Chitra Iyer',1,1,72000,'2021-01-10'),(4,'Dev Patel',1,2,58000,'2022-05-23'),
       (5,'Esha Nair',2,NULL,66000,'2018-11-05'),(6,'Farid Khan',2,5,48000,'2021-08-19'),
       (7,'Gita Menon',2,5,42000,'2023-02-27'),(8,'Harsh Jain',2,6,51000,'2024-01-08'),
       (9,'Isha Verma',3,NULL,52000,'2020-09-14'),(10,'Jay Shah',3,9,38000,'2022-12-01'),
       (11,'Kiran Rao',NULL,1,45000,'2023-06-30'),(12,'Lata Sen',1,2,NULL,'2024-03-12');`),
      q(`
      INSERT INTO departments VALUES (1,'Engineering'),(2,'Sales'),(3,'HR'),(4,'Finance'),(5,'Support');
      INSERT INTO employees VALUES
       (1,'Mohan Lal',1,NULL,120000,'2017-01-09'),(2,'Nina Gupta',1,1,90000,'2019-04-22'),
       (3,'Omar Sheikh',1,1,90000,'2019-08-30'),(4,'Pooja Bhat',1,2,90000,'2021-10-11'),
       (5,'Qadir Ali',2,NULL,75000,'2016-06-06'),(6,'Rhea Kapoor',2,5,50000,'2020-02-17'),
       (7,'Sumit Roy',2,5,50000,'2022-09-09'),(8,'Tara Singh',3,NULL,40000,'2018-12-12'),
       (9,'Uday Pillai',3,8,35000,'2023-03-03'),(10,'Vani Joshi',5,8,45000,'2024-05-20'),
       (11,'Wasim Khan',NULL,1,60000,'2021-07-07'),(12,'Xena Dsouza',2,6,NULL,'2024-08-08'),
       (13,'Yash Mehta',1,3,55000,'2022-01-25');`),
    ],
  },

  shop: {
    schema: q(`
      CREATE TABLE customers (customer_id INTEGER PRIMARY KEY, customer_name TEXT NOT NULL, email TEXT, city TEXT, signup_date TEXT);
      CREATE TABLE products (product_id INTEGER PRIMARY KEY, product_name TEXT NOT NULL, category TEXT, price INTEGER);
      CREATE TABLE orders (order_id INTEGER PRIMARY KEY, customer_id INTEGER REFERENCES customers(customer_id), order_date TEXT, status TEXT);
      CREATE TABLE order_items (item_id INTEGER PRIMARY KEY, order_id INTEGER REFERENCES orders(order_id),
        product_id INTEGER REFERENCES products(product_id), quantity INTEGER, unit_price INTEGER);`),
    seeds: [
      q(`
      INSERT INTO customers VALUES
       (1,'Anil Kumar','anil@mail.com','Mumbai','2025-11-03'),(2,'Bela Shah','bela@mail.com','Pune','2025-12-14'),
       (3,'Chirag Mehta','chirag@mail.com','Delhi','2026-01-05'),(4,'Divya Nair','divya@mail.com','Mumbai','2026-01-20'),
       (5,'Eshan Roy','eshan@mail.com','Kolkata','2026-02-11'),(6,'Fiza Ahmed','ANIL@Mail.com','Delhi','2026-02-25'),
       (7,'Gopal Das',' gopal@mail.com ','Pune','2026-03-02'),(8,'Hina Dutt','hina@mail.com','Mumbai','2026-03-18');
      INSERT INTO products VALUES
       (1,'Laptop','Electronics',55000),(2,'Phone','Electronics',30000),(3,'Headphones','Electronics',3000),
       (4,'Desk','Furniture',12000),(5,'Chair','Furniture',8000),(6,'Lamp','Furniture',1500),
       (7,'Notebook','Stationery',120),(8,'Pen','Stationery',20),(9,'Backpack','Accessories',2500);
      INSERT INTO orders VALUES
       (1,1,'2026-01-05','completed'),(2,1,'2026-02-10','completed'),(3,2,'2026-02-12','completed'),
       (4,3,'2026-02-20','cancelled'),(5,3,'2026-03-01','completed'),(6,4,'2026-03-05','pending'),
       (7,2,'2026-03-09','completed'),(8,1,'2026-03-15','completed'),(9,5,'2026-03-16','cancelled'),
       (10,7,'2026-03-20','completed'),(11,4,'2026-03-22','completed'),(12,2,'2026-03-28','pending'),
       (13,3,'2026-03-30','completed');
      INSERT INTO order_items VALUES
       (1,1,1,1,55000),(2,1,3,2,3000),(3,2,7,10,120),(4,3,2,1,30000),(5,3,8,5,20),(6,4,4,1,12000),
       (7,5,5,2,8000),(8,5,6,1,1500),(9,6,2,1,30000),(10,7,3,1,3000),(11,7,7,3,120),(12,8,4,1,12000),
       (13,8,5,1,8000),(14,9,6,2,1500),(15,10,1,1,55000),(16,10,8,10,20),(17,11,3,3,3000),
       (18,12,5,1,8000),(19,13,2,2,30000),(20,13,7,5,120);`),
      q(`
      INSERT INTO customers VALUES
       (1,'Ravi Teja','ravi@mail.com','Chennai','2025-10-10'),(2,'Sana Mirza','sana@mail.com','Hyderabad','2025-12-01'),
       (3,'Tina Paul','TINA@mail.com','Chennai','2026-01-15'),(4,'Umesh Rao','umesh@mail.com','Hyderabad','2026-02-02'),
       (5,'Vimal Dev','  tina@mail.com','Pune','2026-02-18'),(6,'Wendy Fox','wendy@mail.com','Pune','2026-03-10'),
       (7,'Zoya Khan','zoya@mail.com','Chennai','2026-03-21');
      INSERT INTO products VALUES
       (1,'Laptop','Electronics',55000),(2,'Phone','Electronics',30000),(3,'Headphones','Electronics',3000),
       (4,'Desk','Furniture',12000),(5,'Chair','Furniture',8000),(6,'Lamp','Furniture',1500),
       (7,'Notebook','Stationery',120),(8,'Pen','Stationery',20),(9,'Backpack','Accessories',2500);
      INSERT INTO orders VALUES
       (1,1,'2025-12-20','completed'),(2,1,'2026-01-03','completed'),(3,2,'2026-01-18','completed'),
       (4,2,'2026-02-02','pending'),(5,3,'2026-02-14','completed'),(6,3,'2026-02-14','cancelled'),
       (7,4,'2026-03-01','completed'),(8,4,'2026-03-04','completed'),(9,5,'2026-03-12','completed'),
       (10,1,'2026-03-14','completed'),(11,6,'2026-03-25','completed'),(12,2,'2026-03-29','completed'),
       (13,3,'2026-03-31','pending'),(14,6,'2026-03-30','cancelled');
      INSERT INTO order_items VALUES
       (1,1,1,1,55000),(2,2,3,1,3000),(3,2,7,4,120),(4,3,2,1,30000),(5,4,5,2,8000),(6,5,9,1,2500),
       (7,5,7,1,120),(8,6,4,1,12000),(9,7,2,1,30000),(10,7,3,2,3000),(11,8,5,1,8000),(12,8,4,1,12000),
       (13,9,1,1,55000),(14,10,3,5,3000),(15,11,9,2,2500),(16,11,7,6,120),(17,12,2,3,30000),
       (18,13,4,1,12000),(19,14,5,1,8000);`),
    ],
  },

  activity: {
    schema: q(`
      CREATE TABLE user_activity (user_id INTEGER, activity_date TEXT);
      CREATE TABLE page_views (view_id INTEGER PRIMARY KEY, user_id INTEGER, viewed_at TEXT);`),
    seeds: [
      q(`
      INSERT INTO user_activity VALUES
       (1,'2026-03-01'),(1,'2026-03-02'),(1,'2026-03-02'),(1,'2026-03-03'),(1,'2026-03-05'),(1,'2026-03-06'),(1,'2026-03-09'),
       (2,'2026-03-02'),(2,'2026-03-03'),(2,'2026-03-04'),(2,'2026-03-05'),(2,'2026-03-06'),
       (3,'2026-03-10'),(3,'2026-03-12'),(3,'2026-03-14');
      INSERT INTO page_views VALUES
       (1,1,'2026-03-14 23:59:59'),(2,2,'2026-03-15 00:00:00'),(3,1,'2026-03-15 09:30:12'),(4,3,'2026-03-15 18:45:00'),
       (5,2,'2026-03-15 23:59:59'),(6,3,'2026-03-16 00:00:00'),(7,1,'2026-03-16 08:10:00'),(8,2,'2026-03-15 12:00:00');`),
      q(`
      INSERT INTO user_activity VALUES
       (1,'2026-03-01'),(1,'2026-03-02'),(1,'2026-03-04'),(1,'2026-03-05'),(1,'2026-03-06'),(1,'2026-03-07'),
       (2,'2026-03-15'),(2,'2026-03-16'),(2,'2026-03-17'),
       (4,'2026-03-20'),(4,'2026-03-20'),(4,'2026-03-22'),(4,'2026-03-23'),(4,'2026-03-24'),(4,'2026-03-25'),(4,'2026-03-27');
      INSERT INTO page_views VALUES
       (1,1,'2026-03-15 00:00:00'),(2,2,'2026-03-14 23:59:59'),(3,3,'2026-03-15 10:00:00'),(4,1,'2026-03-15 23:59:59'),
       (5,4,'2026-03-16 00:00:00'),(6,2,'2026-03-13 12:00:00'),(7,3,'2026-03-15 15:15:15');`),
    ],
  },

  bank: {
    schema: q(`
      CREATE TABLE accounts (account_id INTEGER PRIMARY KEY, owner TEXT NOT NULL, balance INTEGER NOT NULL CHECK (balance >= 0));`),
    seeds: [
      q(`INSERT INTO accounts VALUES (1,'Asha',1000),(2,'Ben',500),(3,'Chen',250);`),
      q(`INSERT INTO accounts VALUES (1,'Dina',2000),(2,'Eli',100),(3,'Fay',0);`),
    ],
  },

  flat: {
    schema: q(`CREATE TABLE orders_flat (order_id INTEGER, customer_name TEXT, customer_city TEXT, product_name TEXT, quantity INTEGER);`),
    seeds: [
      q(`INSERT INTO orders_flat VALUES
       (1,'Anil','Mumbai','Laptop',1),(1,'Anil','Mumbai','Mouse',2),(2,'Bela','Pune','Desk',1),
       (3,'Anil','Mumbai','Pen',10),(4,'Chirag','Delhi','Chair',2),(5,'Bela','Pune','Lamp',1);`),
      q(`INSERT INTO orders_flat VALUES
       (1,'Ravi','Chennai','Phone',1),(2,'Ravi','Chennai','Case',1),(3,'Sana','Hyderabad','Desk',2),
       (4,'Tina','Chennai','Pen',5),(5,'Sana','Hyderabad','Chair',1),(6,'Tina','Chennai','Lamp',3),(7,'Umesh','Pune','Desk',1);`),
    ],
  },

  staging: {
    schema: q(`
      CREATE TABLE customers_ref (customer_id INTEGER PRIMARY KEY, customer_name TEXT);
      CREATE TABLE raw_orders (order_id INTEGER, customer_id INTEGER, amount INTEGER);`),
    seeds: [
      q(`INSERT INTO customers_ref VALUES (1,'Anil'),(2,'Bela'),(3,'Chirag');
         INSERT INTO raw_orders VALUES (101,1,500),(102,2,300),(103,NULL,150),(104,9,700),(105,3,NULL),(102,2,300),(106,1,80);`),
      q(`INSERT INTO customers_ref VALUES (1,'Ravi'),(2,'Sana');
         INSERT INTO raw_orders VALUES (1,1,10),(2,2,20),(3,2,30),(3,2,30),(3,2,30),(4,8,40),(5,NULL,50),(6,NULL,60),(7,1,NULL);`),
    ],
  },

  profiles: {
    schema: q(`CREATE TABLE profiles (user_id INTEGER PRIMARY KEY, profile TEXT);`),
    seeds: [
      q(`INSERT INTO profiles VALUES
       (1,'{"name":"Asha","city":"Pune","tags":["a","b"]}'),(2,'{"name":"Ben","city":"Mumbai"}'),
       (3,'{"name":"Chen","city":"Pune"}'),(4,'{"name":"Dia"}'),(5,'{"name":"Eli","city":"Delhi"}'),(6,'{"name":"Fay","city":"Pune"}');`),
      q(`INSERT INTO profiles VALUES
       (1,'{"name":"Gita","city":"Chennai"}'),(2,'{"name":"Hari","city":"Chennai"}'),(3,'{"name":"Ira"}'),
       (4,'{"name":"Jai","city":"Kochi"}'),(5,'{"name":"Kia","city":"Chennai"}');`),
    ],
  },
};

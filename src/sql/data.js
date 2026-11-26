// 60-day SQL roadmap content. Days and stations follow the "60-Day SQL Roadmap" PDF.
// Practice problems live in problems.js and are attached to days with `probs` (ids).
import { SQL_PROBLEMS } from "./problems.js";

const D = (d, t, study, ex, del, probs = []) => ({ d, t, study, ex, del, probs });

export const DAYS = [
  D(1, "SQL foundations & querying", "Relational databases, tables, rows, columns, data types, NULL, SELECT, aliases", "Create a small Employees table. Retrieve employee_name and salary; rename salary as monthly_salary.", "Write 8 SELECT queries and explain the result columns.", [1]),
  D(2, "Filtering & sorting", "WHERE, comparison operators, AND/OR/NOT, IN, BETWEEN, LIKE, ORDER BY, LIMIT", "Find employees with salary BETWEEN 30000 AND 60000; sort highest salary first.", "Solve 10 filtering questions.", [2]),
  D(3, "Distinct values & expressions", "DISTINCT, arithmetic expressions, CASE basics, COALESCE, NULLIF", "Show each distinct department. Use CASE to label salary as Low/Medium/High.", "Write 8 queries using expressions and NULL handling.", [3]),
  D(4, "Aggregate functions", "COUNT, SUM, AVG, MIN, MAX; aggregate behaviour with NULL", "Count employees per table; calculate average salary and highest salary.", "Solve 10 aggregation questions.", [4]),
  D(5, "GROUP BY & HAVING", "Grouping, multiple grouping columns, HAVING vs WHERE", "Find departments with more than 5 employees and average salary above 45000.", "Solve 10 group-by questions; state why HAVING is needed.", [5]),
  D(6, "String & numeric functions", "UPPER, LOWER, LENGTH, TRIM, CONCAT, SUBSTRING, ROUND, CEIL, FLOOR", "Normalise names with TRIM/UPPER; round average salary to 2 decimals.", "Create 10 transformation queries.", [6]),
  D(7, "Date & time functions", "DATE, EXTRACT, date arithmetic, intervals, current date/time", "Find orders placed in the last 30 days; group sales by month.", "Write 8 date queries using your SQL dialect.", [7, 8]),
  D(8, "Station review 1", "SELECT, filters, expressions, aggregates, grouping, string/date functions", "Mini task: create a monthly department salary summary with filters and sorting.", "Timed set: 15 mixed questions; revise every mistake.", [9]),

  D(9, "Joins foundations", "Primary/foreign keys, INNER JOIN, table aliases, join conditions", "Join Orders to Customers to display order_id, customer_name and order_date.", "Solve 8 INNER JOIN questions.", [10]),
  D(10, "LEFT / RIGHT / FULL joins", "LEFT JOIN, RIGHT JOIN, FULL OUTER JOIN; unmatched rows", "List all customers, including customers who have never placed an order.", "Solve 10 outer-join questions.", [11]),
  D(11, "Self joins", "Joining a table to itself; manager-employee relationships", "Use Employees(employee_id, name, manager_id) to show each employee and manager.", "Write 6 self-join queries.", [12]),
  D(12, "Cross joins & join pitfalls", "CROSS JOIN, many-to-many joins, duplicate rows, join cardinality", "Join Orders and OrderItems; explain why order rows repeat for multiple items.", "Diagnose 5 incorrect join queries.", [13]),
  D(13, "Set operators", "UNION, UNION ALL, INTERSECT, EXCEPT/MINUS; column compatibility", "Combine current and archived customer lists; compare UNION with UNION ALL.", "Solve 8 set-operator questions.", [14]),
  D(14, "Subqueries", "Scalar, multi-row, correlated subqueries; IN, EXISTS, NOT EXISTS", "Find employees earning more than the company average using a subquery.", "Solve 10 subquery questions.", [15, 16, 17]),
  D(15, "Station review 2", "All joins, set operators and subqueries", "Build a customer-order report including customers with zero orders and order totals.", "Timed set: 15 questions; draw join relationships before coding.", [18]),
  D(16, "CTEs", "WITH clause, multiple CTEs, readable query decomposition", "Create a CTE for monthly sales, then select the top sales month.", "Rewrite 5 nested queries using CTEs.", [19]),

  D(17, "Recursive CTEs", "Anchor member, recursive member, hierarchy traversal", "Represent an employee reporting hierarchy or category tree.", "Trace a recursive CTE row by row; implement one hierarchy query.", [20]),
  D(18, "Window functions foundations", "OVER, PARTITION BY, ORDER BY; window vs GROUP BY", "Show each employee salary alongside the department average without collapsing rows.", "Solve 8 window-function questions.", [21]),
  D(19, "Ranking functions", "ROW_NUMBER, RANK, DENSE_RANK, NTILE", "Rank employees by salary within each department; handle salary ties.", "Solve 8 ranking questions.", [22]),
  D(20, "Offset & value functions", "LAG, LEAD, FIRST_VALUE, LAST_VALUE; frame awareness", "Compare each month's revenue with the previous month using LAG.", "Solve 8 comparison/trend questions.", [23]),
  D(21, "Window frames", "ROWS/RANGE, running totals, moving averages", "Calculate cumulative sales and a 3-month moving average.", "Write 6 frame-based queries.", [24, 25]),
  D(22, "Conditional aggregation", "SUM(CASE WHEN...), COUNT(CASE...), pivot-style summaries", "Count completed, pending and cancelled orders per customer.", "Solve 8 conditional aggregation tasks.", [26]),
  D(23, "Station review 3", "CTEs, recursive CTEs, ranking, offsets, frames, conditional aggregation", "Produce a ranked monthly sales report with running totals and previous-month change.", "Timed set: 18 mixed questions; explain each window definition.", [27]),
  D(24, "Indexes & query execution", "Indexes, selectivity, composite indexes, EXPLAIN/EXPLAIN ANALYZE", "Inspect a query filtering by customer_id and order_date; propose an index and verify the plan.", "Explain scans, seeks, joins and sort operations.", [28]),

  D(25, "Query optimisation", "SARGability, avoiding functions on filtered columns, selecting columns, join order", "Rewrite WHERE DATE(order_date)=... as a range predicate where supported.", "Optimise 5 slow or unnecessarily complex queries.", [29]),
  D(26, "Normalisation", "1NF, 2NF, 3NF, functional dependencies, anomalies", "Split a repeated customer/address/order spreadsheet into related tables.", "Normalise one sample dataset to 3NF.", [30]),
  D(27, "Keys & constraints", "Primary, foreign, unique, check, NOT NULL, defaults", "Design Customers, Products and Orders with appropriate constraints.", "Write CREATE TABLE statements with constraints.", [31]),
  D(28, "DDL & DML", "CREATE, ALTER, DROP, INSERT, UPDATE, DELETE, TRUNCATE", "Add a column, insert sample rows, update one record and delete safely with a WHERE clause.", "Practise 12 schema/data modification statements.", [32]),
  D(29, "Transactions", "ACID, COMMIT, ROLLBACK, SAVEPOINT, isolation-level overview", "Transfer funds between two accounts in a transaction; rollback if a step fails.", "Explain dirty reads, non-repeatable reads and phantom reads.", [33, 34]),
  D(30, "Views & database objects", "Views, materialized views, stored procedures/functions overview, triggers", "Create a view for active customers and query it.", "Create one view; explain when a view is not a performance fix.", [35]),
  D(31, "Station review 4", "Schema design, constraints, DDL/DML, transactions, views, indexes", "Design a mini order database and write queries for its common reports.", "Timed set: 15 SQL tasks plus a schema-design explanation.", [36]),
  D(32, "Top-N & second-highest patterns", "Top N per group, second-highest distinct value, ties", "Find the second-highest distinct salary; find top 3 products per category.", "Solve 6 interview-style ranking problems.", [37, 38]),

  D(33, "Duplicates & data quality", "Detect duplicates, keep one row, NULL checks, invalid values", "Find duplicate emails; use ROW_NUMBER to identify extra records.", "Write safe detection queries before any deletion.", [39, 40]),
  D(34, "Gaps & islands", "Consecutive dates/values, grouping sequences", "Find consecutive days with activity for each user.", "Solve 3 gaps-and-islands variations.", [41]),
  D(35, "Running and moving metrics", "Running totals, rolling averages, period-over-period growth", "Calculate daily cumulative revenue and month-over-month percentage change.", "Build 5 analytical queries.", [42, 43]),
  D(36, "Conditional business questions", "CASE, conditional aggregation, cohort-like breakdowns", "Calculate conversion rate by channel using visits and purchases.", "Translate 5 business questions into SQL.", [44]),
  D(37, "Pagination", "LIMIT/OFFSET, keyset pagination, stable ordering", "Fetch the next page of orders using an indexed id cursor.", "Compare offset and keyset pagination.", [45]),
  D(38, "Anti-joins & existence", "NOT EXISTS, LEFT JOIN ... IS NULL, semi-join patterns", "Find customers who have never ordered and products never sold.", "Solve 6 anti-join questions.", [46, 47]),
  D(39, "Date analytics", "Calendar tables, date ranges, week/month grouping, time zones", "Report weekly orders and monthly revenue; avoid off-by-one date boundaries.", "Write 6 reporting queries.", [48, 49]),
  D(40, "JSON & semi-structured data", "JSON columns/functions where supported; extracting attributes", "Extract a city field from a JSON customer profile (syntax depends on database).", "Try 4 JSON queries in your chosen database.", [50]),

  D(41, "Station review 5", "Interview patterns: top-N, duplicates, gaps, metrics, anti-joins, dates", "Case study: e-commerce sales analysis from raw orders to monthly KPI report.", "Timed set: 20 questions; note the pattern used for each.", [51]),
  D(42, "Build a schema", "ER modelling, entities, relationships, cardinality, bridge tables", "Design a library or e-commerce schema with 6–8 tables.", "Draw an ER diagram and implement tables.", [52]),
  D(43, "Load & validate data", "INSERT, bulk load/import, row counts, referential integrity, null profiling", "Load sample CSV data and compare source row counts with target counts.", "Create a validation checklist and run it.", [53]),
  D(44, "Reporting queries", "Joins, CTEs, aggregates, date dimensions, KPI definitions", "Build revenue, order count, average order value and repeat-customer queries.", "Produce 5 business-ready reporting queries.", [54]),
  D(45, "Advanced window case study", "Multiple windows, partitioning, ranking, running totals", "Rank customers by lifetime spend and show each customer's share of total revenue.", "Complete one end-to-end analytical SQL task.", [55]),
  D(46, "Performance case study", "Read execution plans, index choices, query rewrite, measured comparison", "Capture a baseline plan, change one thing, compare runtime and plan.", "Document before/after evidence; avoid guessing that an index helps.", [56]),
  D(47, "Stored procedure / function practice", "Parameters, return values, error handling; dialect differences", "Write a parameterised procedure/function for a monthly sales summary if supported.", "Explain the difference between procedure, function and query.", [57]),
  D(48, "Security & permissions", "Users, roles, GRANT, REVOKE, least privilege, SQL injection awareness", "Grant read-only access to a reporting role; use parameters rather than string concatenation.", "Explain least privilege and parameterised queries.", [58]),

  D(49, "SQL dialect comparison", "PostgreSQL/MySQL/SQL Server syntax differences; date, limit, identity", "Rewrite a pagination and date query in your selected dialect.", "Create a one-page dialect cheat sheet.", [59]),
  D(50, "Mock interview 1", "Fundamentals, joins, aggregates, subqueries", "Solve 3 easy + 2 medium questions in 45 minutes and explain aloud.", "Review correctness, edge cases and query clarity.", [60, 61, 66]),
  D(51, "Mock interview 2", "CTEs, window functions, ranking, analytical queries", "Solve 2 medium + 1 hard question in 45 minutes.", "Re-solve every missed problem without looking at the solution.", [62, 63, 67]),
  D(52, "Mock interview 3", "Data modelling, transactions, indexing, optimisation", "Design a schema, write 3 queries and explain one execution plan.", "Practise communicating trade-offs clearly.", [28, 31]),
  D(53, "Final revision & portfolio", "Review notes, mistake log, reusable query patterns, project presentation", "Present an SQL project: schema, sample data, 8 analytical questions and optimised queries.", "Finish with a timed mixed test and start applying."),
  D(54, "SQL mock interview 1", "Core SELECT, filtering, aggregates, joins and subqueries", "Solve 5 questions: filtering, grouped totals, customers without orders, second-highest salary and duplicate emails.", "45-minute timed mock; explain assumptions and validate edge cases.", [2, 5, 46, 37, 39]),
  D(55, "SQL mock interview 2", "CTEs, window functions, ranking, running totals and date analytics", "Solve top 3 products per category, month-over-month revenue and each customer's latest order.", "45-minute timed mock; rewrite one solution using a different valid approach.", [38, 42, 62, 68]),
  D(56, "SQL mock interview 3", "Data modelling, constraints, transactions, indexes and optimisation", "Design a small order database, write reporting queries and interpret one execution plan.", "Explain design decisions and performance trade-offs aloud.", [28, 31, 35]),
  D(57, "Business case study", "Translate requirements into tables, joins, metrics and validation rules", "Analyse an online store: revenue, average order value, repeat customers and best-selling products.", "Submit a short report with SQL queries and result checks.", [64, 65, 51, 54]),
  D(58, "Advanced problem revision", "Revisit weak areas from the mistake log; focus on window frames, NULLs and duplicates", "Re-solve 8 previously missed problems without viewing solutions.", "For each miss, write the underlying pattern and the corrected query."),
  D(59, "Portfolio project polish", "Schema diagram, data loading, analytical queries, README and reproducible setup", "Prepare a compact SQL project with sample schema, data, 8 business questions and query outputs.", "Be ready to walk through the project in 5–7 minutes."),
  D(60, "Final lap", "Full revision, interview communication and application readiness", "Complete a 60-minute mixed SQL assessment, then review every wrong answer.", "Update your SQL cheat sheet and start applying; continue daily practice.", [69]),
];

export const SQL_STATIONS = [
  { name: "Foundations", short: "Basics", days: [1, 8],
    key: "A query is read in this order: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY. Think in that order, not the order you type it." },
  { name: "Joins & subqueries", short: "Joins", days: [9, 16],
    key: "Before you join, say what ONE row of each table means. Most wrong answers are a join that quietly repeats or drops rows." },
  { name: "CTEs & windows", short: "Windows", days: [17, 24],
    key: "A window function adds a column without collapsing rows. PARTITION BY picks the group, ORDER BY the sequence, the frame the range." },
  { name: "Database engineering", short: "Design", days: [25, 32],
    key: "Indexes make reads faster and writes slower. Constraints and transactions keep the data correct when something goes wrong." },
  { name: "Interview patterns", short: "Patterns", days: [33, 40],
    key: "Interview SQL is a small set of patterns: top-N, duplicates, gaps and islands, running totals, anti-joins. Name the pattern first." },
  { name: "Practical SQL", short: "Practical", days: [41, 48],
    key: "Real work: design the tables, load and validate the data, then report. Check row counts and NULLs before you trust a number." },
  { name: "Advanced application", short: "Advanced", days: [49, 56],
    key: "Measure, don't guess. Read the plan, change one thing, measure again. Know how your dialect differs from the others." },
  { name: "Mock week", short: "Mocks", days: [57, 60],
    key: "Practise the interview itself: restate the question, clarify, build, validate, and explain out loud." },
].map((s) => {
  const days = DAYS.filter((d) => d.d >= s.days[0] && d.d <= s.days[1]);
  const seen = new Set();
  return { ...s, days_: days, probIds: days.flatMap((d) => d.probs).filter((id) => !seen.has(id) && seen.add(id)) };
});

// a problem belongs to the first station that lists it
{
  const seen = new Set();
  for (const s of SQL_STATIONS) { s.probIds = s.probIds.filter((id) => !seen.has(id) && seen.add(id)); }
}

export const SQL_ALL = SQL_STATIONS.flatMap((s) => s.probIds); // problem ids in roadmap order
export const SQL_TOTAL = SQL_ALL.length;
export const sqlDiffCount = (diff) => SQL_PROBLEMS.filter((p) => p.diff === diff).length;

export const SQL_ROUTINE = [
  ["0:00", "15 min", "Recall", "Re-solve one query from the previous day without notes."],
  ["0:15", "30 min", "Learn", "Study the day's SQL concept and write down the syntax in your own words."],
  ["0:45", "60 min", "Core practice", "Solve 2–3 focused SQL problems. Trace joins, groups and window partitions."],
  ["1:45", "30 min", "Apply", "Use the concept on a small realistic dataset or combine it with an earlier topic."],
  ["2:15", "15 min", "Mistake log", "Record the pattern, the bug, the fix and one edge case."],
];

export const SQL_STEPS = [
  ["1. Understand", "Output, row granularity, filters, edge cases."],
  ["2. Identify tables", "Tables, keys, which rows must be kept."],
  ["3. Build the query", "FROM/JOIN, WHERE, GROUP BY, SELECT, ORDER BY."],
  ["4. Validate", "Duplicates, NULLs, ties, empty results, dates."],
  ["5. Explain", "Approach, performance, alternatives."],
];

export const SQL_INFO = [
  { what: "A relational database stores data in tables of rows and columns. SQL is the language you use to ask questions of those tables: SELECT picks columns, WHERE keeps rows, GROUP BY collapses rows into groups and aggregates (COUNT, SUM, AVG) summarise each group.",
    use: "Answer almost any business question about stored data: how many, how much, who, when. Every analyst, backend engineer and data engineer uses these few clauses daily.",
    real: "A spreadsheet that can never get out of order. WHERE is a filter, GROUP BY is a pivot table, ORDER BY is a sort, and the answer is always one command.",
    industry: "Dashboards in Tableau and Power BI, e-commerce sales reports, bank statements, and the backend of nearly every web app all run SELECT queries on PostgreSQL, MySQL or SQL Server.",
    cap: "Rows flow through the query: FROM → WHERE (rows dropped) → GROUP BY (collapsed) → HAVING → SELECT." },
  { what: "A join glues two tables together on a matching key. INNER JOIN keeps only matches. LEFT JOIN keeps every left row and fills NULL where nothing matches. A subquery is a query inside a query, and set operators (UNION, EXCEPT) combine whole result sets.",
    use: "Data is split across tables on purpose, so you join to put it back together: orders with customers, employees with managers. Anti-joins find what is missing.",
    real: "A school register and a list of exam marks. Joining them on student id shows each name next to a mark. A LEFT JOIN also shows students who skipped the exam.",
    industry: "Order and customer reports, fraud checks that match transactions to accounts, org charts (self joins), and every ORM-generated query behind a typical web app.",
    cap: "INNER JOIN keeps matches only. LEFT JOIN also keeps the unmatched left row (pink), with NULL on the right." },
  { what: "A CTE (WITH clause) names a sub-result so a query reads top to bottom. A window function (OVER) calculates across related rows without collapsing them, so you keep every row and gain a rank, a running total, or the previous row's value.",
    use: "Rankings (top per group), running totals, moving averages, month-over-month change, and anything that needs 'compared with the rows around it'.",
    real: "A leaderboard that shows each player's score and their rank at the same time. Or a bank statement with a running balance column next to each transaction.",
    industry: "Revenue dashboards with cumulative totals, churn and retention analysis, leaderboards, session analytics, and finance reports built on LAG, RANK and running sums.",
    cap: "A window slides down the rows: each output row sees the current row and the rows before it (running sum)." },
  { what: "An index is a sorted lookup structure (usually a B-tree) the database keeps beside a table. Constraints (PRIMARY KEY, FOREIGN KEY, CHECK, NOT NULL) enforce rules. A transaction groups changes so they all happen or none do (ACID).",
    use: "Indexes turn a scan of millions of rows into a few steps. Constraints stop bad data at the door. Transactions keep money transfers and stock counts correct even if the server crashes mid-way.",
    real: "A book's index lets you jump to the page instead of reading every page. A transaction is a bank transfer: the money leaves one account and arrives in the other, or the whole thing is cancelled.",
    industry: "Every production database: payments, bookings and inventory rely on transactions. DBAs add composite indexes and read EXPLAIN plans to fix slow queries.",
    cap: "Without an index the database scans every row. With one it walks a tree: root → branch → leaf → the row." },
  { what: "Interview SQL is a handful of repeating patterns: top-N per group, second-highest, finding and removing duplicates, gaps and islands (streaks), running and period-over-period metrics, and anti-joins (rows with no match).",
    use: "Recognise the pattern in the first minute, and the query nearly writes itself. These patterns also cover most real analytics requests.",
    real: "'Who are my best customers in each city?', 'which users logged in 3 days in a row?', 'which products never sold?'. Each question has a standard shape.",
    industry: "Retention and streak analysis at app companies, duplicate-customer clean-ups in CRMs, leaderboard and ranking features, and data-quality checks in every data pipeline.",
    cap: "Gaps and islands: date minus row number is constant inside a streak, so equal values mean the same streak." },
  { what: "Practical SQL is the work around queries: modelling entities and relationships (ER diagrams), creating tables with keys, loading data, validating it (row counts, NULLs, orphans), and turning it into reports with clear KPI definitions.",
    use: "Build a trustworthy dataset first and the reports on top are easy. Validation catches bad loads before they reach a dashboard.",
    real: "Moving house: you list what you own (model), pack it into labelled boxes (tables), and count the boxes at the other end (validation).",
    industry: "Data warehouses and ETL pipelines, dbt tests, monthly KPI reports, and permissions (GRANT/REVOKE) so analysts see only what they should.",
    cap: "Tables link through foreign keys. After a load, row counts must match and no foreign key may point at nothing." },
  { what: "Advanced application means using what you know on real, slower data: reading execution plans, rewriting queries so indexes can be used (SARGable), choosing the right window frame, and knowing how PostgreSQL, MySQL and SQL Server differ.",
    use: "A query that is correct but takes minutes is still a bug. The plan shows where the time goes, and measuring before and after proves a change helped.",
    real: "A satnav route that lists every turn and how long each takes. If one road takes 80% of the trip, that is where you look for a shortcut.",
    industry: "EXPLAIN ANALYZE in PostgreSQL, the SQL Server execution plan viewer, slow-query logs in MySQL, and query tuning in any high-traffic product.",
    cap: "A query plan is a pipeline: scan → filter → join → aggregate → sort. Rows flow left to right; the heavy step shows up." },
  { what: "Mock week is practice for the interview itself: timed problems, explaining out loud, validating edge cases, and presenting one end-to-end SQL project in a few minutes.",
    use: "Knowing the answer is half of it; saying it clearly is the other half. A repeatable routine keeps you calm under a timer.",
    real: "A driving test. You already know how to drive; the test checks you can do it calmly while someone watches and asks why.",
    industry: "Data analyst, data engineer and backend interviews at product companies all follow this format: a business question, a schema, 20 to 45 minutes, and a follow-up on edge cases and performance.",
    cap: "The 5-step routine: understand → tables → build → validate → explain. Repeat on every question." },
];

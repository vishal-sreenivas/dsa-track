// Content for the mock-week panels (days 56-59).

export const STEPS5 = [
  ["Clarify", "Inputs, sizes, edge cases."],
  ["Brute force", "Say it and its Big-O."],
  ["Optimise", "Name the pattern."],
  ["Code", "Clean names, no rush."],
  ["Test", "Dry-run an edge case."],
];

// Day 58: six behavioural stories (Amazon Leadership Principles). Each one is written as STAR.
export const STAR_QUESTIONS = [
  { lp: "Customer Obsession", q: "Tell me about a time you went above and beyond for a customer or user.",
    tip: "Start from what the customer needed, not from what you built. Finish with their reaction or a number." },
  { lp: "Ownership", q: "Tell me about a time you took ownership of something that wasn't strictly your job.",
    tip: "Show that you acted without being asked and stayed with it until it was fixed." },
  { lp: "Dive Deep", q: "Describe a time you dug into the details or the data to find the real root cause of a problem.",
    tip: "Name the symptom, the wrong first guess, and the evidence that led you to the cause." },
  { lp: "Deliver Results", q: "Tell me about a time you delivered something important under a tight deadline despite obstacles.",
    tip: "Say what you cut or changed to hit the date, and what the measurable result was." },
  { lp: "Invent and Simplify", q: "Tell me about a time you simplified a process or built something new that made things better.",
    tip: "Describe the old pain, your simpler idea, and how you know it was better (time saved, errors fewer)." },
  { lp: "Have Backbone; Disagree and Commit", q: "Tell me about a time you disagreed with your manager or team. What did you do?",
    tip: "Show you argued with data and respect, and that you committed fully once the decision was made." },
];
export const STAR_FIELDS = [
  ["s", "Situation", "Where and when? Give just enough context."],
  ["t", "Task", "What was your responsibility or goal?"],
  ["a", "Action", "What did YOU do, step by step? Use \"I\", not \"we\"."],
  ["r", "Result", "What happened? Add a number if you can. What did you learn?"],
];

// Day 59: what the "friend interviewer" asks while you code.
export const INTERVIEW_QS = [
  ["Clarify", "Before you code: what are the inputs, their sizes and the edge cases?"],
  ["Brute force", "What is the simplest brute-force solution, and what is its time and space complexity?"],
  ["Optimise", "Which pattern or data structure makes it faster, and why does it work here?"],
  ["Walk-through", "Walk me through your approach on this example, step by step."],
  ["Explain a line", "Point at any loop or condition in your code: what does it do, and what must always be true there?"],
  ["Complexity", "What is the final time and space complexity? Where does each come from?"],
  ["Edge cases", "What input could break it: empty, one element, duplicates, negatives, very large values?"],
  ["Alternatives", "Is there another approach? What are the trade-offs between the two?"],
  ["Testing", "Dry-run your code on an edge case. What does each variable hold?"],
  ["Scale", "What would change if the input were a huge stream that doesn't fit in memory?"],
];

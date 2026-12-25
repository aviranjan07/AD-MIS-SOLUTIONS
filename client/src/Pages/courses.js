export const courses = [
  {
    id: "sheets",
    title: "Clean a sales sheet",
    tool: "Excel & Google Sheets",
    intro: "Turn a messy order export into a reliable regional total.",
    lessons: [
      [
        "Normalize names",
        "One customer can appear twice when names contain stray spaces. Keep the raw label in A2 and create a clean column with =TRIM(A2). TRIM removes leading and trailing ordinary spaces and reduces runs between words to one. Compare the distinct labels before and after cleaning.",
        "A2 contains “  North    Zone  ”. What text does TRIM return?",
        "North Zone",
        "Keep one space between words.",
      ],
      [
        "Calculate net sales",
        "Use a row per order. Put gross sales in B and discounts in C. In D2 enter =B2-C2 and fill down. Keep these values numeric and use formatting for currency. Flag discounts greater than gross instead of silently replacing them.",
        "Gross is 1250 and the discount is 175. Enter net sales as a number.",
        "1075",
        "Subtract the discount once.",
      ],
      [
        "Reconcile a region",
        'Use =SUMIF(E2:E4,"North",D2:D4) with cleaned region names in E. The criteria and sum ranges must align. Check that all regional totals together match the net sales column.',
        "North has 1075 and 425. South has 300. What should the North subtotal be?",
        "1500",
        "Only include rows matching North.",
      ],
    ],
  },
  {
    id: "reports",
    title: "Build an MIS scorecard",
    tool: "Power BI & reporting",
    intro:
      "Choose a reporting grain, calculate rates and validate comparisons.",
    lessons: [
      [
        "Choose the grain",
        "Define what each row represents before building a measure. An order can span multiple line items. Use DISTINCTCOUNT(Sales[OrderID]) for unique nonblank orders when IDs are complete. Investigate blanks separately.",
        "Order IDs are 31, 31, 32 and 33. How many unique orders are there?",
        "3",
        "Count 31 once.",
      ],
      [
        "Weight the rate",
        "Add a measure such as Margin % = DIVIDE(SUM(Sales[Profit]), SUM(Sales[Revenue])). Format it as a percentage. Combine the numerators and denominators first. An average of store percentages gives small stores too much weight.",
        "A store earns 20 on 100, another earns 30 on 400. Enter the combined percentage without the % sign.",
        "10",
        "Divide 50 by 500 and multiply by 100.",
      ],
      [
        "Explain variance",
        "Use a common date table for each period. Compare completed weeks with completed weeks. Percentage change is (current − previous) / previous. Report an unavailable comparison when the base is zero.",
        "Weekly sales rose from 800 to 1000. Enter the percentage increase without the % sign.",
        "25",
        "Use the original 800 as the denominator.",
      ],
    ],
  },
  {
    id: "automation",
    title: "Design a daily refresh",
    tool: "Google Apps Script",
    intro:
      "Reduce spreadsheet calls and avoid duplicate work when a run repeats.",
    lessons: [
      [
        "Read a batch",
        "Use sheet.getRange(2, 1, count, 4).getValues() once to read a block of rows below the header. Work with the resulting array in memory. Guard against an empty range when the last row is the header.",
        "There is one header and the last used row is 51. What value should count have?",
        "50",
        "Subtract the header row.",
      ],
      [
        "Make retries safe",
        "Choose a stable ID per source record. Read existing IDs into a Set. Skip IDs already seen and add each new ID to the set immediately. Use a lock around the read and write if runs can overlap.",
        "Existing IDs are A and B. Incoming IDs are B, C, C and D. How many rows should be appended?",
        "2",
        "C and D are the only new IDs.",
      ],
      [
        "Verify before scheduling",
        "Write a rectangular array with setValues. Its height and width must equal the target range. Log counts and the last successful refresh time. Run twice manually before adding one time-driven trigger.",
        "A 12-row output contains four fields per row. How many cells should the target range contain?",
        "48",
        "Multiply the two dimensions.",
      ],
    ],
  },
  {
    id: "react",
    title: "Create a React task list",
    tool: "Web development",
    intro: "Model UI state, render stable lists and derive a live count.",
    lessons: [
      [
        "Choose stable keys",
        "Render items with tasks.map(task => <li key={task.id}>{task.title}</li>). Each sibling needs a unique identity that survives sorting. A changing array position does not identify the same task after a reorder.",
        "For tasks with permanent IDs and editable titles, which field should supply the key? Enter id or title.",
        "id",
        "Choose the field that stays fixed when edited.",
      ],
      [
        "Update immutably",
        "To toggle one item, use setTasks(old => old.map(t => t.id === id ? {...t, done: !t.done} : t)). This creates a new array and a new object for the changed task. Other task objects can be reused.",
        "If one task changes in a list of five unique tasks, how many old task objects can be reused?",
        "4",
        "Only the toggled task needs a new object.",
      ],
      [
        "Derive a count",
        "Compute const open = tasks.filter(t => !t.done).length during rendering. Avoid maintaining a separate counter that could drift out of sync. Check the empty list and a list with all tasks complete.",
        "Seven tasks exist. Three are complete. One of the remaining tasks is completed. How many are open?",
        "3",
        "Subtract four complete tasks from seven.",
      ],
    ],
  },
];

// English guide of each dimension (translation of guide.ts GUIDE). Same keys, same array lengths.
// Control names follow the Claude desktop app / Claude Code docs checked in guide.ts (2026-11-27).
// Not confirmed in the docs (kept in the safest form): queued messages while Claude works (frecuencia),
// /compact in the desktop app (profundidad), pinning artifacts by asking Claude (artefactos), starting a cloud
// session by asking in chat (nube), «Scheduled» and «Run now» labels (automatizacion).
import type { Contenido } from '../tipos'

export const guiaEn: Contenido['guia'] = {
  adopcion: {
    measure: 'You use Claude on most of your working days.',
    how: [
      'Open the Claude app at the start of your day, next to your email.',
      'Pin the app to your taskbar so it is one click away.',
      'Connect your email and calendar so Claude is useful from the first message.',
      'Schedule a daily task: Claude works for you even when you do not open it.',
    ],
    examples: [
      'Check my email from today and tell me which after-sales customers are waiting for a reply.',
      'Every weekday at 8, leave me the list of today\'s unconfirmed service appointments.',
      'Read the sales to-do file I am attaching and build today\'s list.',
      'Check my calendar for today and tell me which customer meetings I have.',
    ],
  },
  frecuencia: {
    measure: 'You work with Claude in a steady back-and-forth: ask, review, adjust.',
    how: [
      'Reply in the same session while the topic is fresh.',
      'Send short, frequent messages instead of one giant one.',
      'If Claude asks you something or needs a permission, answer before switching tasks.',
      'Type your next message even while Claude is still working; it picks it up as soon as it can.',
    ],
    examples: [
      'Here is the first draft of the message to the customer. Make it shorter and warmer.',
      'Good. Now add the delivery date and remove the second paragraph.',
      'Almost. The correct amount is 385,000 MXN. Fix it and show me the final version.',
      'The North branch is missing from the table. Add it and re-total.',
    ],
  },
  jornada: {
    measure: 'You keep Claude in use throughout your workday and open one session per task.',
    how: [
      'Leave the app open from morning to close, not just for a while.',
      'Use "+ New" in the sidebar (Ctrl+N) to open one session per task.',
      'Give each session a name you will recognize later.',
      'When you pick a topic back up, return to its session from the sidebar.',
    ],
    examples: [
      'New session: weekly service appointment report for the Downtown branch. I am attaching the file.',
      'This session is only for the December used-car campaign.',
      'I am back from the meeting and still on collections. I am attaching my notes.',
      'Before I go: save to a file what is still pending in this session so I can pick it up tomorrow.',
    ],
  },
  profundidad: {
    measure: 'You take each topic all the way to done within the same session.',
    how: [
      'Stay in the same session until you have the result you will use.',
      'Ask for the final file right there: Excel, PDF or presentation.',
      'Resume the session from the sidebar instead of opening another one for the same topic.',
      'If the session is already very long, type /compact: Claude summarizes it and you carry on.',
    ],
    examples: [
      'Same report as before. Now add the North branch sheet.',
      'Turn it into a one-sheet Excel for the sales director.',
      'Picking up yesterday\'s work in this session: the after-sales figures are missing. I am attaching the file.',
      'Last step, right here: save the final PDF in the Reports folder.',
    ],
  },
  consumo: {
    measure: 'You give Claude big, real work: files, data and complete processes.',
    how: [
      'Attach the whole file with the + button instead of pasting a piece.',
      'Pick the working folder so Claude can read all its files.',
      'Attach several documents in the same message.',
      'For heavy work, choose a more capable model in the model selector.',
    ],
    examples: [
      'Read these 3 sales spreadsheets and tell me which branch sells the least and why.',
      'Match overdue accounts against November payments and list who still has not paid.',
      'Go through the 200 service surveys and group the complaints by cause.',
      'Using these 40 resumes, build a candidate table for sales advisor with their experience.',
    ],
  },
  variedad: {
    measure: 'You ask Claude to use different tools.',
    how: [
      'Ask it to read your files and folders instead of pasting the text.',
      'Ask it to search the web when you need current data.',
      'Ask for the result as a file (Excel, PDF, presentation) or as an artifact.',
      'Ask it to open a web page in the Browser panel and check it.',
    ],
    examples: [
      'Look in the Contracts folder for the ones expiring this month and give me the list in Excel.',
      'Search the web for the current list prices of 3 SUVs that compete with ours.',
      'Turn this report into a 5-slide presentation for Monday\'s meeting.',
      'Open our branch page and tell me which contact details are wrong.',
    ],
  },
  contexto: {
    measure: 'You hand Claude the exact file or data point instead of describing it.',
    how: [
      'Type @ and the file name to add it to the message.',
      'Drag the file into the message box or use the + button.',
      'Paste the screenshot of the error or of the report.',
      'Name the sheet, column or page where the data is.',
    ],
    examples: [
      'Use @Sales_November.xlsx, Branches sheet, columns D to F.',
      'I am pasting the screenshot of the error that appears when invoicing. What does it mean and how do I fix it?',
      'In @Overdue_Accounts.xlsx, review only customers more than 60 days overdue.',
      'Take the format from @Quote_Template.docx and fill it in with this customer\'s data.',
    ],
  },
  planificacion: {
    measure: 'You agree with Claude on what will be done before it builds something big.',
    how: [
      'Ask it to interview you and write the agreement down in a document.',
      'Say what the finished work looks like before you start.',
      'Choose "Plan" in the mode selector, under the message box, before any change.',
      'Review the plan, fix what is off and give your go-ahead.',
    ],
    examples: [
      'I want a collections dashboard but I am not clear on it. Interview me and then write the specification.',
      'Before touching anything, give me the plan in steps and wait for my go-ahead.',
      'It is done when the total matches the account statement. First tell me how you will do it.',
      'Write in a document what we are going to build, what is out of scope and how we will test it.',
    ],
  },
  skills: {
    measure: 'You use skills: saved recipes that Claude follows for familiar tasks.',
    how: [
      'Type / in the message box to see the available skills.',
      'Pick the skill and type your task after it.',
      'Ask Claude which skills it has for what you need.',
      'Ask Claude to turn a process you repeat into a skill.',
    ],
    examples: [
      'Which skills do you have available for working with Excel and PDF?',
      'Use the Excel skill to build the sales pivot table by advisor.',
      'Use the PDF skill to merge these 6 invoices into a single file.',
      'Save as a skill the steps we followed for the weekly after-sales report.',
    ],
  },
  conectores: {
    measure: 'You use connected apps via MCP in your day-to-day work.',
    how: [
      'Click the + button next to the message box and choose Connectors.',
      'Connect first what you use every day: email, calendar and Drive.',
      'Ask for the data straight from the app instead of copying and pasting it.',
      'Review your connected apps in Customize > Connectors.',
    ],
    examples: [
      'Check my email from today and list the customers waiting for a sales reply.',
      'Find the October overdue accounts report in Drive and compare it with November\'s.',
      'Check my calendar for tomorrow and prepare a one-page brief for each customer appointment.',
      'Find the current warranty policy in Drive and summarize it for the service team.',
    ],
  },
  conduccion: {
    measure: 'You stop Claude and correct course when you see it drifting.',
    how: [
      'Watch Claude\'s first minute of work.',
      'Press Esc or the stop button as soon as it drifts.',
      'Type the correction and press Enter; Claude picks it up without losing what it has done.',
      'If you have already corrected the same thing twice, start a new conversation with a better message.',
    ],
    examples: [
      'Stop. I only want the Guadalajara branches, not the whole group.',
      'Wait: that file is from 2025. Use the November 2026 one.',
      'Do not change the format. Only fix the figures in the Down Payment column.',
      'Stop. The report is for the director, not the customer. Change the tone.',
    ],
  },
  escritorio: {
    measure: 'You do your work in the Claude desktop app.',
    how: [
      'Open the desktop app instead of the browser.',
      'Work in the Code tab with your files folder selected.',
      'Open the Files and Browser panels to see the result without leaving the app.',
      'Use the + button to attach files from your computer.',
    ],
    examples: [
      'Work in my After_Sales_Reports folder and tell me which files are from this month.',
      'Save the result as Excel in the same folder, with today\'s date in the name.',
      'Review all the PDFs in this folder and tell me which ones are unsigned.',
      'Sort the files in this folder by branch and tell me how they ended up.',
    ],
  },
  movil: {
    measure: 'You run sessions from your phone or the web with Remote Control; only its trace shows on this computer.',
    how: [
      'Type /remote-control in the session you want to follow away from your desktop.',
      'Open the Claude app on your phone and tap Code to see that session.',
      'Or go to claude.ai/code from any browser.',
      'To keep it always on, turn on "Connect new sessions to Remote Control" in Settings > Claude Code.',
    ],
    examples: [
      '/remote-control',
      'Writing from my phone: is the overdue accounts match done yet? Give me the total by branch.',
      'I am sending a photo of the service appointment board. Turn it into today\'s table.',
      'I am out on the sales floor. Keep going with the report and let me know here when it is done.',
    ],
  },
  artefactos: {
    measure: 'You publish dashboards, pages and small apps as artifacts on claude.ai.',
    how: [
      'Ask for the result "as an artifact" when it is easier to see than to read.',
      'Share it with the page\'s Share button instead of sending screenshots.',
      'Ask Claude to update it: the link stays the same.',
      'Find your artifacts with /artifacts and ask Claude to pin the ones you check often.',
    ],
    examples: [
      'Make an artifact with the overdue accounts dashboard by branch.',
      'Publish as an artifact the side-by-side comparison of 3 financing plans.',
      'Update the sales artifact with today\'s figures and pin it.',
      'Add a button to the artifact to download the table as CSV.',
    ],
  },
  nube: {
    measure: 'You send cloud sessions, routines and scheduled tasks from this computer. Work done elsewhere does not show.',
    how: [
      'Choose "Cloud" in the environment selector, under the message box.',
      'Type /schedule to create a scheduled task that runs in the cloud.',
      'Move a session to the cloud with "Open in" > "Cloud" before you shut down your computer.',
      'Check progress at claude.ai/code or in the app on your phone.',
    ],
    examples: [
      '/schedule every Monday at 8, review overdue accounts and leave the summary by branch.',
      '/schedule on the 1st of each month, compare this month\'s commissions against last month\'s.',
      'Run this in the cloud: go through the 200 service surveys and group the complaints by cause.',
      'Move this session to the cloud and finish the report even if I shut down my computer.',
    ],
  },
  delegacion: {
    measure: 'You ask Claude to split the work across agents that move at the same time.',
    how: [
      'Ask for one agent per branch, per brand or per file.',
      'Ask each agent to return a short summary.',
      'Ask for a reviewer agent that has not seen how the work was done.',
      'Use it for independent work; it costs more and does not give a better answer on its own.',
    ],
    examples: [
      'Launch one agent per branch to review its overdue accounts and pull everything into one table.',
      'Use agents in parallel: one for each of these 8 contracts. Summarize the risks of each.',
      'Ask another agent to review this report without seeing how we built it and list the errors.',
      'Split it across agents: one analyzes sales, one after-sales, one collections. Give me a summary from each.',
    ],
  },
  automatizacion: {
    measure: 'You have tasks that Claude runs on its own, without you asking each time.',
    how: [
      'Ask for it in chat: "every Monday at 9, do...".',
      'Or open Scheduled in the sidebar and create a new task.',
      'Write in the task how to tell it came out right and where it leaves the result.',
      'Run it the first time with "Run now" and check the result.',
    ],
    examples: [
      'Every Monday at 8, review overdue accounts and leave me the summary by branch.',
      'Every day at 9, list today\'s service appointments that are not confirmed.',
      'Every Friday at 4 pm, update the weekly sales artifact against the target.',
      'On the 1st of each month, compare this month\'s commissions against last month\'s and flag differences.',
    ],
  },
  comandos: {
    measure: 'You start your repeated work with saved commands that you call with /.',
    how: [
      'Type / to see your commands and skills.',
      'Ask Claude to save as a skill the instructions you repeat.',
      'Give it a short name you will remember.',
      'Use it every time instead of retyping the instructions.',
    ],
    examples: [
      '/weekly-report North branch',
      'Save these instructions as a skill named /lead-followup.',
      '/quote customer Juan Pérez, mid-trim SUV, 20% down payment',
      '/collections-close week 47',
    ],
  },
  construccion: {
    measure: 'You teach Claude your way of working with rules and skills that you write.',
    how: [
      'Ask Claude to save a rule when you correct it on the same thing twice.',
      'Write only what Claude cannot know on its own.',
      'Save your team processes as skills.',
      'Keep your instructions short and delete what no longer applies.',
    ],
    examples: [
      'Add to my instructions: figures always in MXN with a thousands separator.',
      'Save this rule: emails to customers use formal address and no jargon.',
      'Create a skill with the steps of the monthly collections close we just did.',
      'Review my instructions and tell me which ones are no longer needed.',
    ],
  },
  memoria: {
    measure: 'You save in Claude\'s memory the facts, preferences and decisions you do not want to repeat.',
    how: [
      'Say "remember that..." when you give a fact that will be useful again.',
      'Save each decision with its date and its reason.',
      'Type /memory to see and fix what Claude has saved.',
      'Delete what no longer applies: stale memory causes errors.',
    ],
    examples: [
      'Remember that the sales director wants reports on a single page.',
      'Save to memory: the collections cutoff is every Friday at 4 pm.',
      'Save this decision: from December 2026 the minimum down payment on used cars is 15%.',
      'Show me what you have in memory about after-sales and delete what no longer applies.',
    ],
  },
  objetivo: {
    measure: 'You say what you want to achieve, what for and who will use it.',
    how: [
      'Start with the result you need.',
      'Say which decision or which person it is for.',
      'Say what format you will use it in.',
      'If you want the full version, say so: Claude tends to do the minimum.',
    ],
    examples: [
      'I need a one-page summary for the sales director, who decides the monthly bonus.',
      'I want a WhatsApp message to win back customers who missed their service appointment.',
      'Build the comparison of 3 financing plans so the customer can choose today.',
      'I need the list of open vacancies to present tomorrow at the managers\' meeting.',
    ],
  },
  contexto_negocio: {
    measure: 'You give Claude the context it cannot guess.',
    how: [
      'Tell it the decisions and rules that only exist on your team.',
      'Say the constraints: budget, dates and policies.',
      'Say what you already tried and why it did not work.',
      'Say where the data comes from and which source wins.',
    ],
    examples: [
      'We already tried a 5% discount and it did not work: the competition gave 8%.',
      'Our rule: no used car leaves without a 120-point inspection. Take that into account.',
      'The campaign budget is 80,000 MXN and it must go out before the 15th.',
      'If the data does not match, send the collections system report, not the Excel.',
    ],
  },
  criterios: {
    measure: 'You define what finished work looks like before you start.',
    how: [
      'State a condition that can be checked.',
      'Give a pass-or-fail test that Claude can run on its own.',
      'Set the limits: length, format and what must not change.',
      'Give an example of a result that works for you.',
    ],
    examples: [
      'It is done when the total matches the account statement to the peso and fits on one page.',
      'The message must be under 60 words, include the date and not mention price.',
      'Finish when all 38 branches have data; if any is missing, tell me which.',
      'It must look exactly like this example: same columns, same order. I am attaching it.',
    ],
  },
  edge_cases: {
    measure: 'You anticipate the odd cases before Claude builds.',
    how: [
      'Say which exceptions you know from your operation.',
      'Ask Claude which odd cases could break the result.',
      'Ask it to test each case and show you what happened.',
      'Say what to do when a data point is missing.',
    ],
    examples: [
      'What happens if a customer has two loans or paid in dollars? Cover that.',
      'Some units were invoiced in one month and delivered in another. Count them by delivery date.',
      'If the customer\'s phone number is missing, do not make one up: put them on a separate list.',
      'Before building the report, tell me which odd cases you see in this data.',
    ],
  },
  exploracion: {
    measure: 'You explore options with open questions before deciding.',
    how: [
      'Ask for several ways to solve it before picking one.',
      'Ask for the pros and cons of each option.',
      'Ask what assumptions sit behind each one.',
      'Decide yourself and say why you chose that one.',
    ],
    examples: [
      'Give me 3 ways to cut missed service appointments, with pros and cons.',
      'What options do we have to move inventory older than 90 days?',
      'What would have to be true for opening on Sundays to make sense?',
      'Compare calling, WhatsApp or email for collections. Which fits each type of customer?',
    ],
  },
  descubrimiento: {
    measure: 'You recognize what you do not know and ask Claude to question you, explain or show you what is missing.',
    how: [
      'Say in your own words which part you do not understand.',
      'Ask it to question you before starting.',
      'Ask it to interview you when you do not yet have the idea clear.',
      'Ask what you are missing before you decide.',
    ],
    examples: [
      'Ask me whatever you need before building the collections report.',
      'I do not understand why the used-car margin dropped. Walk me through it step by step with this data.',
      'I want to improve lead follow-up and I do not know where to start. Interview me before proposing anything.',
      'What am I not seeing in this commission plan? Tell me what I am missing.',
    ],
  },
  verificacion: {
    measure: 'You ask Claude for evidence that the work came out right.',
    how: [
      'Ask to see where each figure came from.',
      'Ask for a few sample rows that prove the total.',
      'Ask it to check its result against your definition of done and show you the check.',
      'Open the file and check a sample yourself.',
    ],
    examples: [
      'Show me 5 sample rows that prove the overdue accounts total is correct.',
      'Which file and which column did that sales figure come from?',
      'Check that no customer appears twice and show me how you checked.',
      'Compare your total against the official report and tell me the exact difference.',
    ],
  },
  iteracion: {
    measure: 'You challenge Claude\'s answer and improve it with clear corrections.',
    how: [
      'Say what is wrong and why.',
      'Do not repeat the same order in other words.',
      'Ask it to explain how it got to the result.',
      'If it fails twice, restate the problem from the start.',
    ],
    examples: [
      'The total does not match because you included cancelled sales. Remove them and re-total.',
      'The tone sounds like a scolding. The customer is not to blame for the delay. Rewrite it.',
      'Why did you put the South branch last? Explain the calculation.',
      'I framed it wrong: I do not want more leads, I want the ones we have handled in under an hour.',
    ],
  },
  descomposicion: {
    measure: 'You break a big problem into steps or phases.',
    how: [
      'Split the work into phases with one deliverable each.',
      'Ask it to finish and show you one phase before moving on.',
      'Say what depends on what.',
      'Ask Claude to propose the phases if you do not have them clear.',
    ],
    examples: [
      'Phase 1: clean the database. Phase 2: match it with sales. Phase 3: build the report.',
      'First give me just the list of duplicate customers. Then we figure out how to merge them.',
      'Break the campaign launch into steps, with an owner and a date for each.',
      'Start with one branch. If it works out, we repeat it in the others.',
    ],
  },
  precision: {
    measure: 'You name the exact file, data point and symptom.',
    how: [
      'Say where the problem is: file, sheet, row or screen.',
      'Say what you see and what you expected to see.',
      'Use exact figures, dates and names.',
      'Paste the error message exactly as it appears.',
    ],
    examples: [
      'In row 42 the date shows 1900-01-01; it should be 2026-11-03.',
      'The report says 118 units and the system says 121. Find the 3 that are missing.',
      'In the Commissions sheet, column G sums with VAT and it should be without VAT.',
      'When saving service order 55231 I get the error "duplicate folio". I am pasting the screenshot.',
    ],
  },
  documentacion: {
    measure: 'You write down what you learned so you can reuse it.',
    how: [
      'When you finish, ask for a document with the steps that worked.',
      'Ask for a handoff summary for whoever picks up the work.',
      'Save the rules you discovered in your instructions.',
      'Say which folder the document should end up in.',
    ],
    examples: [
      'Put in a document the steps we followed so we can repeat them next month.',
      'Write a handoff summary for Laura: what was done, what is left and where the files are.',
      'Note in my instructions what we learned today about the warranty report.',
      'Make a one-page guide so any advisor can repeat this process.',
    ],
  },
  sops: {
    measure: 'You repeat your processes with a fixed procedure instead of improvising.',
    how: [
      'Ask Claude to write the procedure the first time you do it right.',
      'Save it as a skill so you can call it with /.',
      'Use the same procedure every time.',
      'Update it when the process changes.',
    ],
    examples: [
      'Follow the month-end close procedure, step by step, the same as last time.',
      'Turn what we just did into a 6-step procedure for unit handover.',
      'Use my staff onboarding procedure for this new advisor.',
      'The minimum down payment policy changed. Update the quoting procedure.',
    ],
  },
  loops: {
    measure: 'You ask for cycles of doing, checking and fixing until a condition is met.',
    how: [
      'Give the checkable condition that must be met to finish.',
      'Use /goal with that condition: Claude keeps working until it is met.',
      'Use /loop to repeat a check at set intervals.',
      'Ask it to tell you only when it is met or when it gets stuck.',
    ],
    examples: [
      '/goal all November invoices match their service order',
      'Fix the report and re-check the totals until they match the system.',
      '/loop 30m check whether the pending payments have arrived and update the list',
      'Go row by row and fix until they all match. Tell me only if one cannot be fixed.',
    ],
  },
  recursividad: {
    measure: 'You use Claude to review and improve Claude\'s work.',
    how: [
      'Ask it to critique its own answer from the point of view of whoever receives it.',
      'Ask for a reviewer agent that has not seen the conversation.',
      'Ask Claude to improve your message before you use it.',
      'Open another conversation to review the result with fresh eyes.',
    ],
    examples: [
      'Critique your answer the way the finance director would, and improve it.',
      'Ask another agent to review this proposal with no context and list its weak points.',
      'Improve this message of mine so that next time it asks you for the report better.',
      'Review this quote as if you were the customer. What doubts are you left with?',
    ],
  },
  generalizacion: {
    measure: 'You turn one solved case into a solution that works for other cases.',
    how: [
      'Ask for the version that works for any branch or brand.',
      'Separate what changes from case to case from what stays the same.',
      'Test it with a second, different case.',
      'Save it as a skill or template for your team.',
    ],
    examples: [
      'Make it work for any branch, not just Downtown.',
      'Turn this message into a template: leave blanks for name, unit and date.',
      'Does this collections analysis work the same for after-sales? Adapt it.',
      'Try the same formula with another brand\'s data and tell me if it breaks.',
    ],
  },
  kpis: {
    measure: 'You name the indicators that move your area and where they stand today.',
    how: [
      'Say the indicator by name, with today\'s value.',
      'Say the target and the date.',
      'Link your indicator to the company\'s.',
      'Ask for an artifact with your indicators so you can check them every week.',
    ],
    examples: [
      'My indicator is lead response time: today 6 hours, the target is 1 hour.',
      'In collections we measure accounts overdue by more than 60 days: today it is 12%.',
      'In after-sales we watch customer retention to the second service: we are at 48%.',
      'In HR we measure advisor turnover at 90 days: today 22%. Put it in an artifact next to the 15% target.',
    ],
  },
  metrica_exito: {
    measure: 'You say which indicator should move with the work.',
    how: [
      'Say which number should change if this works.',
      'Give it a target and a deadline.',
      'Say how and where you will measure it.',
      'If you do not know which indicator to use, ask Claude.',
    ],
    examples: [
      'This works if accounts overdue by 90 days drop from 9% to 6% in January.',
      'The campaign works if 150 qualified leads come in before the 30th.',
      'The new script works if confirmed appointments rise from 60% to 75%.',
      'Which indicator should I use to measure whether this schedule change worked?',
    ],
  },
  linea_base: {
    measure: 'You know where the number stands today before you change anything.',
    how: [
      'Ask it to measure the current state before proposing changes.',
      'Say which source the data comes from.',
      'Save that number with its date.',
      'Use the same calculation when you measure again.',
    ],
    examples: [
      'Before changing the process, tell me how many days an invoice takes to get paid today.',
      'Using this file, calculate how many leads were handled in under an hour in October.',
      'What is the average unit delivery time today, according to the system report?',
      'Save this as the starting point: 62% of appointments confirmed as of November 26.',
    ],
  },
  roi: {
    measure: 'You compare effort against benefit before doing something.',
    how: [
      'Say how much time or money it costs today.',
      'Say how much it would cost to do it.',
      'Ask it to compare options by what they return.',
      'Say the assumptions you are using.',
    ],
    examples: [
      'This report takes me 4 hours a week. If we automate it in 2 hours, when does it pay off?',
      'Compare: hiring one more advisor or improving follow-up. Which gives more sales per peso spent?',
      'The campaign costs 80,000 MXN. How many units must it sell to pay for itself?',
      'If we cut 10 minutes per service order, how many more orders fit in a month?',
    ],
  },
  prioridad: {
    measure: 'You choose what to do first by its impact on the business.',
    how: [
      'List your to-dos and ask to rank them by impact.',
      'Say which indicator matters most this month.',
      'Ask for the effort of each one.',
      'Decide what you are not going to do.',
    ],
    examples: [
      'Of these 5 tasks, which moves the month\'s sales the most? Let\'s start with that one.',
      'Rank these to-dos by impact on collections and effort. Tell me which ones I can drop.',
      'I have 3 hours today. What do I do first to get closer to the deliveries target?',
      'Of these 12 service complaints, which 3 affect the most customers?',
    ],
  },
  cierre: {
    measure: 'You measure the real result again after the change.',
    how: [
      'Come back with the new figure when the deadline passes.',
      'Compare it with the earlier number.',
      'Ask what explains the difference.',
      'Decide whether to continue, adjust or drop it.',
    ],
    examples: [
      'A month has passed. Compare today\'s collection time against the one before the change.',
      'The campaign closed with 132 leads; the target was 150. What do we adjust for the next one?',
      'Confirmed appointments rose from 60% to 71%. Do we keep the script or change it?',
      'Schedule a reminder for January 31 to measure overdue accounts again and compare with the starting point.',
    ],
  },
}

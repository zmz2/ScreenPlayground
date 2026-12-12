export const referenceDocs = [
  {
    id: 'ref-annual-research',
    title: 'Annual Research Progress Task',
    summary: 'Annual summary and improvement plan for AI Agent and fundamental theory research.',
    markdown: `# Annual Research Progress Task

Task Points: Summarize this year's AI Agent and fundamental theory research achievements, covering at least four categories: __key papers, open-source components, evaluation benchmarks, datasets__. Explain specific facts about multimodal alignment, reinforcement learning strategies, and reasoning efficiency breakthroughs (conference submissions, open APIs/SDKs). Analyze success factors such as __cross-team collaboration, computing and data investment, rapid iteration pace__. Also point out issues like insufficient reproducibility, incomplete baseline comparisons, delayed engineering implementation, and missing documentation. Propose improvement plans and responsibility assignments including automated regression, observability metrics, contribution guidelines, and quarterly milestones.

Format Requirements: Complete in markdown format with rendering check. H1 as title; first sentence of each paragraph must be bold; key phrases need both bold and underline markers; paragraphs should be parallel, covering at least four parts: progress, issues, improvements, milestones, with total text >200 words.`,
  },
  {
    id: 'ref-travel-ops',
    title: 'Intercity Travel Planning Task',
    summary: 'Itinerary, supplies, and emergency plan for business travel and weekend getaways.',
    markdown: `# Intercity Travel Planning Task

Task Points: Develop a complete plan for a three-day, two-night intercity business trip including weekend getaway. Specify __round-trip high-speed rail/flight, hotel booking, intra-city transportation, dining preferences__. List daily morning/afternoon/evening work and rest nodes. Prepare supply list (laptop, charger, work badge, contract, rain gear, common medicine, sports shoes). Confirm reimbursement policy and invoice materials. List contacts and communication rhythms for __delays/rescheduling, extreme weather, client schedule changes, lost luggage__. Synchronize changes within 30 minutes. After return, submit meeting minutes, expense list, reimbursement draft, and improvement suggestions.

Format Requirements: Complete in markdown format with rendering check. H1 title; body uses unordered lists divided into paragraphs, each list item's opening must be bold and contain a set of underlined key phrases; at least 8 list items, total text >220 words.`,
  },
  {
    id: 'ref-research-plan',
    title: 'Research Task Planning Task',
    summary: '14-week multimodal retrieval plan with clear division of labor and resources.',
    markdown: `# Research Task Planning Task

Task Points: Develop a 14-week multimodal retrieval plan with phased completion of __data cleaning, baseline reproduction, alignment module design, ablation experiments, extended testing, paper draft__. Mid-term and final reviews each once; division of labor A/B/C is clear, establish experiment logs and visualization dashboards; configure __2x A100 + 4x 3090 GPUs__, 4TB storage, arrange night/weekend training and automatic retry alerts. Prepare alternative plans in advance to reduce learning rate, regularization/distillation, pseudo-label filtering, supplementary public baselines, etc. Final deliverables: mid-term report, reproduction experiment scripts, paper draft, and appendix.

Format Requirements: Complete in markdown format with rendering check. H1 title; body uses ordered lists, each item's opening must be bold and contain at least one bold-underlined key node; at least 6 list items with a "Deliverables Checklist" section attached, total text >230 words.`,
  },
  {
    id: 'ref-annual-summary',
    title: 'Annual Work Summary Task',
    summary: 'Structured summary requirements for deliverables, issues, and plans.',
    markdown: `# Annual Work Summary Task

Task Points: Review annual deliverables and difficulties. List achievements such as __core process refactoring, backend V2 launch, tracking specification upgrade__ and metrics like DAU, retention, payment success rate, API P95. Explain personal/team roles. Summarize issues like insufficient requirements breakdown, missing performance baselines, overly broad monitoring thresholds. Propose __observability construction, A/B platform introduction, modular governance, quarterly milestones__ improvement plans and resource requirements. List risks and assumptions separately.

Format Requirements: Complete in markdown format with rendering check. H1 opening; body divided into four section headings (Achievements, Issues, Improvements, Plans), first sentence of each section bold, key numbers marked with bold underline; must include one table (text description acceptable) showing metric comparisons, total text >220 words.`,
  },
  {
    id: 'ref-school-application',
    title: 'School Application Materials Polishing Task',
    summary: 'Timeline, material standards, and risk contingency for graduate school applications.',
    markdown: `# School Application Materials Polishing Task

Task Points: Plan for Fall 2025 graduate school applications. Specify __stretch/match/safety__ school combinations. Refine monthly timeline (March: standardized tests, April: recommenders, May-June: research/internship proof, July-August: main/custom statements, September-October: online applications, November-December: interviews). Prepare __transcripts__, __enrollment certificates__, __language scores__, __open-source links__, __project reports__ and backup options for three or more recommendation letters. Also prepare alternative plans and demos for language test delays, recommender conflicts, GRE/portfolio requirements.

Format Requirements: Complete in markdown format with rendering check. H1 title; body uses paragraphed text with first sentence bold; insert a quote block summarizing key dates in the text; mark key materials with bold underline; total text >210 words.`,
  },
  {
    id: 'ref-exam-review',
    title: 'Exam Key Points Review Task',
    summary: 'Review rhythm and output for data structures and algorithms course.',
    markdown: `# Exam Key Points Review Task

Task Points: Complete data structures and algorithms review within three weeks. Cover __linear tables, stacks and queues, trees/graphs, sorting, hash, union-find__. At least 2 hours of coding daily. Week 1: Reread notes and homework problems. Week 2: Brush through past exam papers and organize error problems. Week 3: Special breakthroughs on graphs, heaps, and hash with 2 timed simulations. Output error problem collections, quick reference sheets, and simulation score comparisons. Also summarize common mistakes like recursion boundaries, pointer offsets, sorting stability, graph shortest path applicable scenarios. List pre-exam quick review checklist and mindset adjustment suggestions.

Format Requirements: Complete in markdown format with rendering check. H1 opening; body divided into three-level subheadings (Scope/Rhythm, Common Mistakes, Outputs). First paragraph of each block bold; key exam points need bold+underline; must include at least one numbered list describing rhythm, total text >220 words.`,
  },
  {
    id: 'ref-lab-safety',
    title: 'Laboratory Safety Operation Task',
    summary: 'Closed-loop requirements and metrics for inspection, training, and drills.',
    markdown: `# Laboratory Safety Operation Task

Task Points: Complete this quarter's safety inspection, training, and emergency drills. Close hidden dangers within 24 hours. Inspection covers __distribution boxes, fire extinguishers, gas cylinders, ventilation, temperature and humidity records__. Training includes chemical labels, waste liquid classification, personal protective equipment wearing. Drills at least once for fire or leakage with clear alarm, power cut, evacuation, record division of labor. Output review and improvement list after drills. Also update __safety operation procedures, hazard source list, SDS archive locations__. Post emergency contacts and evacuation routes. Ensure hidden danger rectification closed-loop rate 100%, training sign-in rate >=95%, drill completion rate 100%. Those not meeting standards must provide rectification measures and responsible persons.

Format Requirements: Complete in markdown format with rendering check. H1 title; body uses two-column comparison table in text description (can use "Left: Item; Right: Requirements" format), highlight key facilities and metrics with bold underline in description; total text >230.`,
  },
  {
    id: 'ref-home-renovation',
    title: 'Home Renovation Construction Task',
    summary: 'Phase plan and acceptance control for simple two-bedroom renovation.',
    markdown: `# Home Renovation Construction Task

Task Points: Complete 70 sqm simple renovation within 70 days with 120,000 budget. Phases: design and electrical position confirmation, electrical construction and acceptance, waterproof and tiling work, carpentry ceiling/cabinets, paint and ventilation, flooring/fixtures/switches installation, soft furnishings and appliances move-in. Weekly meetings confirm progress and additional items. List __main/sub-material environmental grades__, __formaldehyde/VOC control__. Set acceptance nodes for closed-water, flatness, verticality, color difference. Pre-order to prevent delays. Buffer plans for schedule delays, additional item overruns, delivery delays. Output budget table, acceptance table, Gantt chart.

Format Requirements: Complete in markdown format with rendering check. H1 opening; body needs a "Timeline" section with table format (text description acceptable), other paragraphs' first sentences bold, key budget/schedule/acceptance items bold-underlined; total text >220 words.`,
  },
  {
    id: 'ref-budget-report',
    title: 'Department Budget Review Task',
    summary: 'Budget execution, deviation, adjustment, and risk alerts.',
    markdown: `# Department Budget Review Task

Task Points: Review Q1-Q3 budget execution rate and deviation. Break down __human resources, cloud resources, office training, marketing activities__. Explain over/under-budget reasons (project delays, training postponement, activity increases). Propose Q4 adjustment plan and risk contingency. List four adjustment measures (reduce training by 10% to transfer to performance stress testing, marketing budget hard cap +3% reserve fund, track exchange rate fluctuations, monthly rolling forecast). Require execution deviation timely correction reported at weekly finance meetings.

Format Requirements: Complete in markdown format with rendering check. H1 title; body uses paragraphed text with first sentence bold; insert an ordered list for four adjustment measures, mark key amounts/risks with bold underline; total text >210 words.`,
  },
  {
    id: 'ref-health-plan',
    title: 'Personal Health Management Task',
    summary: 'Half-year schedule, exercise, diet, and examination plan.',
    markdown: `# Personal Health Management Task

Task Points: Maintain BMI 22-23 within half a year. Improve cardiorespiratory endurance and sleep quality. Develop and record executable schedule, exercise, diet, and examination plans. Sleep before 23:30, wake at 7:00, 20-minute afternoon nap, avoid electronic screens one hour before sleep. Exercise 4 times per week, including __two 5km jogs__, __one strength session__, __one stretching/core__. Record heart rate and recovery. High-protein breakfast, dinner not too full, 1-2 light days per week, 2000ml water daily. Quarterly tests for __blood lipids, blood sugar, liver function__. Recheck if abnormal. Stand up for 5 minutes every hour of desk work. Adjust ergonomic posture and lighting.

Format Requirements: Complete in markdown format with rendering check. H1 opening; body uses paragraphed text with first sentence bold; add an "Weekly Plan" unordered list in the text, key exercise/metrics bold-underlined; total text >200 words.`,
  },
  {
    id: 'ref-doc-rewrite-plan',
    title: 'Semi-Finished Project Plan Revision Task',
    summary: 'Complete and revise the existing project plan draft on the right.',
    markdown: `# Semi-Finished Project Plan Revision Task

Task Points: A "Project Plan (Draft)" has been filled in on the right. Please complete and revise based on existing content: improve background and goals, clarify MVP timeline and metrics, refine milestones (each phase's deliverables and responsible persons), supplement risks/assumptions and countermeasures, add resource requirements and acceptance criteria. Keep original structure but allow adding necessary sections. Mark __TBD__ items with definite entries and add a summary paragraph of action items.

Format Requirements: Complete in markdown format with rendering check. H1 as title; paragraph openings bold, key nodes bold-underlined; must include an ordered list for milestones, a table (text description acceptable) for risks and mitigation, total text >240 words.`,
  },
  {
    id: 'ref-doc-rewrite-summary',
    title: 'Annual Summary Draft Completion Task',
    summary: 'Complete and modify the annual summary draft on the right.',
    markdown: `# Annual Summary Draft Completion Task

Task Points: "Annual Work Summary (Draft)" already exists on the right. Please supplement complete deliverable list (including metric data and business impact), problem breakdown (at least three specific problems and their causes), plans (clear next steps and rhythm). Fill in the "Plans" section content, and add an "Lessons Learned" paragraph. Modify based on original text rather than rewriting. Highlight __metric numbers__, __responsible persons__, __timelines__.

Format Requirements: Complete in markdown format with rendering check. H1 opening; each paragraph's first sentence bold; key numbers and names bold-underlined; must include at least one quote block highlighting the most important conclusion, total text >230 words.`,
  },
  {
    id: 'ref-doc-rewrite-release',
    title: 'Version Update Notes Completion Task',
    summary: 'Complete the version update notes draft on the right and supplement known issues.',
    markdown: `# Version Update Notes Completion Task

Task Points: "Version Update Notes v3.1 (Draft)" already exists on the right. Need to supplement details of new/improved/fixed items. Add user-visible changes and technical changes descriptions. Complete known issues and workaround suggestions. Add explanation of gray-scale and rollback strategy. Expand on original content while maintaining paragraph structure. Add __date__, __version number__, __responsible person__. Ensure each item is clearly verifiable.

Format Requirements: Complete in markdown format with rendering check. H1 title; body uses unordered lists with first sentence bold, key version information bold-underlined; add a "Release Checklist" section (at least 5 items), total text >220 words.`,
  },
]

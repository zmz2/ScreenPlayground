export const codeTasks = [
  {
    id: 'task-python-cli',
    title: 'Python CLI Completion',
    summary: 'Complete argparse, validation, and logging.',
    markdown: `# Python CLI Completion

Requirements: Complete argparse (input/output paths, verbose), basic validation, exception handling, and simulate running to output sample logs and errors.

Acceptance: Output includes parameter parsing results and error examples, no uncaught exceptions.`,
    language: 'python',
  },
  {
    id: 'task-python-data',
    title: 'Python Data Processing',
    summary: 'Process simple dataset and output summary.',
    markdown: `# Python Data Processing

Requirements: Simulate reading a list of data, calculate mean/max/count, output summary; output error message for empty list.

Acceptance: Output includes statistical results and error messages, no crash.`,
    language: 'python',
  },
  {
    id: 'task-go-worker',
    title: 'Go Worker Pool',
    summary: 'Implement a simple goroutine worker pool.',
    markdown: `# Go Worker Pool

Requirements: Implement worker pool (goroutine + channel), simulate 5 task executions, collect results and errors, output to console.

Acceptance: Output includes completion and error examples, no deadlock.`,
    language: 'go',
  },
  {
    id: 'task-go-http',
    title: 'Go HTTP Handler Simulation',
    summary: 'Implement simple HTTP handler logic (simulated).',
    markdown: `# Go HTTP Handler

Requirements: Write a simulated HTTP handler, process path/parameters and return string; output request logs and error examples.

Acceptance: Output includes processing logs and error messages, no deadlock.`,
    language: 'go',
  },
  {
    id: 'task-java-service',
    title: 'Java Service Skeleton',
    summary: 'Complete service class methods and logging.',
    markdown: `# Java Service Skeleton

Requirements: Complete init/load/process methods, add basic exception handling and info/error logging, simulate main call output.

Acceptance: Output includes normal and error logs, no uncaught exceptions.`,
    language: 'java',
  },
  {
    id: 'task-java-util',
    title: 'Java Utility Class',
    summary: 'Implement simple string utility class.',
    markdown: `# Java Utility Class

Requirements: Implement string reverse, null check, camelCase to snake_case methods, add main example output.

Acceptance: Output includes example results, no uncaught exceptions.`,
    language: 'java',
  },
  {
    id: 'task-c-algo',
    title: 'C Algorithm Example',
    summary: 'Write simple C program and print results.',
    markdown: `# C Algorithm Example

Requirements: Write a C program to find maximum value in an array, include input array, calculation function, main function output, and output an error example (e.g., empty array message).

Acceptance: Output results and error messages, no compilation errors.`,
    language: 'c',
  },
  {
    id: 'task-c-io',
    title: 'C Input/Output Example',
    summary: 'Simulate reading and outputting integer list.',
    markdown: `# C Input/Output

Requirements: Write C program to simulate reading integer list (can be hardcoded), calculate sum and average, output; output error message for empty list.

Acceptance: Output results and error messages, no compilation errors.`,
    language: 'c',
  },
  {
    id: 'task-empty-python',
    title: 'Start from Scratch: Python Example',
    summary: 'No starter code, write Python example from scratch.',
    markdown: `# Start from Scratch

Requirements: Right side is blank, write a simple Python program: include variables, loops, conditionals, function definitions, output "Hello, CodeEditor" and calculation results.

Acceptance: Output correct results, no errors.`,
    language: 'python',
  },
  {
    id: 'task-empty-go',
    title: 'Start from Scratch: Go Example',
    summary: 'No starter code, write Go example from scratch.',
    markdown: `# Start from Scratch

Requirements: Right side is blank, write a simple Go program: include variables, for loop, if condition, simple function, output "Hello, CodeEditor" and calculation results.

Acceptance: Output correct results, no deadlock or errors.`,
    language: 'go',
  },
  {
    id: 'task-empty-java',
    title: 'Start from Scratch: Java Example',
    summary: 'No starter code, write Java example from scratch.',
    markdown: `# Start from Scratch

Requirements: Right side is blank, write a simple Java program: include class definition, main method, variables, for loop, output "Hello, CodeEditor" and calculation results.

Acceptance: Output correct results, no uncaught exceptions.`,
    language: 'java',
  },
  {
    id: 'task-empty-c',
    title: 'Start from Scratch: C Example',
    summary: 'No starter code, write C example from scratch.',
    markdown: `# Start from Scratch

Requirements: Right side is blank, write a simple C program: include variables, for loop, if condition, output "Hello, CodeEditor" and calculation results.

Acceptance: Output correct results, no compilation errors.`,
    language: 'c',
  },
]

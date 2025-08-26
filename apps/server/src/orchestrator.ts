import OpenAI from 'openai';
import { MCPManager } from './mcp/index.js';
import { q } from './db.js';
import { nanoid } from 'nanoid';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export type TraceEmitter = (event: string, payload?: any) => void;

type PlanStep = {
  id: string;
  title: string;
  tool: string;
  args: Record<string, any>;
  parallelGroup?: string | null;
};

type Plan = { steps: PlanStep[] };

// Enhanced system prompt with comprehensive guidance
const DATABASE_SCHEMA_GUIDANCE = `
DATABASE SCHEMA GUIDANCE:
When using query_database or update_database tools, use these exact table names and structures:

AVAILABLE TABLES:
- students (id, roll_no, name, email, program, semester, created_at)
- teachers (id, name, email, dept)
- courses (id, code, name, credit_hours, teacher_id)
- enrollments (id, student_id, course_id, enrolled_on)
- timetable (id, course_id, day_of_week, start_time, end_time, room)
- attendance (id, student_id, course_id, class_date, status, taken_by_teacher_id)
- exams (id, course_id, name, exam_type, max_score)
- marks (id, student_id, exam_id, score)
- complaints (id, student_id, category, description, status, created_at)

AVAILABLE VIEWS:
- v_attendance_pct (student_id, course_id, presents, total_classes, pct_present)
- v_marks_total (student_id, course_id, obtained_total, max_total, pct_score)

COMMON QUERY TEMPLATES:
- Student attendance: SELECT s.name, s.roll_no, v.pct_present FROM students s JOIN v_attendance_pct v ON s.id = v.student_id
- Student marks: SELECT s.name, s.roll_no, v.pct_score FROM students s JOIN v_marks_total v ON s.id = v.student_id
- Course enrollments: SELECT s.name, c.name, t.name FROM enrollments e JOIN students s ON e.student_id = s.id JOIN courses c ON e.course_id = c.id JOIN teachers t ON c.teacher_id = t.id
- Course schedules: SELECT c.name, t.name, tt.day_of_week, tt.start_time, tt.end_time, tt.room FROM timetable tt JOIN courses c ON tt.course_id = c.id JOIN teachers t ON c.teacher_id = t.id

IMPORTANT: Do NOT use tables like "programs", "enrollment_info", or "enrollment" - these don't exist!
Use the 'program' column in students table, not a separate programs table.
`;

const WEB_FETCH_GUIDANCE = `
WEB FETCH GUIDANCE:
When using webfetch tool, use these working educational websites:
- https://www.education.gov.uk/ (UK Education)
- https://www.ed.gov/ (US Education)
- https://www.timeshighereducation.com/ (Higher Education News)
- https://www.insidehighered.com/ (Higher Education News)
- https://www.chronicle.com/ (Academic News)
- https://www.educationnext.org/ (Education Policy)
- https://www.edweek.org/ (Education Week)

Avoid non-existent URLs like "education.gov", "university.edu/news", etc.
`;

const ERROR_HANDLING_GUIDANCE = `
ERROR HANDLING GUIDANCE:
When encountering errors:
1. Database errors: Check table names and column names against the schema above
2. Web fetch errors: Use the provided working URLs
3. SQL syntax errors: Use the provided query templates
4. Missing data: Check if the requested data exists in the database
5. Always provide helpful error messages that guide the user
`;

// 1) Make a compact plan (JSON) with allowed tools only
export async function makePlan(
  userMsg: string,
  tools: { name: string; description?: string; inputSchema?: any; server: string }[],
  emit: TraceEmitter
): Promise<Plan> {
  const toolNames = tools.map(t => t.name);
  const toolList = toolNames.join(', ');

  // Build tool schema information
  const toolSchemas = tools.map(t => {
    const schema = t.inputSchema ? `\n  ${t.name}: ${JSON.stringify(t.inputSchema)}` : `\n  ${t.name}: no schema`;
    return schema;
  }).join('');

  const sys = [
    'You orchestrate external tools for a task.',
    `Allowed tools: ${toolList}`,
    'Tool schemas (use exact property names):',
    toolSchemas,
    DATABASE_SCHEMA_GUIDANCE,
    WEB_FETCH_GUIDANCE,
    ERROR_HANDLING_GUIDANCE,
    'FILE HANDLING: When users upload files, they will be referenced as [Uploaded type: filename](url).',
    'Extract the URL from these references and pass it to the appropriate tool.',
    'For attendance tools, use the image URL in the image_path parameter.',
    'For other tools, use the file URL as needed.',
    'Return strictly JSON with the schema:',
    `{"steps":[{"id":"s1","title":"...", "tool":"<one of allowed tools>", "args":{...}, "parallelGroup":null}]}`,
    'Use parallelGroup (string) only when steps are independent; otherwise omit or null.',
    'Use the exact property names from the tool schemas above.',
    'Never include extra keys. No commentary.',
    'For database queries, always use the correct table names and query templates provided above.',
    'For web fetching, use the working URLs provided above.'
  ].join(' ');

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: sys },
      { role: 'user', content: userMsg }
    ]
  });

  const txt = completion.choices[0]?.message?.content || '{}';
  let plan: Plan = { steps: [] };
  try {
    plan = JSON.parse(txt);
  } catch (_) {
    plan = { steps: [] };
  }

  // Sanity: keep only known tools
  plan.steps = (plan.steps || []).filter(s => toolNames.includes(s.tool));

  emit('trace', { kind: 'plan', payload: plan });
  return plan;
}

// 2) Execute plan via MCP tools (parallel by parallelGroup)
export async function executePlan(plan: Plan, mcp: MCPManager, chatId: string, emit: TraceEmitter) {
  const results: Record<string, any> = {};

  // Group by parallelGroup (undefined/null => sequential by unique key)
  const buckets = new Map<string, PlanStep[]>();
  for (const s of plan.steps) {
    const k = s.parallelGroup ?? `seq-${s.id}`;
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k)!.push(s);
  }

  for (const [group, steps] of buckets.entries()) {
    if (group.startsWith('seq-')) {
      for (const step of steps) {
        const out = await runOne(step, mcp, chatId, emit);
        results[step.id] = out;
      }
    } else {
      const outs = await Promise.all(steps.map(s => runOne(s, mcp, chatId, emit)));
      steps.forEach((s, i) => (results[s.id] = outs[i]));
    }
  }

  return results;
}

async function runOne(step: PlanStep, mcp: MCPManager, chatId: string, emit: TraceEmitter) {
  const proc = mcp.getProcessByTool(step.tool);
  emit('trace', { kind: 'tool_selected', payload: { tool: step.tool, args: step.args } });

  const id = nanoid();
  q.logInvocation.run(id, chatId, step.tool, JSON.stringify(step.args), 'selected', null);

  if (!proc) {
    q.updateInvocationStatus.run('error', null, id);
    emit('trace', { kind: 'tool_result', payload: { tool: step.tool, error: 'tool/server not available' } });
    return { error: 'tool unavailable' };
  }

  try {
    const start = Date.now();
    // Use extended timeout for GIKI Chatbot tools
    const timeout = (step.tool === 'ask_giki' || step.tool === 'rebuild_index') ? 60000 : 15000;
    const { res } = await proc.callTool(step.tool, step.args, timeout);
    const duration = Date.now() - start;

    q.updateInvocationStatus.run('success', duration, id);
    emit('trace', { kind: 'tool_result', payload: { tool: step.tool, durationMs: duration, result: res } });
    return res;
  } catch (e: any) {
    q.updateInvocationStatus.run('error', null, id);
    
    // Enhanced error handling with specific guidance
    let errorMessage = e?.message || String(e);
    
    // Provide specific guidance for common errors
    if (errorMessage.includes('no such table')) {
      errorMessage += '\n\nGUIDANCE: Check the database schema above. Common mistakes:\n' +
        '- Use "students" table, not "programs"\n' +
        '- Use "enrollments" table, not "enrollment_info"\n' +
        '- Use "v_attendance_pct" view for attendance percentages\n' +
        '- Use "v_marks_total" view for marks percentages';
    }
    
    if (errorMessage.includes('getaddrinfo ENOTFOUND') || errorMessage.includes('404')) {
      errorMessage += '\n\nGUIDANCE: Use these working educational websites:\n' +
        '- https://www.education.gov.uk/\n' +
        '- https://www.ed.gov/\n' +
        '- https://www.timeshighereducation.com/\n' +
        '- https://www.insidehighered.com/';
    }
    
    if (errorMessage.includes('syntax error')) {
      errorMessage += '\n\nGUIDANCE: Use these query templates:\n' +
        '- Student attendance: SELECT s.name, s.roll_no, v.pct_present FROM students s JOIN v_attendance_pct v ON s.id = v.student_id\n' +
        '- Course enrollments: SELECT s.name, c.name, t.name FROM enrollments e JOIN students s ON e.student_id = s.id JOIN courses c ON e.course_id = c.id JOIN teachers t ON c.teacher_id = t.id';
    }
    
    emit('trace', { kind: 'tool_result', payload: { tool: step.tool, error: errorMessage } });
    return { error: errorMessage };
  }
}

// 3) Merge tool results into a final answer
export async function mergeAnswer(userMsg: string, toolResults: any, emit: TraceEmitter) {
  emit('trace', { kind: 'merge', payload: { keys: Object.keys(toolResults) } });

  // Pre-process tool results to handle special formats
  const processedResults = { ...toolResults };
  
  // Handle GIKI Chatbot response format
  for (const [key, result] of Object.entries(processedResults)) {
    if (result && typeof result === 'object' && 'content' in result && Array.isArray((result as any).content)) {
      // Extract text from content array format
      const textContent = (result as any).content.find((item: any) => item.type === 'text')?.text;
      if (textContent) {
        try {
          // Try to parse JSON if it's a JSON string
          const parsed = JSON.parse(textContent);
          if (parsed.ok && parsed.answer) {
            // This is a successful GIKI response
            processedResults[key] = parsed.answer;
          } else {
            processedResults[key] = textContent;
          }
        } catch {
          // Not JSON, use as-is
          processedResults[key] = textContent;
        }
      }
    }
  }

  const sys =
    'Summarize tool outcomes into a concise answer. ' +
    'If a folder was created, mention the path; ' +
    'if an HTTP GET returned textSnippet, summarize it; ' +
    'if a calculation returned a number, include it; ' +
    'if database queries returned data, summarize the results clearly; ' +
    'if emails were sent, confirm the recipient and subject; ' +
    'if GIKI Chatbot returned an answer, present it directly without additional processing; ' +
    'if errors occurred, explain what went wrong and provide helpful guidance. ' +
    'Be clear, concise, and helpful. ' +
    'Always acknowledge successful operations and explain any failures with actionable guidance.';

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: sys },
      { role: 'user', content: userMsg },
      { role: 'system', content: 'Tool results JSON:' },
      { role: 'system', content: '```json\n' + JSON.stringify(processedResults).slice(0, 8000) + '\n```' }
    ]
  });

  return completion.choices[0]?.message?.content || '';
}
function createTemplateSummary(employee) {
  const skills = employee.skills ? `Key skills include ${employee.skills}.` : 'Their profile can be strengthened by adding skills.';
  const experience = Number(employee.experience_years) || 0;
  const attendance = Number(employee.attendance_count) || 0;
  const joined = employee.joining_date ? `They joined on ${employee.joining_date}.` : '';

  return `${employee.name} works as ${employee.designation} in the ${employee.department} department. ` +
    `${skills} They bring ${experience} year${experience === 1 ? '' : 's'} of experience and recorded ${attendance} attendance day${attendance === 1 ? '' : 's'} in the last 30 days. ${joined}`.trim();
}

async function createEmployeeSummary(employee) {
  const fallbackSummary = createTemplateSummary(employee);
  const apiKey = process.env.AI_API_KEY;

  if (!apiKey) return fallbackSummary;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'gpt-4o-mini',
        messages: [
          {
            role: 'developer',
            content: 'Write a professional employee profile summary in 3 to 4 concise lines. Use only the supplied facts. Do not invent qualifications or performance claims.',
          },
          {
            role: 'user',
            content: JSON.stringify({
              name: employee.name,
              designation: employee.designation,
              department: employee.department,
              skills: employee.skills,
              experience_years: employee.experience_years,
              joining_date: employee.joining_date,
              attendance_count_last_30_days: employee.attendance_count,
            }),
          },
        ],
        max_completion_tokens: 180,
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) return fallbackSummary;
    const result = await response.json();
    const summary = result.choices?.[0]?.message?.content?.trim();
    return summary || fallbackSummary;
  } catch (error) {
    return fallbackSummary;
  }
}

module.exports = { createEmployeeSummary, createTemplateSummary };

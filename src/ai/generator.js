/**
 * Template-based message generator — no AI/API key needed.
 * Swap this out later with Claude/OpenAI when ready.
 */
export async function generateMessage(profile) {
  return `Hi ${profile.name.split(' ')[0]}, I came across your profile and noticed you're a ${profile.title} at ${profile.company}. I'm Srijan — a backend engineer with 2 years of experience in Java, Spring Boot, and microservices (currently at UKG). I'd love to connect and explore if there are any opportunities at ${profile.company} that might be a good fit. Would really appreciate a quick chat if you're open to it!`;
}

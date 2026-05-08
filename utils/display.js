/**
 * utils/display.js
 * -----------------
 * Real-time display utilities with loading spinner and streaming output
 */

let spinnerInterval = null;
let currentSpinnerFrame = 0;
let lastMessage = '';

const spinnerFrames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

export function startSpinner(message) {
  if (spinnerInterval) clearInterval(spinnerInterval);
  lastMessage = message;
  currentSpinnerFrame = 0;
  
  // Clear current line
  process.stdout.write('\r\x1b[K');
  process.stdout.write(`${spinnerFrames[0]} ${message}`);
  
  spinnerInterval = setInterval(() => {
    currentSpinnerFrame = (currentSpinnerFrame + 1) % spinnerFrames.length;
    process.stdout.write(`\r${spinnerFrames[currentSpinnerFrame]} ${lastMessage}`);
  }, 100);
}

export function updateSpinnerMessage(message) {
  lastMessage = message;
  if (spinnerInterval) {
    process.stdout.write(`\r${spinnerFrames[currentSpinnerFrame]} ${message}`);
  }
}

export function stopSpinner(successMessage = null) {
  if (spinnerInterval) {
    clearInterval(spinnerInterval);
    spinnerInterval = null;
    process.stdout.write('\r\x1b[K');
    if (successMessage) {
      console.log(`✅ ${successMessage}`);
    }
  }
}

// Chunk-by-chunk streaming display
export async function streamText(text, delay = 10) {
  for (let i = 0; i < text.length; i++) {
    process.stdout.write(text[i]);
    await new Promise(resolve => setTimeout(resolve, delay));
  }
  console.log(); // New line after stream
}

// Animated progress bar
export function showProgressBar(current, total, label = 'Progress') {
  const width = 30;
  const percentage = (current / total) * 100;
  const filled = Math.round((width * percentage) / 100);
  const empty = width - filled;
  
  const bar = '█'.repeat(filled) + '░'.repeat(empty);
  process.stdout.write(`\r${label}: [${bar}] ${Math.round(percentage)}% (${current}/${total})`);
  
  if (current === total) {
    console.log(); // New line when complete
  }
}

// Typing animation for AI responses
export async function typeAIResponse(text, color = '🟢') {
  console.log(`\n${color} AI Response:`);
  for (let i = 0; i < text.length; i++) {
    process.stdout.write(text[i]);
    // Variable delay for natural typing feel
    const delay = text[i] === '.' || text[i] === '!' || text[i] === '?' ? 150 : 20;
    await new Promise(resolve => setTimeout(resolve, delay));
  }
  console.log('\n');
}

// Section header with animation
export function showSection(title, step, total) {
  console.log('\n' + '─'.repeat(60));
  console.log(` 📍 Step ${step}/${total}: ${title}`);
  console.log('─'.repeat(60));
}

// Real-time research result display
export function showResearchChunk(chunk, type = 'finding') {
  const prefix = type === 'finding' ? '📖' : '🔍';
  process.stdout.write(`\r${prefix} ${chunk}`);
}

// Clear line and show new content
export function clearAndShow(message, type = 'info') {
  process.stdout.write('\r\x1b[K');
  const emoji = type === 'success' ? '✅' : type === 'error' ? '❌' : '📌';
  console.log(`${emoji} ${message}`);
}

// Simple loading dots animation
export async function loadingDots(message, duration = 2000) {
  const dots = ['   ', '.  ', '.. ', '...'];
  let i = 0;
  const interval = setInterval(() => {
    process.stdout.write(`\r${message}${dots[i % dots.length]}`);
    i++;
  }, 300);
  
  await new Promise(resolve => setTimeout(resolve, duration));
  clearInterval(interval);
  process.stdout.write(`\r${message} ✓\n`);
}

// Animated thinking indicator
export function showThinking() {
  const frames = ['🤔   ', '🧐   ', '🤓   ', '😎   '];
  let i = 0;
  const interval = setInterval(() => {
    process.stdout.write(`\r${frames[i % frames.length]} Thinking...`);
    i++;
  }, 200);
  return interval;
}

export function stopThinking(interval) {
  clearInterval(interval);
  process.stdout.write('\r✓ Done!     \n');
}

// Animated thinking with dots
export async function animateThinking(message, duration = 2000) {
  const frames = ['🧠   ', '🧠.  ', '🧠.. ', '🧠...'];
  let i = 0;
  const interval = setInterval(() => {
    process.stdout.write(`\r${frames[i % frames.length]} ${message}`);
    i++;
  }, 300);
  
  await new Promise(resolve => setTimeout(resolve, duration));
  clearInterval(interval);
  process.stdout.write(`\r✅ ${message} ✓\n`);
}
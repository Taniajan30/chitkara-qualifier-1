require('dotenv').config();
const express = require('express');
const Groq = require('groq-sdk');

// Initialize Express app
const app = express();
app.use(express.json());

// Initialize Groq
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

const OFFICIAL_EMAIL = process.env.OFFICIAL_EMAIL;

// ==================== HELPER FUNCTIONS ====================

// Function 1: Generate Fibonacci series
function fibonacci(n) {
  if (n <= 0) return [];
  if (n === 1) return [0];
  
  const fib = [0, 1];
  for (let i = 2; i < n; i++) {
    fib.push(fib[i - 1] + fib[i - 2]);
  }
  return fib;
}

// Function 2: Check if a number is prime
function isPrime(num) {
  if (num < 2) return false;
  if (num === 2) return true;
  if (num % 2 === 0) return false;
  
  for (let i = 3; i <= Math.sqrt(num); i += 2) {
    if (num % i === 0) return false;
  }
  return true;
}

// Function 3: Filter prime numbers from array
function filterPrimes(arr) {
  return arr.filter(num => isPrime(num));
}

// Function 4: Calculate GCD
function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

// Function 5: Calculate HCF of array
function calculateHCF(arr) {
  return arr.reduce((acc, num) => gcd(acc, num));
}

// Function 6: Calculate LCM of array
function calculateLCM(arr) {
  const lcmTwo = (a, b) => (a * b) / gcd(a, b);
  return arr.reduce((acc, num) => lcmTwo(acc, num));
}

// Function 7: Get AI response using Groq
async function getAIResponse(question) {
  try {
    console.log('🤖 AI Question received:', question);
    
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: "You must answer in EXACTLY ONE WORD. No explanations, no punctuation, no extra text. Just one single word answer."
        },
        {
          role: "user",
          content: question
        }
      ],
      model: "llama-3.3-70b-versatile",
      temperature: 0,
      max_tokens: 10
    });
    
    let text = chatCompletion.choices[0].message.content.trim();
    
    // Extract first word only
    text = text.split(/\s+/)[0];
    text = text.replace(/[.,!?;:'"()]/g, '');
    
    console.log('🤖 AI Answer:', text);
    
    return text;
  } catch (error) {
    console.error('❌ AI Error:', error.message);
    throw new Error('AI service unavailable');
  }
}

// ==================== API ENDPOINTS ====================

// POST /bfhl - Main endpoint
app.post('/bfhl', async (req, res) => {
  try {
    const body = req.body;
    
    if (!body || Object.keys(body).length === 0) {
      return res.status(400).json({
        is_success: false,
        error: 'Request body cannot be empty'
      });
    }
    
    const keys = Object.keys(body);

    if (keys.length !== 1) {
      return res.status(400).json({
        is_success: false,
        error: 'Request must contain exactly one operation key'
      });
    }

    const operation = keys[0];
    const input = body[operation];
    let data;

    switch (operation) {
      
      case 'fibonacci':
        if (typeof input !== 'number' || input < 0 || !Number.isInteger(input)) {
          return res.status(400).json({
            is_success: false,
            error: 'Fibonacci requires a non-negative integer'
          });
        }
        data = fibonacci(input);
        break;

      case 'prime':
        if (!Array.isArray(input)) {
          return res.status(400).json({
            is_success: false,
            error: 'Prime requires an array of integers'
          });
        }
        if (input.length === 0) {
          return res.status(400).json({
            is_success: false,
            error: 'Prime array cannot be empty'
          });
        }
        if (!input.every(num => Number.isInteger(num))) {
          return res.status(400).json({
            is_success: false,
            error: 'All elements must be integers'
          });
        }
        data = filterPrimes(input);
        break;

      case 'lcm':
        if (!Array.isArray(input)) {
          return res.status(400).json({
            is_success: false,
            error: 'LCM requires an array of positive integers'
          });
        }
        if (input.length === 0) {
          return res.status(400).json({
            is_success: false,
            error: 'LCM array cannot be empty'
          });
        }
        if (!input.every(num => Number.isInteger(num) && num > 0)) {
          return res.status(400).json({
            is_success: false,
            error: 'All elements must be positive integers'
          });
        }
        data = calculateLCM(input);
        break;

      case 'hcf':
        if (!Array.isArray(input)) {
          return res.status(400).json({
            is_success: false,
            error: 'HCF requires an array of positive integers'
          });
        }
        if (input.length === 0) {
          return res.status(400).json({
            is_success: false,
            error: 'HCF array cannot be empty'
          });
        }
        if (!input.every(num => Number.isInteger(num) && num > 0)) {
          return res.status(400).json({
            is_success: false,
            error: 'All elements must be positive integers'
          });
        }
        data = calculateHCF(input);
        break;

      case 'AI':
        if (typeof input !== 'string') {
          return res.status(400).json({
            is_success: false,
            error: 'AI requires a question string'
          });
        }
        if (input.trim() === '') {
          return res.status(400).json({
            is_success: false,
            error: 'AI question cannot be empty'
          });
        }
        data = await getAIResponse(input);
        break;

      default:
        return res.status(400).json({
          is_success: false,
          error: 'Invalid operation. Allowed: fibonacci, prime, lcm, hcf, AI'
        });
    }

    res.status(200).json({
      is_success: true,
      official_email: OFFICIAL_EMAIL,
      data: data
    });

  } catch (error) {
    console.error('Server Error:', error.message);
    
    res.status(500).json({
      is_success: false,
      error: error.message || 'Internal server error'
    });
  }
});

// GET /health
app.get('/health', (req, res) => {
  res.status(200).json({
    is_success: true,
    official_email: OFFICIAL_EMAIL
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    is_success: false,
    error: 'Endpoint not found'
  });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Server is running on port ${PORT}`);
  console.log(`📧 Official Email: ${OFFICIAL_EMAIL}`);
  console.log(`🔗 Health: http://localhost:${PORT}/health`);
  console.log(`🔗 BFHL: http://localhost:${PORT}/bfhl`);
});

